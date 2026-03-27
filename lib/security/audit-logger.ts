import prisma from '../prisma';
import logger from '../logger';

export interface AuditEvent {
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  sessionId?: string;
  timestamp?: Date;
  outcome: 'success' | 'failure' | 'partial';
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface AuditQuery {
  userId?: string;
  action?: string;
  resource?: string;
  outcome?: 'success' | 'failure' | 'partial';
  riskLevel?: 'low' | 'medium' | 'high' | 'critical';
  startDate?: Date;
  endDate?: Date;
  ipAddress?: string;
  limit?: number;
  offset?: number;
}

export interface ComplianceReport {
  reportType: 'gdpr' | 'ferpa' | 'hipaa' | 'sox' | 'custom';
  period: {
    startDate: Date;
    endDate: Date;
  };
  metrics: {
    totalEvents: number;
    securityEvents: number;
    dataAccessEvents: number;
    failedAttempts: number;
    highRiskEvents: number;
  };
  violations: ComplianceViolation[];
  recommendations: string[];
}

export interface ComplianceViolation {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  affectedUsers: string[];
  timestamp: Date;
  resolved: boolean;
  remediation?: string;
}

export class AuditLogger {
  private static readonly HIGH_RISK_ACTIONS = [
    'user_delete',
    'data_export',
    'permission_grant',
    'permission_revoke',
    'mfa_disable',
    'password_reset_force',
    'system_config_change',
    'backup_restore',
    'encryption_key_change',
  ];

  private static readonly CRITICAL_RESOURCES = [
    'users',
    'system_settings',
    'security_events',
    'audit_logs',
    'encryption_keys',
    'sso_providers',
  ];

  /**
   * Log audit event
   */
  static async logEvent(event: AuditEvent): Promise<void> {
    try {
      // Determine risk level if not provided
      if (!event.riskLevel) {
        event.riskLevel = this.calculateRiskLevel(event);
      }

      // Create audit log entry
      await prisma.auditLog.create({
        data: {
          userId: event.userId,
          action: event.action,
          resource: event.resource,
          resourceId: event.resourceId,
          details: event.details || {},
          ipAddress: event.ipAddress,
          userAgent: event.userAgent,
          sessionId: event.sessionId,
          timestamp: event.timestamp || new Date(),
          outcome: event.outcome,
          riskLevel: event.riskLevel,
        },
      });

      // Log high-risk events to security events as well
      if (event.riskLevel === 'high' || event.riskLevel === 'critical') {
        await prisma.securityEvent.create({
          data: {
            userId: event.userId,
            event: `HIGH_RISK_${event.action.toUpperCase()}`,
            data: {
              resource: event.resource,
              resourceId: event.resourceId,
              outcome: event.outcome,
              riskLevel: event.riskLevel,
              details: event.details,
            },
            ipAddress: event.ipAddress,
            userAgent: event.userAgent,
            createdAt: event.timestamp || new Date(),
          },
        });
      }

      // Real-time alerting for critical events
      if (event.riskLevel === 'critical' || event.outcome === 'failure') {
        await this.sendRealTimeAlert(event);
      }

      logger.info(`Audit event logged: ${event.action} on ${event.resource} by ${event.userId}`);
    } catch (error) {
      logger.error('Audit logging error:', error);
      // Don't throw error to avoid breaking the main operation
    }
  }

  /**
   * Log user authentication events
   */
  static async logAuthEvent(
    userId: string,
    action: 'login' | 'logout' | 'login_failed' | 'mfa_required' | 'mfa_failed',
    details: Record<string, any> = {},
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logEvent({
      userId,
      action: `auth_${action}`,
      resource: 'authentication',
      details,
      ipAddress,
      userAgent,
      outcome: action.includes('failed') ? 'failure' : 'success',
      riskLevel: action.includes('failed') ? 'medium' : 'low',
    });
  }

  /**
   * Log data access events
   */
  static async logDataAccess(
    userId: string,
    action: 'read' | 'write' | 'delete' | 'export',
    resource: string,
    resourceId?: string,
    details: Record<string, any> = {},
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logEvent({
      userId,
      action: `data_${action}`,
      resource,
      resourceId,
      details,
      ipAddress,
      userAgent,
      outcome: 'success',
      riskLevel: action === 'export' || action === 'delete' ? 'medium' : 'low',
    });
  }

  /**
   * Log permission changes
   */
  static async logPermissionChange(
    userId: string,
    action: 'grant' | 'revoke',
    targetUserId: string,
    permission: string,
    details: Record<string, any> = {},
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logEvent({
      userId,
      action: `permission_${action}`,
      resource: 'permissions',
      resourceId: targetUserId,
      details: {
        ...details,
        permission,
        targetUserId,
      },
      ipAddress,
      userAgent,
      outcome: 'success',
      riskLevel: 'high',
    });
  }

