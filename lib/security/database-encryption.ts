import { EncryptionService } from './encryption';
import prisma from '../prisma';
import logger from '../logger';

export interface EncryptedField {
  tableName: string;
  fieldName: string;
  encryptionType: 'symmetric' | 'hash' | 'tokenized';
  isRequired: boolean;
}

export interface DataAnonymizationRule {
  tableName: string;
  fieldName: string;
  anonymizationType: 'mask' | 'pseudonymize' | 'generalize' | 'suppress';
  preserveFormat?: boolean;
  maskCharacter?: string;
}

export class DatabaseEncryptionService {
  // Define fields that should be encrypted
  private static readonly ENCRYPTED_FIELDS: EncryptedField[] = [
    // User sensitive data
    { tableName: 'users', fieldName: 'email', encryptionType: 'symmetric', isRequired: true },
    { tableName: 'users', fieldName: 'firstName', encryptionType: 'symmetric', isRequired: false },
    { tableName: 'users', fieldName: 'lastName', encryptionType: 'symmetric', isRequired: false },
    
    // Student data
    { tableName: 'students', fieldName: 'studentNumber', encryptionType: 'symmetric', isRequired: true },
    
    // Lecturer data
    { tableName: 'lecturers', fieldName: 'employeeNumber', encryptionType: 'symmetric', isRequired: true },
    { tableName: 'lecturers', fieldName: 'officeLocation', encryptionType: 'symmetric', isRequired: false },
    
    // Communication data
    { tableName: 'messages', fieldName: 'content', encryptionType: 'symmetric', isRequired: true },
    
    // File metadata
    { tableName: 'files', fieldName: 'originalName', encryptionType: 'symmetric', isRequired: false },
    
    // Meeting notes
    { tableName: 'meetings', fieldName: 'notes', encryptionType: 'symmetric', isRequired: false },
    
    // Feedback content
    { tableName: 'feedback', fieldName: 'content', encryptionType: 'symmetric', isRequired: false },
    
    // Security sensitive data
    { tableName: 'user_mfa', fieldName: 'secret', encryptionType: 'symmetric', isRequired: true },
    { tableName: 'user_mfa', fieldName: 'backupCodes', encryptionType: 'symmetric', isRequired: true },
    { tableName: 'user_sessions', fieldName: 'sessionToken', encryptionType: 'hash', isRequired: true },
    { tableName: 'sso_providers', fieldName: 'config', encryptionType: 'symmetric', isRequired: true },
  ];

  // Define anonymization rules for analytics and reporting
  private static readonly ANONYMIZATION_RULES: DataAnonymizationRule[] = [
    { tableName: 'users', fieldName: 'email', anonymizationType: 'mask', maskCharacter: '*' },
    { tableName: 'users', fieldName: 'firstName', anonymizationType: 'pseudonymize' },
    { tableName: 'users', fieldName: 'lastName', anonymizationType: 'pseudonymize' },
    { tableName: 'students', fieldName: 'studentNumber', anonymizationType: 'mask', preserveFormat: true },
    { tableName: 'lecturers', fieldName: 'employeeNumber', anonymizationType: 'mask', preserveFormat: true },
    { tableName: 'user_sessions', fieldName: 'ipAddress', anonymizationType: 'generalize' },
    { tableName: 'security_events', fieldName: 'ipAddress', anonymizationType: 'generalize' },
  ];

  /**
   * Encrypt sensitive field data
   */
  static encryptField(value: string, fieldConfig: EncryptedField): string {
    try {
      switch (fieldConfig.encryptionType) {
        case 'symmetric':
          return EncryptionService.encrypt(value);
        case 'hash':
          return EncryptionService.hash(value);
        case 'tokenized':
          // For tokenization, we'd typically use a separate tokenization service
          // For now, we'll use encryption with a different key derivation
          return EncryptionService.encrypt(`token:${value}`);
        default:
          throw new Error(`Unsupported encryption type: ${fieldConfig.encryptionType}`);
      }
    } catch (error) {
      logger.error('Field encryption error:', error);
      throw new Error('Failed to encrypt field');
    }
  }

