import bcrypt from 'bcryptjs';
import prisma from '../prisma';
import logger from '../logger';

export interface PasswordPolicy {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumbers: boolean;
  requireSpecialChars: boolean;
  preventCommonPasswords: boolean;
  preventUserInfoInPassword: boolean;
  passwordHistoryCount: number;
  maxAge: number; // days
  minAge: number; // hours
}

export interface PasswordValidationResult {
  isValid: boolean;
  errors: string[];
  strength: 'weak' | 'fair' | 'good' | 'strong';
  score: number;
}

export interface PasswordChangeResult {
  success: boolean;
  errors: string[];
  requiresReset?: boolean;
}

export class PasswordPolicyService {
  private static readonly DEFAULT_POLICY: PasswordPolicy = {
    minLength: 8,
    maxLength: 128,
    requireUppercase: true,
    requireLowercase: true,
    requireNumbers: true,
    requireSpecialChars: true,
    preventCommonPasswords: true,
    preventUserInfoInPassword: true,
    passwordHistoryCount: 5,
    maxAge: 90, // 90 days
    minAge: 24, // 24 hours
  };

  private static readonly COMMON_PASSWORDS = [
    'password', '123456', '123456789', 'qwerty', 'abc123', 'password123',
    'admin', 'letmein', 'welcome', 'monkey', '1234567890', 'password1',
    'qwerty123', 'admin123', 'root', 'toor', 'pass', 'test', 'guest',
    'user', 'login', 'changeme', 'default', 'temp', 'temporary'
  ];

  private static readonly SPECIAL_CHARS = '!@#$%^&*()_+-=[]{}|;:,.<>?';

  /**
   * Get current password policy
   */
  static async getPasswordPolicy(): Promise<PasswordPolicy> {
    try {
      const setting = await prisma.systemSetting.findUnique({
        where: { key: 'password_policy' },
      });

      if (setting && setting.value) {
        return { ...this.DEFAULT_POLICY, ...(setting.value as any) };
      }

      return this.DEFAULT_POLICY;
    } catch (error) {
      logger.error('Error retrieving password policy:', error);
      return this.DEFAULT_POLICY;
    }
  }

  /**
   * Update password policy
   */
  static async updatePasswordPolicy(policy: Partial<PasswordPolicy>): Promise<void> {
    try {
      const currentPolicy = await this.getPasswordPolicy();
      const newPolicy = { ...currentPolicy, ...policy };

      await prisma.systemSetting.upsert({
        where: { key: 'password_policy' },
        create: {
          key: 'password_policy',
          value: newPolicy,
        },
        update: {
          value: newPolicy,
          updatedAt: new Date(),
        },
      });

      logger.info('Password policy updated:', newPolicy);
    } catch (error) {
      logger.error('Error updating password policy:', error);
      throw new Error('Failed to update password policy');
    }
  }

