import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import crypto from 'crypto';
import prisma from '../prisma';
import logger from '../logger';
import { encrypt, decrypt } from './encryption';

export interface MFASetupResult {
  secret: string;
  qrCodeUrl: string;
  backupCodes: string[];
}

export interface MFAVerificationResult {
  isValid: boolean;
  isBackupCode?: boolean;
  remainingBackupCodes?: number;
}

export class MFAService {
  private static readonly APP_NAME = 'FYP Planner';
  private static readonly BACKUP_CODES_COUNT = 10;
  private static readonly BACKUP_CODE_LENGTH = 8;

  /**
   * Generate MFA setup for a user
   */
  static async setupMFA(userId: string, userEmail: string): Promise<MFASetupResult> {
    try {
      // Generate a secret for TOTP
      const secret = authenticator.generateSecret();
      
      // Generate backup codes
      const backupCodes = this.generateBackupCodes();
      
      // Create QR code URL
      const otpAuthUrl = authenticator.keyuri(
        userEmail,
        this.APP_NAME,
        secret
      );
      
      const qrCodeUrl = await QRCode.toDataURL(otpAuthUrl);
      
      // Store encrypted secret and backup codes in database
      const encryptedSecret = encrypt(secret);
      const encryptedBackupCodes = backupCodes.map(code => encrypt(code));
      
      await prisma.userMFA.upsert({
        where: { userId },
        create: {
          userId,
          secret: encryptedSecret,
          backupCodes: encryptedBackupCodes,
          isEnabled: false,
          createdAt: new Date(),
        },
        update: {
          secret: encryptedSecret,
          backupCodes: encryptedBackupCodes,
          isEnabled: false,
          updatedAt: new Date(),
        },
      });
      
      logger.info(`MFA setup initiated for user: ${userId}`);
      
      return {
        secret,
        qrCodeUrl,
        backupCodes,
      };
    } catch (error) {
      logger.error('MFA setup error:', error);
      throw new Error('Failed to setup MFA');
    }
  }

  /**
   * Enable MFA after user verification
   */
  static async enableMFA(userId: string, token: string): Promise<boolean> {
    try {
      const userMFA = await prisma.userMFA.findUnique({
        where: { userId },
      });
      
      if (!userMFA || !userMFA.secret) {
        throw new Error('MFA not set up for user');
      }
      
      const secret = decrypt(userMFA.secret);
      const isValid = authenticator.verify({ token, secret });
      
      if (!isValid) {
        logger.warn(`Invalid MFA token during enablement for user: ${userId}`);
        return false;
      }
      
      await prisma.userMFA.update({
        where: { userId },
        data: {
          isEnabled: true,
          enabledAt: new Date(),
          updatedAt: new Date(),
        },
      });
      
      // Log security event
      await this.logSecurityEvent(userId, 'MFA_ENABLED', {
        timestamp: new Date().toISOString(),
      });
      
      logger.info(`MFA enabled for user: ${userId}`);
      return true;
    } catch (error) {
      logger.error('MFA enable error:', error);
      throw new Error('Failed to enable MFA');
    }
  }

  /**
   * Verify MFA token or backup code
   */
  static async verifyMFA(userId: string, token: string): Promise<MFAVerificationResult> {
    try {
      const userMFA = await prisma.userMFA.findUnique({
        where: { userId },
      });
      
      if (!userMFA || !userMFA.isEnabled || !userMFA.secret) {
        return { isValid: false };
      }
      
      const secret = decrypt(userMFA.secret);
      
      // First try TOTP verification
      const isTOTPValid = authenticator.verify({ 
        token, 
        secret,
        window: 2 // Allow 2 time steps tolerance
      });
      
      if (isTOTPValid) {
        await this.logSecurityEvent(userId, 'MFA_VERIFIED', {
          method: 'TOTP',
          timestamp: new Date().toISOString(),
        });
        
        return { isValid: true };
      }
      
      // Try backup code verification
      const backupCodes = userMFA.backupCodes.map(code => decrypt(code));
      const backupCodeIndex = backupCodes.findIndex(code => code === token);
      
      if (backupCodeIndex !== -1) {
        // Remove used backup code
        const updatedBackupCodes = [...userMFA.backupCodes];
        updatedBackupCodes.splice(backupCodeIndex, 1);
        
        await prisma.userMFA.update({
          where: { userId },
          data: {
            backupCodes: updatedBackupCodes,
            updatedAt: new Date(),
          },
        });
        
        await this.logSecurityEvent(userId, 'MFA_VERIFIED', {
          method: 'BACKUP_CODE',
          remainingCodes: updatedBackupCodes.length,
          timestamp: new Date().toISOString(),
        });
        
        logger.info(`Backup code used for user: ${userId}, remaining: ${updatedBackupCodes.length}`);
        
        return { 
          isValid: true, 
          isBackupCode: true,
          remainingBackupCodes: updatedBackupCodes.length
        };
      }
      
      // Log failed attempt
      await this.logSecurityEvent(userId, 'MFA_FAILED', {
        timestamp: new Date().toISOString(),
      });
      
      logger.warn(`Invalid MFA token for user: ${userId}`);
      return { isValid: false };
    } catch (error) {
      logger.error('MFA verification error:', error);
      throw new Error('Failed to verify MFA');
    }
  }