  /**
   * Decrypt sensitive field data
   */
  static decryptField(encryptedValue: string, fieldConfig: EncryptedField): string {
    try {
      switch (fieldConfig.encryptionType) {
        case 'symmetric':
          return EncryptionService.decrypt(encryptedValue);
        case 'tokenized':
          const decrypted = EncryptionService.decrypt(encryptedValue);
          return decrypted.startsWith('token:') ? decrypted.substring(6) : decrypted;
        case 'hash':
          throw new Error('Hash values cannot be decrypted');
        default:
          throw new Error(`Unsupported encryption type: ${fieldConfig.encryptionType}`);
      }
    } catch (error) {
      logger.error('Field decryption error:', error);
      throw new Error('Failed to decrypt field');
    }
  }

  /**
   * Encrypt user data before storing
   */
  static encryptUserData(userData: any): any {
    const encrypted = { ...userData };
    
    // Encrypt email
    if (encrypted.email) {
      encrypted.email = this.encryptField(encrypted.email, {
        tableName: 'users',
        fieldName: 'email',
        encryptionType: 'symmetric',
        isRequired: true,
      });
    }

    // Encrypt names
    if (encrypted.firstName) {
      encrypted.firstName = this.encryptField(encrypted.firstName, {
        tableName: 'users',
        fieldName: 'firstName',
        encryptionType: 'symmetric',
        isRequired: false,
      });
    }

    if (encrypted.lastName) {
      encrypted.lastName = this.encryptField(encrypted.lastName, {
        tableName: 'users',
        fieldName: 'lastName',
        encryptionType: 'symmetric',
        isRequired: false,
      });
    }

    return encrypted;
  }

  /**
   * Decrypt user data after retrieval
   */
  static decryptUserData(encryptedData: any): any {
    const decrypted = { ...encryptedData };
    
    try {
      // Decrypt email
      if (decrypted.email) {
        decrypted.email = this.decryptField(decrypted.email, {
          tableName: 'users',
          fieldName: 'email',
          encryptionType: 'symmetric',
          isRequired: true,
        });
      }

      // Decrypt names
      if (decrypted.firstName) {
        decrypted.firstName = this.decryptField(decrypted.firstName, {
          tableName: 'users',
          fieldName: 'firstName',
          encryptionType: 'symmetric',
          isRequired: false,
        });
      }

      if (decrypted.lastName) {
        decrypted.lastName = this.decryptField(decrypted.lastName, {
          tableName: 'users',
          fieldName: 'lastName',
          encryptionType: 'symmetric',
          isRequired: false,
        });
      }
    } catch (error) {
      logger.error('User data decryption error:', error);
      // Return original data if decryption fails (might not be encrypted)
      return encryptedData;
    }

    return decrypted;
  }

  /**
   * Encrypt message content
   */
  static encryptMessage(content: string): string {
    return this.encryptField(content, {
      tableName: 'messages',
      fieldName: 'content',
      encryptionType: 'symmetric',
      isRequired: true,
    });
  }

  /**
   * Decrypt message content
   */
  static decryptMessage(encryptedContent: string): string {
    return this.decryptField(encryptedContent, {
      tableName: 'messages',
      fieldName: 'content',
      encryptionType: 'symmetric',
      isRequired: true,
    });
  }

  /**
   * Anonymize data for analytics and reporting
   */
  static anonymizeData(data: any, tableName: string): any {
    const anonymized = { ...data };
    
    const rules = this.ANONYMIZATION_RULES.filter(rule => rule.tableName === tableName);
    
    for (const rule of rules) {
      if (anonymized[rule.fieldName]) {
        anonymized[rule.fieldName] = this.applyAnonymization(
          anonymized[rule.fieldName],
          rule
        );
      }
    }

    return anonymized;
  }