  /**
   * Validate password against policy
   */
  static async validatePassword(
    password: string,
    userInfo?: {
      email?: string;
      firstName?: string;
      lastName?: string;
      username?: string;
    }
  ): Promise<PasswordValidationResult> {
    const policy = await this.getPasswordPolicy();
    const errors: string[] = [];
    let score = 0;

    // Length validation
    if (password.length < policy.minLength) {
      errors.push(`Password must be at least ${policy.minLength} characters long`);
    } else {
      score += Math.min(25, (password.length / policy.minLength) * 10);
    }

    if (password.length > policy.maxLength) {
      errors.push(`Password must not exceed ${policy.maxLength} characters`);
    }

    // Character requirements
    if (policy.requireUppercase && !/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    } else if (policy.requireUppercase) {
      score += 15;
    }

    if (policy.requireLowercase && !/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    } else if (policy.requireLowercase) {
      score += 15;
    }

    if (policy.requireNumbers && !/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    } else if (policy.requireNumbers) {
      score += 15;
    }

    if (policy.requireSpecialChars && !new RegExp(`[${this.escapeRegex(this.SPECIAL_CHARS)}]`).test(password)) {
      errors.push(`Password must contain at least one special character (${this.SPECIAL_CHARS})`);
    } else if (policy.requireSpecialChars) {
      score += 15;
    }

    // Common password check
    if (policy.preventCommonPasswords) {
      const lowerPassword = password.toLowerCase();
      if (this.COMMON_PASSWORDS.includes(lowerPassword)) {
        errors.push('Password is too common. Please choose a more unique password');
      } else {
        score += 10;
      }
    }

    // User info in password check
    if (policy.preventUserInfoInPassword && userInfo) {
      const lowerPassword = password.toLowerCase();
      const userInfoValues = [
        userInfo.email?.split('@')[0]?.toLowerCase(),
        userInfo.firstName?.toLowerCase(),
        userInfo.lastName?.toLowerCase(),
        userInfo.username?.toLowerCase(),
      ].filter(Boolean);

      for (const info of userInfoValues) {
        if (info && info.length > 2 && lowerPassword.includes(info)) {
          errors.push('Password must not contain personal information');
          break;
        }
      }

      if (!errors.some(e => e.includes('personal information'))) {
        score += 10;
      }
    }

    // Additional complexity scoring
    const uniqueChars = new Set(password).size;
    score += Math.min(10, uniqueChars / 2);

    // Determine strength
    let strength: 'weak' | 'fair' | 'good' | 'strong';
    if (score < 40) strength = 'weak';
    else if (score < 60) strength = 'fair';
    else if (score < 80) strength = 'good';
    else strength = 'strong';

    return {
      isValid: errors.length === 0,
      errors,
      strength,
      score: Math.min(100, score),
    };
  }

  /**
   * Check if password change is allowed (considering minimum age)
   */
  static async canChangePassword(userId: string): Promise<boolean> {
    try {
      const policy = await this.getPasswordPolicy();
      
      const lastPasswordChange = await prisma.passwordHistory.findFirst({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      });

      if (!lastPasswordChange) {
        return true;
      }

      const hoursSinceLastChange = 
        (Date.now() - lastPasswordChange.createdAt.getTime()) / (1000 * 60 * 60);

      return hoursSinceLastChange >= policy.minAge;
    } catch (error) {
      logger.error('Error checking password change eligibility:', error);
      return true; // Allow change if check fails
    }
  }

  /**
   * Check if password has expired
   */
  static async isPasswordExpired(userId: string): Promise<boolean> {
    try {
      const policy = await this.getPasswordPolicy();
      
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { passwordChangedAt: true },
      });

      if (!user?.passwordChangedAt) {
        return false; // No password change date means not expired
      }

      const daysSinceChange = 
        (Date.now() - user.passwordChangedAt.getTime()) / (1000 * 60 * 60 * 24);

