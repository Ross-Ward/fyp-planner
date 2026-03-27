import { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import crypto from 'crypto';
import prisma from '../prisma';
import redis from '../redis';
import logger from '../logger';

export interface SessionInfo {
  id: string;
  userId: string;
  deviceInfo: {
    userAgent: string;
    ip: string;
    browser?: string;
    os?: string;
    device?: string;
  };
  location?: {
    country?: string;
    city?: string;
    region?: string;
  };
  isActive: boolean;
  lastActivity: Date;
  createdAt: Date;
  expiresAt: Date;
}

export interface SecuritySettings {
  maxConcurrentSessions: number;
  sessionTimeout: number; // minutes
  requireReauthForSensitive: boolean;
  logoutOnSuspiciousActivity: boolean;
  enableDeviceTracking: boolean;
  enableLocationTracking: boolean;
}

export class SessionManager {
  private static readonly DEFAULT_SETTINGS: SecuritySettings = {
    maxConcurrentSessions: 5,
    sessionTimeout: 30, // 30 minutes
    requireReauthForSensitive: true,
    logoutOnSuspiciousActivity: true,
    enableDeviceTracking: true,
    enableLocationTracking: false,
  };

  private static readonly SENSITIVE_ACTIONS = [
    'change_password',
    'enable_mfa',
    'disable_mfa',
    'delete_account',
    'export_data',
    'change_email',
  ];

  /**
   * Create a new session
   */
  static async createSession(
    userId: string,
    request: NextRequest,
    sessionToken: string
  ): Promise<string> {
    try {
      const deviceInfo = this.extractDeviceInfo(request);
      const location = await this.getLocationInfo(deviceInfo.ip);
      const sessionId = crypto.randomUUID();

      // Check concurrent session limit
      await this.enforceConcurrentSessionLimit(userId);

      // Create session record
      await prisma.userSession.create({
        data: {
          id: sessionId,
          userId,
          sessionToken,
          deviceInfo: deviceInfo as any,
          location: location as any,
          ipAddress: deviceInfo.ip,
          userAgent: deviceInfo.userAgent,
          isActive: true,
          lastActivity: new Date(),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        },
      });

      // Store in Redis for quick access
      await redis.setex(
        `session:${sessionId}`,
        30 * 24 * 60 * 60, // 30 days
        JSON.stringify({
          userId,
          sessionToken,
          deviceInfo,
          location,
          createdAt: new Date().toISOString(),
        })
      );

      // Log security event
      await this.logSecurityEvent(userId, 'SESSION_CREATED', {
        sessionId,
        deviceInfo,
        location,
        timestamp: new Date().toISOString(),
      });

      logger.info(`Session created for user: ${userId}, session: ${sessionId}`);
      return sessionId;
    } catch (error) {
      logger.error('Session creation error:', error);
      throw new Error('Failed to create session');
    }
  }

  /**
   * Validate and refresh session
   */
  static async validateSession(sessionId: string): Promise<SessionInfo | null> {
    try {
      // Check Redis first
      const cachedSession = await redis.get(`session:${sessionId}`);
      if (cachedSession) {
        const sessionData = JSON.parse(cachedSession);
        
        // Update last activity
        await this.updateLastActivity(sessionId);
        
        return {
          id: sessionId,
          userId: sessionData.userId,
          deviceInfo: sessionData.deviceInfo,
          location: sessionData.location,
          isActive: true,
          lastActivity: new Date(),
          createdAt: new Date(sessionData.createdAt),
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        };
      }

      // Fallback to database
      const session = await prisma.userSession.findUnique({
        where: { id: sessionId },
      });

      if (!session || !session.isActive || session.expiresAt < new Date()) {
        return null;
      }

      // Update last activity
      await this.updateLastActivity(sessionId);

      return {
        id: session.id,
        userId: session.userId,
        deviceInfo: session.deviceInfo as any,
        location: session.location as any,
        isActive: session.isActive,
        lastActivity: session.lastActivity,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      };
    } catch (error) {
      logger.error('Session validation error:', error);
      return null;
    }
  }

  /**
   * Terminate a specific session
   */
  static async terminateSession(sessionId: string, reason?: string): Promise<void> {
    try {
      // Get session info before termination
      const session = await prisma.userSession.findUnique({
        where: { id: sessionId },
      });

      if (!session) {
        return;
      }

      // Update database
      await prisma.userSession.update({
        where: { id: sessionId },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: reason,
        },
      });

      // Remove from Redis
      await redis.del(`session:${sessionId}`);

      // Log security event
      await this.logSecurityEvent(session.userId, 'SESSION_TERMINATED', {
        sessionId,
        reason: reason || 'manual',
        timestamp: new Date().toISOString(),
      });

      logger.info(`Session terminated: ${sessionId}, reason: ${reason || 'manual'}`);
    } catch (error) {
      logger.error('Session termination error:', error);
      throw new Error('Failed to terminate session');
    }
  }

  /**
   * Terminate all sessions for a user
   */
  static async terminateAllUserSessions(
    userId: string, 
    excludeSessionId?: string,
    reason?: string
  ): Promise<void> {
    try {
      const sessions = await prisma.userSession.findMany({
        where: {
          userId,
          isActive: true,
          ...(excludeSessionId && { id: { not: excludeSessionId } }),
        },
      });

      // Update database
      await prisma.userSession.updateMany({
        where: {
          userId,
          isActive: true,
          ...(excludeSessionId && { id: { not: excludeSessionId } }),
        },
        data: {
          isActive: false,
          terminatedAt: new Date(),
          terminationReason: reason || 'bulk_termination',
        },
      });

      // Remove from Redis
      for (const session of sessions) {
        await redis.del(`session:${session.id}`);
      }

      // Log security event
      await this.logSecurityEvent(userId, 'ALL_SESSIONS_TERMINATED', {
        terminatedCount: sessions.length,
        excludedSession: excludeSessionId,
        reason: reason || 'bulk_termination',
        timestamp: new Date().toISOString(),
      });

      logger.info(`All sessions terminated for user: ${userId}, count: ${sessions.length}`);
    } catch (error) {
      logger.error('Bulk session termination error:', error);
      throw new Error('Failed to terminate sessions');
    }
  }

  /**
   * Get all active sessions for a user
   */
  static async getUserSessions(userId: string): Promise<SessionInfo[]> {
    try {
      const sessions = await prisma.userSession.findMany({
        where: {
          userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        orderBy: { lastActivity: 'desc' },
      });

      return sessions.map(session => ({
        id: session.id,
        userId: session.userId,
        deviceInfo: session.deviceInfo as any,
        location: session.location as any,
        isActive: session.isActive,
        lastActivity: session.lastActivity,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
      }));
    } catch (error) {
      logger.error('Get user sessions error:', error);
      return [];
    }
  }

  /**
   * Check if action requires reauthentication
   */
  static async requiresReauth(
    userId: string,
    action: string,
    sessionId: string
  ): Promise<boolean> {
    try {
      const settings = await this.getSecuritySettings();
      
      if (!settings.requireReauthForSensitive) {
        return false;
      }

      if (!this.SENSITIVE_ACTIONS.includes(action)) {
        return false;
      }

      // Check if user has recently authenticated
      const recentAuth = await redis.get(`reauth:${userId}:${sessionId}`);
      return !recentAuth;
    } catch (error) {
      logger.error('Reauth check error:', error);
      return true; // Err on the side of caution
    }
  }

  /**
   * Mark user as recently authenticated
   */
  static async markRecentAuth(userId: string, sessionId: string): Promise<void> {
    try {
      // Store for 15 minutes
      await redis.setex(`reauth:${userId}:${sessionId}`, 15 * 60, 'true');
    } catch (error) {
      logger.error('Mark recent auth error:', error);
    }
  }

  /**
   * Detect suspicious activity
   */
  static async detectSuspiciousActivity(
    userId: string,
    request: NextRequest
  ): Promise<boolean> {
    try {
      const deviceInfo = this.extractDeviceInfo(request);
      const currentLocation = await this.getLocationInfo(deviceInfo.ip);

      // Get recent sessions
      const recentSessions = await prisma.userSession.findMany({
        where: {
          userId,
          isActive: true,
          lastActivity: {
            gt: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
        },
        orderBy: { lastActivity: 'desc' },
        take: 10,
      });

      // Check for multiple locations
      if (currentLocation && recentSessions.length > 0) {
        const locations = recentSessions
          .map(s => s.location as any)
          .filter(l => l && l.country);

        const uniqueCountries = new Set(locations.map(l => l.country));
        if (uniqueCountries.size > 2) {
          await this.logSecurityEvent(userId, 'SUSPICIOUS_ACTIVITY_DETECTED', {
            type: 'multiple_locations',
            countries: Array.from(uniqueCountries),
            timestamp: new Date().toISOString(),
          });
          return true;
        }
      }

      // Check for unusual device patterns
      const devices = recentSessions.map(s => s.deviceInfo as any);
      const uniqueDevices = new Set(devices.map(d => `${d.browser}-${d.os}`));
      if (uniqueDevices.size > 3) {
        await this.logSecurityEvent(userId, 'SUSPICIOUS_ACTIVITY_DETECTED', {
          type: 'multiple_devices',
          deviceCount: uniqueDevices.size,
          timestamp: new Date().toISOString(),
        });
        return true;
      }

      return false;
    } catch (error) {
      logger.error('Suspicious activity detection error:', error);
      return false;
    }
  }

  /**
   * Clean up expired sessions
   */
  static async cleanupExpiredSessions(): Promise<void> {
    try {
      const expiredSessions = await prisma.userSession.findMany({
        where: {
          OR: [
            { expiresAt: { lt: new Date() } },
            { 
              lastActivity: { 
                lt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 days inactive
              }
            },
          ],
          isActive: true,
        },
      });

      if (expiredSessions.length > 0) {
        // Update database
        await prisma.userSession.updateMany({
          where: {
            id: { in: expiredSessions.map(s => s.id) },
          },
          data: {
            isActive: false,
            terminatedAt: new Date(),
            terminationReason: 'expired',
          },
        });

        // Remove from Redis
        for (const session of expiredSessions) {
          await redis.del(`session:${session.id}`);
        }

        logger.info(`Cleaned up ${expiredSessions.length} expired sessions`);
      }
    } catch (error) {
      logger.error('Session cleanup error:', error);
    }
  }

  /**
   * Update last activity timestamp
   */
  private static async updateLastActivity(sessionId: string): Promise<void> {
    try {
      const now = new Date();
      
      // Update database (throttled to once per minute)
      const lastUpdate = await redis.get(`session_update:${sessionId}`);
      if (!lastUpdate) {
        await prisma.userSession.update({
          where: { id: sessionId },
          data: { lastActivity: now },
        });
        
        await redis.setex(`session_update:${sessionId}`, 60, 'true');
      }

      // Update Redis cache
      const cachedSession = await redis.get(`session:${sessionId}`);
      if (cachedSession) {
        const sessionData = JSON.parse(cachedSession);
        sessionData.lastActivity = now.toISOString();
        await redis.setex(`session:${sessionId}`, 30 * 24 * 60 * 60, JSON.stringify(sessionData));
      }
    } catch (error) {
      logger.error('Update last activity error:', error);
    }
  }

  /**
   * Enforce concurrent session limit
   */
  private static async enforceConcurrentSessionLimit(userId: string): Promise<void> {
    try {
      const settings = await this.getSecuritySettings();
      
      const activeSessions = await prisma.userSession.findMany({
        where: {
          userId,
          isActive: true,
          expiresAt: { gt: new Date() },
        },
        orderBy: { lastActivity: 'asc' },
      });

      if (activeSessions.length >= settings.maxConcurrentSessions) {
        // Terminate oldest sessions
        const sessionsToTerminate = activeSessions.slice(
          0, 
          activeSessions.length - settings.maxConcurrentSessions + 1
        );

        for (const session of sessionsToTerminate) {
          await this.terminateSession(session.id, 'concurrent_limit_exceeded');
        }
      }
    } catch (error) {
      logger.error('Concurrent session limit enforcement error:', error);
    }
  }

  /**
   * Extract device information from request
   */
  private static extractDeviceInfo(request: NextRequest) {
    const userAgent = request.headers.get('user-agent') || 'unknown';
    const ip = request.ip || 
               request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown';

    // Simple user agent parsing (in production, use a proper library)
    let browser = 'unknown';
    let os = 'unknown';
    let device = 'desktop';

    if (userAgent.includes('Chrome')) browser = 'Chrome';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Safari')) browser = 'Safari';
    else if (userAgent.includes('Edge')) browser = 'Edge';

    if (userAgent.includes('Windows')) os = 'Windows';
    else if (userAgent.includes('Mac')) os = 'macOS';
    else if (userAgent.includes('Linux')) os = 'Linux';
    else if (userAgent.includes('Android')) os = 'Android';
    else if (userAgent.includes('iOS')) os = 'iOS';

    if (userAgent.includes('Mobile') || userAgent.includes('Android') || userAgent.includes('iPhone')) {
      device = 'mobile';
    } else if (userAgent.includes('Tablet') || userAgent.includes('iPad')) {
      device = 'tablet';
    }

    return {
      userAgent,
      ip,
      browser,
      os,
      device,
    };
  }

  /**
   * Get location information from IP (placeholder implementation)
   */
  private static async getLocationInfo(ip: string): Promise<any> {
    try {
      // In production, use a proper IP geolocation service
      // For now, return null to avoid external dependencies
      return null;
    } catch (error) {
      logger.error('Location info error:', error);
      return null;
    }
  }

  /**
   * Get security settings
   */
  private static async getSecuritySettings(): Promise<SecuritySettings> {
    try {
      const setting = await prisma.systemSetting.findUnique({
        where: { key: 'security_settings' },
      });

      if (setting && setting.value) {
        return { ...this.DEFAULT_SETTINGS, ...(setting.value as any) };
      }

      return this.DEFAULT_SETTINGS;
    } catch (error) {
      logger.error('Error retrieving security settings:', error);
      return this.DEFAULT_SETTINGS;
    }
  }

  /**
   * Log security events
   */
  private static async logSecurityEvent(
    userId: string,
    event: string,
    data: Record<string, any>
  ): Promise<void> {
    try {
      await prisma.securityEvent.create({
        data: {
          userId,
          event,
          data,
          ipAddress: data.deviceInfo?.ip || null,
          userAgent: data.deviceInfo?.userAgent || null,
          createdAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Security event logging error:', error);
    }
  }
}

export default SessionManager;