  /**
   * Log system configuration changes
   */
  static async logSystemChange(
    userId: string,
    action: string,
    configKey: string,
    oldValue: any,
    newValue: any,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    await this.logEvent({
      userId,
      action: `system_${action}`,
      resource: 'system_settings',
      resourceId: configKey,
      details: {
        configKey,
        oldValue,
        newValue,
      },
      ipAddress,
      userAgent,
      outcome: 'success',
      riskLevel: 'high',
    });
  }

  /**
   * Query audit logs
   */
  static async queryLogs(query: AuditQuery): Promise<{
    logs: any[];
    total: number;
    hasMore: boolean;
  }> {
    try {
      const where: any = {};

      if (query.userId) where.userId = query.userId;
      if (query.action) where.action = { contains: query.action };
      if (query.resource) where.resource = query.resource;
      if (query.outcome) where.outcome = query.outcome;
      if (query.riskLevel) where.riskLevel = query.riskLevel;
      if (query.ipAddress) where.ipAddress = query.ipAddress;

      if (query.startDate || query.endDate) {
        where.timestamp = {};
        if (query.startDate) where.timestamp.gte = query.startDate;
        if (query.endDate) where.timestamp.lte = query.endDate;
      }

      const limit = query.limit || 50;
      const offset = query.offset || 0;

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          orderBy: { timestamp: 'desc' },
          take: limit,
          skip: offset,
          include: {
            user: {
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
              },
            },
          },
        }),
        prisma.auditLog.count({ where }),
      ]);

      return {
        logs,
        total,
        hasMore: offset + limit < total,
      };
    } catch (error) {
      logger.error('Audit log query error:', error);
      throw new Error('Failed to query audit logs');
    }
  }

  /**
   * Generate compliance report
   */
  static async generateComplianceReport(
    reportType: ComplianceReport['reportType'],
    startDate: Date,
    endDate: Date
  ): Promise<ComplianceReport> {
    try {
      const period = { startDate, endDate };

      // Get audit metrics
      const metrics = await this.getAuditMetrics(startDate, endDate);

      // Detect compliance violations
      const violations = await this.detectComplianceViolations(
        reportType,
        startDate,
        endDate
      );

      // Generate recommendations
      const recommendations = this.generateRecommendations(reportType, metrics, violations);

      return {
        reportType,
        period,
        metrics,
        violations,
        recommendations,
      };
    } catch (error) {
      logger.error('Compliance report generation error:', error);
      throw new Error('Failed to generate compliance report');
    }
  }

  /**
   * Export audit logs for compliance
   */
  static async exportAuditLogs(
    startDate: Date,
    endDate: Date,
    format: 'json' | 'csv' | 'xml' = 'json'
  ): Promise<string> {
    try {
      const logs = await prisma.auditLog.findMany({
        where: {
          timestamp: {
            gte: startDate,
            lte: endDate,
          },
        },
        orderBy: { timestamp: 'asc' },
        include: {
          user: {
            select: {
              email: true,
              role: true,
            },
          },
        },
      });

      switch (format) {
        case 'csv':
          return this.exportToCSV(logs);
        case 'xml':
          return this.exportToXML(logs);
        default:
          return JSON.stringify(logs, null, 2);
      }
    } catch (error) {
      logger.error('Audit log export error:', error);
      throw new Error('Failed to export audit logs');
    }
  }

  /**
   * Detect suspicious patterns
   */
  static async detectSuspiciousPatterns(): Promise<{
    patterns: Array<{
      type: string;
      description: string;
      severity: 'low' | 'medium' | 'high' | 'critical';
      affectedUsers: string[];
      events: any[];
    }>;
  }> {
    try {
      const patterns: any[] = [];
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Pattern 1: Multiple failed login attempts
      const failedLogins = await prisma.auditLog.findMany({
        where: {
          action: 'auth_login_failed',
          timestamp: { gte: oneDayAgo },
        },
        include: { user: true },
      });

      const failedLoginsByUser = failedLogins.reduce((acc, log) => {
        acc[log.userId] = (acc[log.userId] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      for (const [userId, count] of Object.entries(failedLoginsByUser)) {
        if (count >= 5) {
          patterns.push({
            type: 'multiple_failed_logins',
            description: `User has ${count} failed login attempts in the last 24 hours`,
            severity: count >= 10 ? 'high' : 'medium',
            affectedUsers: [userId],
            events: failedLogins.filter(log => log.userId === userId),
          });
        }
      }

      // Pattern 2: Unusual data access patterns
      const dataAccess = await prisma.auditLog.findMany({
        where: {
          action: { startsWith: 'data_' },
          timestamp: { gte: oneDayAgo },
        },
        include: { user: true },
      });

      const accessByUser = dataAccess.reduce((acc, log) => {
        if (!acc[log.userId]) acc[log.userId] = [];
        acc[log.userId].push(log);
        return acc;
      }, {} as Record<string, any[]>);

      for (const [userId, events] of Object.entries(accessByUser)) {
        if (events.length >= 100) { // More than 100 data access events in 24h
          patterns.push({
            type: 'excessive_data_access',
            description: `User has ${events.length} data access events in the last 24 hours`,
            severity: 'medium',
            affectedUsers: [userId],
            events,
          });
        }
      }

      // Pattern 3: Off-hours activity
      const offHoursEvents = await prisma.auditLog.findMany({
        where: {
          timestamp: { gte: oneDayAgo },
          riskLevel: { in: ['medium', 'high', 'critical'] },
        },
        include: { user: true },
      });

      const offHoursActivity = offHoursEvents.filter(event => {
        const hour = event.timestamp.getHours();
        return hour < 6 || hour > 22; // Outside 6 AM - 10 PM
      });

      if (offHoursActivity.length > 0) {
        const affectedUsers = [...new Set(offHoursActivity.map(e => e.userId))];
        patterns.push({
          type: 'off_hours_activity',
          description: `${offHoursActivity.length} high-risk events occurred outside normal hours`,
          severity: 'medium',
          affectedUsers,
          events: offHoursActivity,
        });
      }

      return { patterns };
    } catch (error) {
      logger.error('Suspicious pattern detection error:', error);
      throw new Error('Failed to detect suspicious patterns');
    }
  }

  /**
   * Calculate risk level for an event
   */
  private static calculateRiskLevel(event: AuditEvent): 'low' | 'medium' | 'high' | 'critical' {
    let score = 0;

    // High-risk actions
    if (this.HIGH_RISK_ACTIONS.includes(event.action)) {
      score += 3;
    }

    // Critical resources
    if (this.CRITICAL_RESOURCES.includes(event.resource)) {
      score += 2;
    }

    // Failed outcomes
    if (event.outcome === 'failure') {
      score += 2;
    }

    // Administrative actions
    if (event.action.includes('admin') || event.action.includes('system')) {
      score += 1;
    }

    // Determine risk level
    if (score >= 5) return 'critical';
    if (score >= 3) return 'high';
    if (score >= 1) return 'medium';
    return 'low';
  }

  /**
   * Send real-time alert for critical events
   */
  private static async sendRealTimeAlert(event: AuditEvent): Promise<void> {
    try {
      // In a real implementation, this would send alerts via:
      // - Email to security team
      // - Slack/Teams notifications
      // - SIEM system integration
      // - SMS for critical events

      logger.warn('SECURITY ALERT:', {
        userId: event.userId,
        action: event.action,
        resource: event.resource,
        outcome: event.outcome,
        riskLevel: event.riskLevel,
        timestamp: event.timestamp,
      });

      // Store alert in database
      await prisma.securityAlert.create({
        data: {
          type: 'audit_event',
          severity: event.riskLevel,
          title: `${event.riskLevel.toUpperCase()} Risk Event: ${event.action}`,
          description: `User ${event.userId} performed ${event.action} on ${event.resource} with outcome: ${event.outcome}`,
          data: {
            event,
          },
          acknowledged: false,
          createdAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Real-time alert error:', error);
    }
  }

  /**
   * Get audit metrics for a period
   */
  private static async getAuditMetrics(startDate: Date, endDate: Date) {
    const [
      totalEvents,
      securityEvents,
      dataAccessEvents,
      failedAttempts,
      highRiskEvents,
    ] = await Promise.all([
      prisma.auditLog.count({
        where: { timestamp: { gte: startDate, lte: endDate } },
      }),
      prisma.auditLog.count({
        where: {
          timestamp: { gte: startDate, lte: endDate },
          action: { startsWith: 'auth_' },
        },
      }),
      prisma.auditLog.count({
        where: {
          timestamp: { gte: startDate, lte: endDate },
          action: { startsWith: 'data_' },
        },
      }),
      prisma.auditLog.count({
        where: {
          timestamp: { gte: startDate, lte: endDate },
          outcome: 'failure',
        },
      }),
      prisma.auditLog.count({
        where: {
          timestamp: { gte: startDate, lte: endDate },
          riskLevel: { in: ['high', 'critical'] },
        },
      }),
    ]);

    return {
      totalEvents,
      securityEvents,
      dataAccessEvents,
      failedAttempts,
      highRiskEvents,
    };
  }

  /**
   * Detect compliance violations
   */
  private static async detectComplianceViolations(
    reportType: ComplianceReport['reportType'],
    startDate: Date,
    endDate: Date
  ): Promise<ComplianceViolation[]> {
    const violations: ComplianceViolation[] = [];

    try {
      switch (reportType) {
        case 'gdpr':
          violations.push(...await this.detectGDPRViolations(startDate, endDate));
          break;
        case 'ferpa':
          violations.push(...await this.detectFERPAViolations(startDate, endDate));
          break;
        // Add other compliance types as needed
      }

      return violations;
    } catch (error) {
      logger.error('Compliance violation detection error:', error);
      return [];
    }
  }

  /**
   * Detect GDPR violations
   */
  private static async detectGDPRViolations(
    startDate: Date,
    endDate: Date
  ): Promise<ComplianceViolation[]> {
    const violations: ComplianceViolation[] = [];

    // Check for data exports without proper authorization
    const unauthorizedExports = await prisma.auditLog.findMany({
      where: {
        action: 'data_export',
        timestamp: { gte: startDate, lte: endDate },
        details: {
          path: ['authorized'],
          equals: false,
        },
      },
    });

    if (unauthorizedExports.length > 0) {
      violations.push({
        id: `gdpr-export-${Date.now()}`,
        type: 'unauthorized_data_export',
        severity: 'high',
        description: `${unauthorizedExports.length} unauthorized data exports detected`,
        affectedUsers: [...new Set(unauthorizedExports.map(e => e.userId))],
        timestamp: new Date(),
        resolved: false,
      });
    }

    return violations;
  }

  /**
   * Detect FERPA violations
   */
  private static async detectFERPAViolations(
    startDate: Date,
    endDate: Date
  ): Promise<ComplianceViolation[]> {
    const violations: ComplianceViolation[] = [];

    // Check for unauthorized access to student records
    const unauthorizedAccess = await prisma.auditLog.findMany({
      where: {
        action: 'data_read',
        resource: 'students',
        timestamp: { gte: startDate, lte: endDate },
        outcome: 'failure',
      },
    });

    if (unauthorizedAccess.length > 0) {
      violations.push({
        id: `ferpa-access-${Date.now()}`,
        type: 'unauthorized_student_record_access',
        severity: 'medium',
        description: `${unauthorizedAccess.length} unauthorized attempts to access student records`,
        affectedUsers: [...new Set(unauthorizedAccess.map(e => e.userId))],
        timestamp: new Date(),
        resolved: false,
      });
    }

    return violations;
  }

  /**
   * Generate recommendations based on report
   */
  private static generateRecommendations(
    reportType: ComplianceReport['reportType'],
    metrics: any,
    violations: ComplianceViolation[]
  ): string[] {
    const recommendations: string[] = [];

    if (metrics.failedAttempts > 100) {
      recommendations.push('Consider implementing additional rate limiting for failed authentication attempts');
    }

    if (metrics.highRiskEvents > 50) {
      recommendations.push('Review and potentially restrict high-risk operations');
    }

    if (violations.length > 0) {
      recommendations.push('Address identified compliance violations immediately');
      recommendations.push('Implement additional monitoring for violation-prone areas');
    }

    if (reportType === 'gdpr') {
      recommendations.push('Ensure all data processing activities have proper legal basis');
      recommendations.push('Implement data retention policies and automated deletion');
    }

    if (reportType === 'ferpa') {
      recommendations.push('Restrict access to student records to authorized personnel only');
      recommendations.push('Implement additional consent mechanisms for data sharing');
    }

    return recommendations;
  }

  /**
   * Export logs to CSV format
   */
  private static exportToCSV(logs: any[]): string {
    const headers = [
      'Timestamp',
      'User ID',
      'User Email',
      'Action',
      'Resource',
      'Resource ID',
      'Outcome',
      'Risk Level',
      'IP Address',
      'User Agent',
    ];

    const rows = logs.map(log => [
      log.timestamp.toISOString(),
      log.userId,
      log.user?.email || '',
      log.action,
      log.resource,
      log.resourceId || '',
      log.outcome,
      log.riskLevel,
      log.ipAddress || '',
      log.userAgent || '',
    ]);

    return [headers, ...rows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');
  }

  /**
   * Export logs to XML format
   */
  private static exportToXML(logs: any[]): string {
    const xmlLogs = logs.map(log => `
    <log>
      <timestamp>${log.timestamp.toISOString()}</timestamp>
      <userId>${log.userId}</userId>
      <userEmail>${log.user?.email || ''}</userEmail>
      <action>${log.action}</action>
      <resource>${log.resource}</resource>
      <resourceId>${log.resourceId || ''}</resourceId>
      <outcome>${log.outcome}</outcome>
      <riskLevel>${log.riskLevel}</riskLevel>
      <ipAddress>${log.ipAddress || ''}</ipAddress>
      <userAgent><![CDATA[${log.userAgent || ''}]]></userAgent>
    </log>`).join('');

    return `<?xml version="1.0" encoding="UTF-8"?>
<auditLogs>
  ${xmlLogs}
</auditLogs>`;
  }
}

export default AuditLogger;