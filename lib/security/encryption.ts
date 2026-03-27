import crypto from 'crypto';
import logger from '../logger';

export interface EncryptionResult {
  encrypted: string;
  iv: string;
  tag?: string;
}

export interface DecryptionOptions {
  encrypted: string;
  iv: string;
  tag?: string;
}

export class EncryptionService {
  private static readonly ALGORITHM = 'aes-256-gcm';
  private static readonly KEY_LENGTH = 32; // 256 bits
  private static readonly IV_LENGTH = 16; // 128 bits
  private static readonly TAG_LENGTH = 16; // 128 bits

  private static encryptionKey: Buffer | null = null;

  /**
   * Initialize encryption key from environment
   */
  static initialize(): void {
    const keyString = process.env.ENCRYPTION_KEY;
    if (!keyString) {
      throw new Error('ENCRYPTION_KEY environment variable is required');
    }

    if (keyString.length !== 64) { // 32 bytes = 64 hex characters
      throw new Error('ENCRYPTION_KEY must be 64 hex characters (32 bytes)');
    }

    this.encryptionKey = Buffer.from(keyString, 'hex');
    logger.info('Encryption service initialized');
  }

  /**
   * Generate a new encryption key
   */
  static generateKey(): string {
    return crypto.randomBytes(this.KEY_LENGTH).toString('hex');
  }