      return daysSinceChange > policy.maxAge;
    } catch (error) {
      logger.error('Error checking password expiration:', error);
      return false;
    }
  }

  /**
   * Change user password with policy validation
   */
  static async changePassword(
    userId: string,
    newPassword: string,
    currentPassword?: string
  ): Promise<PasswordChangeResult> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          passwordHistory: {
            orderBy: { createdAt: 'desc' },
            take: 10,
          },
        },
      });

      if (!user) {
        return { success: false, errors: ['User not found'] };
      }

      // Verify current password if provided
      if (currentPassword && user.password) {
        const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isCurrentPasswordValid) {
          return { success: false, errors: ['Current password is incorrect'] };
        }
      }

      // Check if password change is allowed
      const canChange = await this.canChangePassword(userId);
      if (!canChange) {
        const policy = await this.getPasswordPolicy();
        return { 
          success: false, 
          errors: [`Password can only be changed once every ${policy.minAge} hours`] 
        };
      }

      // Validate new password
      const validation = await this.validatePassword(newPassword, {
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      });

      if (!validation.isValid) {
        return { success: false, errors: validation.errors };
      }

      // Check password history
      const policy = await this.getPasswordPolicy();
      if (policy.passwordHistoryCount > 0) {
        const recentPasswords = user.passwordHistory
          .slice(0, policy.passwordHistoryCount)
          .map(p => p.passwordHash);

        for (const oldHash of recentPasswords) {
          const isReused = await bcrypt.compare(newPassword, oldHash);
          if (isReused) {
            return { 
              success: false, 
              errors: [`Password cannot be one of your last ${policy.passwordHistoryCount} passwords`] 
            };
          }
        }
      }

      // Hash new password
      const hashedPassword = await bcrypt.hash(newPassword, 12);

      // Update user password
      await prisma.$transaction(async (tx) => {
        // Update user
        await tx.user.update({
          where: { id: userId },
          data: {
            password: hashedPassword,
            passwordChangedAt: new Date(),
            updatedAt: new Date(),
          },
        });

        // Add to password history
        if (user.password) {
          await tx.passwordHistory.create({
            data: {
              userId,
              passwordHash: user.password,
              createdAt: new Date(),
            },
          });
        }

        // Clean up old password history
        if (policy.passwordHistoryCount > 0) {
          const oldPasswords = await tx.passwordHistory.findMany({
            where: { userId },
            orderBy: { createdAt: 'desc' },
            skip: policy.passwordHistoryCount,
          });

          if (oldPasswords.length > 0) {
            await tx.passwordHistory.deleteMany({
              where: {
                id: { in: oldPasswords.map(p => p.id) },
              },
            });
          }
        }

        // Log security event
        await tx.securityEvent.create({
          data: {
            userId,
            event: 'PASSWORD_CHANGED',
            data: {
              timestamp: new Date().toISOString(),
              strength: validation.strength,
              score: validation.score,
            },
          },
        });
      });

      logger.info(`Password changed for user: ${userId}`);
      return { success: true, errors: [] };
    } catch (error) {
      logger.error('Password change error:', error);
      return { success: false, errors: ['Failed to change password'] };
    }
  }

  /**
   * Force password reset for user
   */
  static async forcePasswordReset(userId: string, reason: string): Promise<void> {
    try {
      await prisma.user.update({
        where: { id: userId },
        data: {
          forcePasswordReset: true,
          passwordResetReason: reason,
          updatedAt: new Date(),
        },
      });

      // Log security event
      await prisma.securityEvent.create({
        data: {
          userId,
          event: 'PASSWORD_RESET_FORCED',
          data: {
            reason,
            timestamp: new Date().toISOString(),
          },
        },
      });

      logger.info(`Password reset forced for user: ${userId}, reason: ${reason}`);
    } catch (error) {
      logger.error('Force password reset error:', error);
      throw new Error('Failed to force password reset');
    }
  }

  /**
   * Get users with expired passwords
   */
  static async getUsersWithExpiredPasswords(): Promise<string[]> {
    try {
      const policy = await this.getPasswordPolicy();
      const expirationDate = new Date();
      expirationDate.setDate(expirationDate.getDate() - policy.maxAge);

      const users = await prisma.user.findMany({
        where: {
          passwordChangedAt: {
            lt: expirationDate,
          },
          isActive: true,
        },
        select: { id: true },
      });

      return users.map(u => u.id);
    } catch (error) {
      logger.error('Error getting users with expired passwords:', error);
      return [];
    }
  }

  /**
   * Generate password strength report
   */
  static async generatePasswordStrengthReport(): Promise<{
    totalUsers: number;
    weakPasswords: number;
    expiredPasswords: number;
    noMFA: number;
  }> {
    try {
      const totalUsers = await prisma.user.count({
        where: { isActive: true },
      });

      const expiredPasswordUsers = await this.getUsersWithExpiredPasswords();
      
      const usersWithoutMFA = await prisma.user.count({
        where: {
          isActive: true,
          mfa: {
            isNot: {
              isEnabled: true,
            },
          },
        },
      });

      return {
        totalUsers,
        weakPasswords: 0, // Would need to implement password strength checking for existing passwords
        expiredPasswords: expiredPasswordUsers.length,
        noMFA: usersWithoutMFA,
      };
    } catch (error) {
      logger.error('Error generating password strength report:', error);
      throw new Error('Failed to generate password strength report');
    }
  }

  /**
   * Escape special characters for regex
   */
  private static escapeRegex(string: string): string {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

export default PasswordPolicyService;