  /**
   * Apply specific anonymization technique
   */
  private static applyAnonymization(value: string, rule: DataAnonymizationRule): string {
    switch (rule.anonymizationType) {
      case 'mask':
        return this.maskValue(value, rule.maskCharacter || '*', rule.preserveFormat);
      
      case 'pseudonymize':
        return this.pseudonymizeValue(value);
      
      case 'generalize':
        return this.generalizeValue(value, rule.fieldName);
      
      case 'suppress':
        return '[SUPPRESSED]';
      
      default:
        return value;
    }
  }

  /**
   * Mask value with specified character
   */
  private static maskValue(value: string, maskChar: string, preserveFormat?: boolean): string {
    if (!preserveFormat) {
      return maskChar.repeat(value.length);
    }

    // Preserve format for emails, phone numbers, etc.
    if (value.includes('@')) {
      // Email masking
      const [local, domain] = value.split('@');
      const maskedLocal = local.charAt(0) + maskChar.repeat(local.length - 2) + local.charAt(local.length - 1);
      return `${maskedLocal}@${domain}`;
    }

    // Default format preservation
    return value.charAt(0) + maskChar.repeat(Math.max(0, value.length - 2)) + value.charAt(value.length - 1);
  }

  /**
   * Generate pseudonym for value
   */
  private static pseudonymizeValue(value: string): string {
    // Generate consistent pseudonym based on hash
    const hash = EncryptionService.hash(value);
    const pseudonym = hash.substring(0, 8).toUpperCase();
    return `ANON_${pseudonym}`;
  }

  /**
   * Generalize value (e.g., IP addresses, dates)
   */
  private static generalizeValue(value: string, fieldName: string): string {
    if (fieldName === 'ipAddress') {
      // Generalize IP address to subnet
      const parts = value.split('.');
      if (parts.length === 4) {
        return `${parts[0]}.${parts[1]}.${parts[2]}.0`;
      }
    }

    if (fieldName.includes('date') || fieldName.includes('time')) {
      // Generalize to month/year
      const date = new Date(value);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    }

    return value;
  }

  /**
   * Encrypt all existing unencrypted data
   */
  static async encryptExistingData(): Promise<{
    usersEncrypted: number;
    messagesEncrypted: number;
    errors: string[];
  }> {
    const results = {
      usersEncrypted: 0,
      messagesEncrypted: 0,
      errors: [] as string[],
    };

    try {
      // Encrypt user data
      const users = await prisma.user.findMany({
        where: {
          // Find users where email doesn't look encrypted (no colons)
          email: { not: { contains: ':' } },
        },
      });

      for (const user of users) {
        try {
          const encryptedData = this.encryptUserData({
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
          });

          await prisma.user.update({
            where: { id: user.id },
            data: {
              email: encryptedData.email,
              firstName: encryptedData.firstName,
              lastName: encryptedData.lastName,
            },
          });

          results.usersEncrypted++;
        } catch (error) {
          results.errors.push(`Failed to encrypt user ${user.id}: ${error}`);
        }
      }

      // Encrypt message content
      const messages = await prisma.message.findMany({
        where: {
          // Find messages where content doesn't look encrypted
          content: { not: { contains: ':' } },
        },
      });

      for (const message of messages) {
        try {
          const encryptedContent = this.encryptMessage(message.content);

          await prisma.message.update({
            where: { id: message.id },
            data: { content: encryptedContent },
          });

          results.messagesEncrypted++;
        } catch (error) {
          results.errors.push(`Failed to encrypt message ${message.id}: ${error}`);
        }
      }

      logger.info('Existing data encryption completed:', results);
      return results;
    } catch (error) {
      logger.error('Existing data encryption error:', error);
      throw error;
    }
  }