  /**
   * Encrypt data using AES-256-GCM
   */
  static encrypt(data: string): string {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      const iv = crypto.randomBytes(this.IV_LENGTH);
      const cipher = crypto.createCipher(this.ALGORITHM, this.encryptionKey!);
      cipher.setAAD(Buffer.from('fyp-planner', 'utf8'));

      let encrypted = cipher.update(data, 'utf8', 'hex');
      encrypted += cipher.final('hex');

      const tag = cipher.getAuthTag();

      // Combine IV, tag, and encrypted data
      const result = iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted;
      return result;
    } catch (error) {
      logger.error('Encryption error:', error);
      throw new Error('Failed to encrypt data');
    }
  }

  /**
   * Decrypt data using AES-256-GCM
   */
  static decrypt(encryptedData: string): string {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      const parts = encryptedData.split(':');
      if (parts.length !== 3) {
        throw new Error('Invalid encrypted data format');
      }

      const iv = Buffer.from(parts[0], 'hex');
      const tag = Buffer.from(parts[1], 'hex');
      const encrypted = parts[2];

      const decipher = crypto.createDecipher(this.ALGORITHM, this.encryptionKey!);
      decipher.setAuthTag(tag);
      decipher.setAAD(Buffer.from('fyp-planner', 'utf8'));

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      logger.error('Decryption error:', error);
      throw new Error('Failed to decrypt data');
    }
  }

  /**
   * Encrypt file data
   */
  static encryptFile(fileBuffer: Buffer): EncryptionResult {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      const iv = crypto.randomBytes(this.IV_LENGTH);
      const cipher = crypto.createCipher(this.ALGORITHM, this.encryptionKey!);
      
      const encrypted = Buffer.concat([
        cipher.update(fileBuffer),
        cipher.final()
      ]);

      const tag = cipher.getAuthTag();

      return {
        encrypted: encrypted.toString('base64'),
        iv: iv.toString('hex'),
        tag: tag.toString('hex'),
      };
    } catch (error) {
      logger.error('File encryption error:', error);
      throw new Error('Failed to encrypt file');
    }
  }

  /**
   * Decrypt file data
   */
  static decryptFile(options: DecryptionOptions): Buffer {
    try {
      if (!this.encryptionKey) {
        this.initialize();
      }

      if (!options.tag) {
        throw new Error('Authentication tag is required for file decryption');
      }

      const iv = Buffer.from(options.iv, 'hex');
      const tag = Buffer.from(options.tag, 'hex');
      const encrypted = Buffer.from(options.encrypted, 'base64');

      const decipher = crypto.createDecipher(this.ALGORITHM, this.encryptionKey!);
      decipher.setAuthTag(tag);

      const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final()
      ]);

      return decrypted;
    } catch (error) {
      logger.error('File decryption error:', error);
      throw new Error('Failed to decrypt file');
    }
  }

  /**
   * Hash data using SHA-256
   */
  static hash(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Hash data with salt using SHA-256
   */
  static hashWithSalt(data: string, salt?: string): { hash: string; salt: string } {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const hash = crypto.createHash('sha256').update(data + actualSalt).digest('hex');
    return { hash, salt: actualSalt };
  }

  /**
   * Verify hashed data
   */
  static verifyHash(data: string, hash: string, salt: string): boolean {
    const { hash: computedHash } = this.hashWithSalt(data, salt);
    return computedHash === hash;
  }

  /**
   * Generate HMAC signature
   */
  static generateHMAC(data: string, secret?: string): string {
    const actualSecret = secret || process.env.HMAC_SECRET || 'default-secret';
    return crypto.createHmac('sha256', actualSecret).update(data).digest('hex');
  }

  /**
   * Verify HMAC signature
   */
  static verifyHMAC(data: string, signature: string, secret?: string): boolean {
    const expectedSignature = this.generateHMAC(data, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSignature, 'hex')
    );
  }

  /**
   * Generate secure random token
   */
  static generateToken(length: number = 32): string {
    return crypto.randomBytes(length).toString('hex');
  }

  /**
   * Generate UUID v4
   */
  static generateUUID(): string {
    return crypto.randomUUID();
  }

  /**
   * Derive key from password using PBKDF2
   */
  static deriveKey(password: string, salt?: string, iterations: number = 100000): { key: string; salt: string } {
    const actualSalt = salt || crypto.randomBytes(16).toString('hex');
    const key = crypto.pbkdf2Sync(password, actualSalt, iterations, this.KEY_LENGTH, 'sha256');
    return { key: key.toString('hex'), salt: actualSalt };
  }

  /**
   * Encrypt data with password-derived key
   */
  static encryptWithPassword(data: string, password: string): string {
    try {
      const { key, salt } = this.deriveKey(password);
      const keyBuffer = Buffer.from(key, 'hex');
      
      const iv = crypto.randomBytes(this.IV_LENGTH);
      const cipher = crypto.createCipher(this.ALGORITHM, keyBuffer);
      
      let encrypted = cipher.update(data, 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const tag = cipher.getAuthTag();
      
      // Combine salt, IV, tag, and encrypted data
      return salt + ':' + iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted;
    } catch (error) {
      logger.error('Password encryption error:', error);
      throw new Error('Failed to encrypt with password');
    }
  }

  /**
   * Decrypt data with password-derived key
   */
  static decryptWithPassword(encryptedData: string, password: string): string {
    try {
      const parts = encryptedData.split(':');
      if (parts.length !== 4) {
        throw new Error('Invalid encrypted data format');
      }

      const salt = parts[0];
      const iv = Buffer.from(parts[1], 'hex');
      const tag = Buffer.from(parts[2], 'hex');
      const encrypted = parts[3];

      const { key } = this.deriveKey(password, salt);
      const keyBuffer = Buffer.from(key, 'hex');

      const decipher = crypto.createDecipher(this.ALGORITHM, keyBuffer);
      decipher.setAuthTag(tag);

      let decrypted = decipher.update(encrypted, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      return decrypted;
    } catch (error) {
      logger.error('Password decryption error:', error);
      throw new Error('Failed to decrypt with password');
    }
  }

  /**
   * Generate RSA key pair
   */
  static generateRSAKeyPair(keySize: number = 2048): { publicKey: string; privateKey: string } {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: keySize,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    return { publicKey, privateKey };
  }

  /**
   * Encrypt data with RSA public key
   */
  static encryptRSA(data: string, publicKey: string): string {
    try {
      const encrypted = crypto.publicEncrypt(
        {
          key: publicKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: 'sha256',
        },
        Buffer.from(data, 'utf8')
      );
      
      return encrypted.toString('base64');
    } catch (error) {
      logger.error('RSA encryption error:', error);
      throw new Error('Failed to encrypt with RSA');
    }
  }

  /**
   * Decrypt data with RSA private key
   */
  static decryptRSA(encryptedData: string, privateKey: string): string {
    try {
      const decrypted = crypto.privateDecrypt(
        {
          key: privateKey,
          padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
          oaepHash: 'sha256',
        },
        Buffer.from(encryptedData, 'base64')
      );
      
      return decrypted.toString('utf8');
    } catch (error) {
      logger.error('RSA decryption error:', error);
      throw new Error('Failed to decrypt with RSA');
    }
  }

  /**
   * Sign data with RSA private key
   */
  static signRSA(data: string, privateKey: string): string {
    try {
      const signature = crypto.sign('sha256', Buffer.from(data, 'utf8'), {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
      });
      
      return signature.toString('base64');
    } catch (error) {
      logger.error('RSA signing error:', error);
      throw new Error('Failed to sign with RSA');
    }
  }

  /**
   * Verify RSA signature
   */
  static verifyRSA(data: string, signature: string, publicKey: string): boolean {
    try {
      return crypto.verify(
        'sha256',
        Buffer.from(data, 'utf8'),
        {
          key: publicKey,
          padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
        },
        Buffer.from(signature, 'base64')
      );
    } catch (error) {
      logger.error('RSA verification error:', error);
      return false;
    }
  }

  /**
   * Constant-time string comparison
   */
  static constantTimeCompare(a: string, b: string): boolean {
    if (a.length !== b.length) {
      return false;
    }

    return crypto.timingSafeEqual(
      Buffer.from(a, 'utf8'),
      Buffer.from(b, 'utf8')
    );
  }
}

// Export convenience functions
export const encrypt = EncryptionService.encrypt.bind(EncryptionService);
export const decrypt = EncryptionService.decrypt.bind(EncryptionService);
export const hash = EncryptionService.hash.bind(EncryptionService);
export const generateToken = EncryptionService.generateToken.bind(EncryptionService);
export const generateUUID = EncryptionService.generateUUID.bind(EncryptionService);

export default EncryptionService;