  /**
   * Disable MFA for a user
   */
  static async disableMFA(userId: string, password: string): Promise<boolean> {
    try {
      // Verify user password before disabling MFA
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });
      
      if (!user || !user.password) {
        throw new Error('User not found or invalid authentication method');
      }
      
      const bcrypt = await import('bcryptjs');
      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        logger.warn(`Invalid password attempt during MFA disable for user: ${userId}`);
        return false;
      }
      
      await prisma.userMFA.update({
        where: { userId },
        data: {
          isEnabled: false,
          disabledAt: new Date(),
          updatedAt: new Date(),
        },
      });
      
      await this.logSecurityEvent(userId, 'MFA_DISABLED', {
        timestamp: new Date().toISOString(),
      });
      
      logger.info(`MFA disabled for user: ${userId}`);
      return true;
    } catch (error) {
      logger.error('MFA disable error:', error);
      throw new Error('Failed to disable MFA');
    }
  }

  /**
   * Generate new backup codes
   */
  static async regenerateBackupCodes(userId: string): Promise<string[]> {
    try {
      const backupCodes = this.generateBackupCodes();
      const encryptedBackupCodes = backupCodes.map(code => encrypt(code));
      
      await prisma.userMFA.update({
        where: { userId },
        data: {
          backupCodes: encryptedBackupCodes,
          updatedAt: new Date(),
        },
      });
      
      await this.logSecurityEvent(userId, 'BACKUP_CODES_REGENERATED', {
        timestamp: new Date().toISOString(),
      });
      
      logger.info(`Backup codes regenerated for user: ${userId}`);
      return backupCodes;
    } catch (error) {
      logger.error('Backup codes regeneration error:', error);
      throw new Error('Failed to regenerate backup codes');
    }
  }

  /**
   * Check if user has MFA enabled
   */
  static async isMFAEnabled(userId: string): Promise<boolean> {
    try {
      const userMFA = await prisma.userMFA.findUnique({
        where: { userId },
      });
      
      return userMFA?.isEnabled || false;
    } catch (error) {
      logger.error('MFA status check error:', error);
      return false;
    }
  }

  /**
   * Get MFA status and backup codes count
   */
  static async getMFAStatus(userId: string) {
    try {
      const userMFA = await prisma.userMFA.findUnique({
        where: { userId },
      });
      
      if (!userMFA) {
        return {
          isEnabled: false,
          isSetup: false,
          backupCodesCount: 0,
        };
      }
      
      return {
        isEnabled: userMFA.isEnabled,
        isSetup: !!userMFA.secret,
        backupCodesCount: userMFA.backupCodes.length,
        enabledAt: userMFA.enabledAt,
      };
    } catch (error) {
      logger.error('MFA status retrieval error:', error);
      throw new Error('Failed to get MFA status');
    }
  }

  /**
   * Generate backup codes
   */
  private static generateBackupCodes(): string[] {
    const codes: string[] = [];
    
    for (let i = 0; i < this.BACKUP_CODES_COUNT; i++) {
      const code = crypto.randomBytes(this.BACKUP_CODE_LENGTH / 2).toString('hex');
      codes.push(code.toUpperCase());
    }
    
    return codes;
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
          ipAddress: data.ipAddress || null,
          userAgent: data.userAgent || null,
          createdAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Security event logging error:', error);
    }
  }
}

export default MFAService;