  /**
   * Create anonymized dataset for analytics
   */
  static async createAnonymizedDataset(
    tables: string[],
    outputPath?: string
  ): Promise<{ [tableName: string]: any[] }> {
    const dataset: { [tableName: string]: any[] } = {};

    try {
      for (const tableName of tables) {
        let data: any[] = [];

        // Get data based on table name
        switch (tableName) {
          case 'users':
            data = await prisma.user.findMany({
              select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                role: true,
                createdAt: true,
                lastLoginAt: true,
                isActive: true,
              },
            });
            break;

          case 'projects':
            data = await prisma.project.findMany({
              select: {
                id: true,
                title: true,
                status: true,
                startDate: true,
                endDate: true,
                progressPercentage: true,
                createdAt: true,
              },
            });
            break;

          case 'tasks':
            data = await prisma.task.findMany({
              select: {
                id: true,
                title: true,
                status: true,
                priority: true,
                dueDate: true,
                completedAt: true,
                createdAt: true,
              },
            });
            break;

          case 'submissions':
            data = await prisma.submission.findMany({
              select: {
                id: true,
                title: true,
                status: true,
                submittedAt: true,
                grade: true,
                createdAt: true,
              },
            });
            break;

          default:
            logger.warn(`Unknown table for anonymization: ${tableName}`);
            continue;
        }

        // Apply anonymization
        dataset[tableName] = data.map(record => 
          this.anonymizeData(record, tableName)
        );
      }

      // Optionally write to file
      if (outputPath) {
        const fs = await import('fs/promises');
        await fs.writeFile(outputPath, JSON.stringify(dataset, null, 2));
        logger.info(`Anonymized dataset written to: ${outputPath}`);
      }

      return dataset;
    } catch (error) {
      logger.error('Anonymized dataset creation error:', error);
      throw error;
    }
  }

  /**
   * Validate data encryption status
   */
  static async validateEncryptionStatus(): Promise<{
    totalRecords: number;
    encryptedRecords: number;
    unencryptedRecords: number;
    issues: string[];
  }> {
    const issues: string[] = [];
    let totalRecords = 0;
    let encryptedRecords = 0;
    let unencryptedRecords = 0;

    try {
      // Check users table
      const users = await prisma.user.findMany({
        select: { id: true, email: true, firstName: true, lastName: true },
      });

      for (const user of users) {
        totalRecords++;
        
        // Check if email looks encrypted (contains colons from our encryption format)
        if (user.email.includes(':')) {
          encryptedRecords++;
        } else {
          unencryptedRecords++;
          issues.push(`User ${user.id} has unencrypted email`);
        }
      }

      // Check messages table
      const messages = await prisma.message.findMany({
        select: { id: true, content: true },
        take: 1000, // Sample for performance
      });

      for (const message of messages) {
        totalRecords++;
        
        if (message.content.includes(':')) {
          encryptedRecords++;
        } else {
          unencryptedRecords++;
          issues.push(`Message ${message.id} has unencrypted content`);
        }
      }

      return {
        totalRecords,
        encryptedRecords,
        unencryptedRecords,
        issues,
      };
    } catch (error) {
      logger.error('Encryption validation error:', error);
      throw error;
    }
  }

  /**
   * Generate encryption key rotation plan
   */
  static async generateKeyRotationPlan(): Promise<{
    affectedTables: string[];
    estimatedRecords: number;
    estimatedTime: string;
    steps: string[];
  }> {
    try {
      const affectedTables = [...new Set(this.ENCRYPTED_FIELDS.map(f => f.tableName))];
      
      // Estimate affected records
      let estimatedRecords = 0;
      for (const table of affectedTables) {
        switch (table) {
          case 'users':
            estimatedRecords += await prisma.user.count();
            break;
          case 'messages':
            estimatedRecords += await prisma.message.count();
            break;
          // Add other tables as needed
        }
      }

      // Estimate time (rough calculation: 100 records per second)
      const estimatedSeconds = Math.ceil(estimatedRecords / 100);
      const estimatedTime = `${Math.floor(estimatedSeconds / 60)} minutes ${estimatedSeconds % 60} seconds`;

      const steps = [
        'Generate new encryption key',
        'Create backup of current encrypted data',
        'Decrypt data with old key',
        'Re-encrypt data with new key',
        'Update key references',
        'Verify data integrity',
        'Securely destroy old key',
      ];

      return {
        affectedTables,
        estimatedRecords,
        estimatedTime,
        steps,
      };
    } catch (error) {
      logger.error('Key rotation plan generation error:', error);
      throw error;
    }
  }
}

export default DatabaseEncryptionService;