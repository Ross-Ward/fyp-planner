import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { EncryptionService } from './encryption';
import prisma from '../prisma';
import logger from '../logger';

export interface EncryptedFileMetadata {
  id: string;
  originalName: string;
  encryptedPath: string;
  iv: string;
  tag: string;
  size: number;
  mimeType: string;
  checksum: string;
  encryptionMethod: 'aes-256-gcm' | 'rsa' | 'hybrid';
  keyId?: string;
}

export interface FileAccessLog {
  fileId: string;
  userId: string;
  action: 'read' | 'write' | 'delete' | 'share';
  timestamp: Date;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  reason?: string;
}

export class FileEncryptionService {
  private static readonly CHUNK_SIZE = 64 * 1024; // 64KB chunks
  private static readonly ENCRYPTED_DIR = process.env.ENCRYPTED_FILES_DIR || './encrypted-files';

  /**
   * Initialize encrypted files directory
   */
  static async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.ENCRYPTED_DIR, { recursive: true });
      logger.info('File encryption service initialized');
    } catch (error) {
      logger.error('Failed to initialize file encryption service:', error);
      throw new Error('File encryption initialization failed');
    }
  }

  /**
   * Encrypt and store file
   */
  static async encryptFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
    userId: string,
    projectId?: string
  ): Promise<EncryptedFileMetadata> {
    try {
      await this.initialize();

      const fileId = crypto.randomUUID();
      const checksum = crypto.createHash('sha256').update(fileBuffer).digest('hex');
      
      // Encrypt file content
      const encryptionResult = EncryptionService.encryptFile(fileBuffer);
      
      // Generate encrypted file path
      const encryptedFileName = `${fileId}.enc`;
      const encryptedPath = path.join(this.ENCRYPTED_DIR, encryptedFileName);
      
      // Write encrypted file
      await fs.writeFile(encryptedPath, encryptionResult.encrypted, 'base64');
      
      // Create file metadata
      const metadata: EncryptedFileMetadata = {
        id: fileId,
        originalName,
        encryptedPath,
        iv: encryptionResult.iv,
        tag: encryptionResult.tag!,
        size: fileBuffer.length,
        mimeType,
        checksum,
        encryptionMethod: 'aes-256-gcm',
      };

      // Store in database
      await prisma.file.create({
        data: {
          id: fileId,
          uploaderId: userId,
          projectId,
          filename: encryptedFileName,
          originalName,
          mimeType,
          size: fileBuffer.length,
          path: encryptedPath,
          metadata: {
            encrypted: true,
            iv: encryptionResult.iv,
            tag: encryptionResult.tag,
            checksum,
            encryptionMethod: 'aes-256-gcm',
          },
          uploadedAt: new Date(),
        },
      });

      // Log file encryption
      await this.logFileAccess({
        fileId,
        userId,
        action: 'write',
        timestamp: new Date(),
        success: true,
      });

      logger.info(`File encrypted and stored: ${fileId}`);
      return metadata;
    } catch (error) {
      logger.error('File encryption error:', error);
      throw new Error('Failed to encrypt file');
    }
  }

  /**
   * Decrypt and retrieve file
   */
  static async decryptFile(
    fileId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<{ buffer: Buffer; metadata: EncryptedFileMetadata }> {
    try {
      // Get file metadata from database
      const fileRecord = await prisma.file.findUnique({
        where: { id: fileId },
        include: {
          project: {
            include: {
              student: true,
              lecturer: true,
            },
          },
        },
      });

      if (!fileRecord) {
        await this.logFileAccess({
          fileId,
          userId,
          action: 'read',
          timestamp: new Date(),
          ipAddress,
          userAgent,
          success: false,
          reason: 'File not found',
        });
        throw new Error('File not found');
      }

      // Check access permissions
      const hasAccess = await this.checkFileAccess(fileRecord, userId);
      if (!hasAccess) {
        await this.logFileAccess({
          fileId,
          userId,
          action: 'read',
          timestamp: new Date(),
          ipAddress,
          userAgent,
          success: false,
          reason: 'Access denied',
        });
        throw new Error('Access denied');
      }

      const metadata = fileRecord.metadata as any;
      
      if (!metadata.encrypted) {
        throw new Error('File is not encrypted');
      }

      // Read encrypted file
      const encryptedData = await fs.readFile(fileRecord.path, 'base64');
      
      // Decrypt file
      const decryptedBuffer = EncryptionService.decryptFile({
        encrypted: encryptedData,
        iv: metadata.iv,
        tag: metadata.tag,
      });

      // Verify checksum
      const checksum = crypto.createHash('sha256').update(decryptedBuffer).digest('hex');
      if (checksum !== metadata.checksum) {
        await this.logFileAccess({
          fileId,
          userId,
          action: 'read',
          timestamp: new Date(),
          ipAddress,
          userAgent,
          success: false,
          reason: 'Checksum verification failed',
        });
        throw new Error('File integrity check failed');
      }

      // Log successful access
      await this.logFileAccess({
        fileId,
        userId,
        action: 'read',
        timestamp: new Date(),
        ipAddress,
        userAgent,
        success: true,
      });

      const fileMetadata: EncryptedFileMetadata = {
        id: fileRecord.id,
        originalName: fileRecord.originalName,
        encryptedPath: fileRecord.path,
        iv: metadata.iv,
        tag: metadata.tag,
        size: fileRecord.size,
        mimeType: fileRecord.mimeType,
        checksum: metadata.checksum,
        encryptionMethod: metadata.encryptionMethod,
      };

      logger.info(`File decrypted and accessed: ${fileId} by user: ${userId}`);
      return { buffer: decryptedBuffer, metadata: fileMetadata };
    } catch (error) {
      logger.error('File decryption error:', error);
      throw error;
    }
  }

  /**
   * Securely delete encrypted file
   */
  static async deleteFile(
    fileId: string,
    userId: string,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    try {
      // Get file metadata
      const fileRecord = await prisma.file.findUnique({
        where: { id: fileId },
        include: {
          project: {
            include: {
              student: true,
              lecturer: true,
            },
          },
        },
      });

      if (!fileRecord) {
        throw new Error('File not found');
      }

      // Check delete permissions
      const canDelete = await this.checkFileDeleteAccess(fileRecord, userId);
      if (!canDelete) {
        await this.logFileAccess({
          fileId,
          userId,
          action: 'delete',
          timestamp: new Date(),
          ipAddress,
          userAgent,
          success: false,
          reason: 'Access denied',
        });
        throw new Error('Access denied');
      }

      // Securely overwrite file before deletion
      await this.secureFileWipe(fileRecord.path);

      // Mark file as deleted in database
      await prisma.file.update({
        where: { id: fileId },
        data: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      });

      // Log deletion
      await this.logFileAccess({
        fileId,
        userId,
        action: 'delete',
        timestamp: new Date(),
        ipAddress,
        userAgent,
        success: true,
      });

      logger.info(`File securely deleted: ${fileId} by user: ${userId}`);
    } catch (error) {
      logger.error('File deletion error:', error);
      throw error;
    }
  }

  /**
   * Encrypt file in place (for existing files)
   */
  static async encryptExistingFile(fileId: string): Promise<void> {
    try {
      const fileRecord = await prisma.file.findUnique({
        where: { id: fileId },
      });

      if (!fileRecord) {
        throw new Error('File not found');
      }

      const metadata = fileRecord.metadata as any;
      if (metadata?.encrypted) {
        return; // Already encrypted
      }

      // Read original file
      const originalBuffer = await fs.readFile(fileRecord.path);
      
      // Encrypt file
      const encryptionResult = EncryptionService.encryptFile(originalBuffer);
      
      // Generate checksum
      const checksum = crypto.createHash('sha256').update(originalBuffer).digest('hex');
      
      // Write encrypted file to new location
      const encryptedFileName = `${fileId}.enc`;
      const encryptedPath = path.join(this.ENCRYPTED_DIR, encryptedFileName);
      await fs.writeFile(encryptedPath, encryptionResult.encrypted, 'base64');
      
      // Securely delete original file
      await this.secureFileWipe(fileRecord.path);
      
      // Update database record
      await prisma.file.update({
        where: { id: fileId },
        data: {
          path: encryptedPath,
          filename: encryptedFileName,
          metadata: {
            ...metadata,
            encrypted: true,
            iv: encryptionResult.iv,
            tag: encryptionResult.tag,
            checksum,
            encryptionMethod: 'aes-256-gcm',
          },
        },
      });

      logger.info(`Existing file encrypted: ${fileId}`);
    } catch (error) {
      logger.error('Existing file encryption error:', error);
      throw error;
    }
  }

  /**
   * Batch encrypt all unencrypted files
   */
  static async encryptAllFiles(): Promise<{ success: number; failed: number }> {
    try {
      const unencryptedFiles = await prisma.file.findMany({
        where: {
          isDeleted: false,
          OR: [
            { metadata: { equals: null } },
            { metadata: { path: ['encrypted'], equals: false } },
            { metadata: { not: { path: ['encrypted'] } } },
          ],
        },
      });

      let success = 0;
      let failed = 0;

      for (const file of unencryptedFiles) {
        try {
          await this.encryptExistingFile(file.id);
          success++;
        } catch (error) {
          logger.error(`Failed to encrypt file ${file.id}:`, error);
          failed++;
        }
      }

      logger.info(`Batch encryption completed: ${success} success, ${failed} failed`);
      return { success, failed };
    } catch (error) {
      logger.error('Batch encryption error:', error);
      throw error;
    }
  }

  /**
   * Check file access permissions
   */
  private static async checkFileAccess(fileRecord: any, userId: string): Promise<boolean> {
    // File uploader can always access
    if (fileRecord.uploaderId === userId) {
      return true;
    }

    // If file belongs to a project, check project access
    if (fileRecord.project) {
      // Student can access files in their project
      if (fileRecord.project.student?.userId === userId) {
        return true;
      }
      
      // Lecturer can access files in supervised projects
      if (fileRecord.project.lecturer?.userId === userId) {
        return true;
      }
    }

    // Check if file is public
    if (fileRecord.isPublic) {
      return true;
    }

    return false;
  }

  /**
   * Check file deletion permissions
   */
  private static async checkFileDeleteAccess(fileRecord: any, userId: string): Promise<boolean> {
    // File uploader can delete
    if (fileRecord.uploaderId === userId) {
      return true;
    }

    // Project owner (student) can delete files in their project
    if (fileRecord.project?.student?.userId === userId) {
      return true;
    }

    // Lecturer can delete files in supervised projects
    if (fileRecord.project?.lecturer?.userId === userId) {
      return true;
    }

    return false;
  }

  /**
   * Securely wipe file by overwriting with random data
   */
  private static async secureFileWipe(filePath: string): Promise<void> {
    try {
      const stats = await fs.stat(filePath);
      const fileSize = stats.size;
      
      // Overwrite with random data 3 times
      for (let i = 0; i < 3; i++) {
        const randomData = crypto.randomBytes(fileSize);
        await fs.writeFile(filePath, randomData);
      }
      
      // Finally delete the file
      await fs.unlink(filePath);
    } catch (error) {
      logger.error('Secure file wipe error:', error);
      // Still try to delete the file
      try {
        await fs.unlink(filePath);
      } catch (deleteError) {
        logger.error('File deletion error:', deleteError);
      }
    }
  }

  /**
   * Log file access events
   */
  private static async logFileAccess(log: FileAccessLog): Promise<void> {
    try {
      await prisma.fileAccessLog.create({
        data: {
          fileId: log.fileId,
          userId: log.userId,
          action: log.action,
          timestamp: log.timestamp,
          ipAddress: log.ipAddress,
          userAgent: log.userAgent,
          success: log.success,
          reason: log.reason,
        },
      });
    } catch (error) {
      logger.error('File access logging error:', error);
    }
  }

  /**
   * Get file access logs
   */
  static async getFileAccessLogs(
    fileId: string,
    userId: string,
    limit: number = 50
  ): Promise<FileAccessLog[]> {
    try {
      // Check if user can view access logs for this file
      const fileRecord = await prisma.file.findUnique({
        where: { id: fileId },
        include: {
          project: {
            include: {
              student: true,
              lecturer: true,
            },
          },
        },
      });

      if (!fileRecord) {
        throw new Error('File not found');
      }

      const hasAccess = await this.checkFileAccess(fileRecord, userId);
      if (!hasAccess) {
        throw new Error('Access denied');
      }

      const logs = await prisma.fileAccessLog.findMany({
        where: { fileId },
        orderBy: { timestamp: 'desc' },
        take: limit,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      return logs.map(log => ({
        fileId: log.fileId,
        userId: log.userId,
        action: log.action as 'read' | 'write' | 'delete' | 'share',
        timestamp: log.timestamp,
        ipAddress: log.ipAddress,
        userAgent: log.userAgent,
        success: log.success,
        reason: log.reason,
      }));
    } catch (error) {
      logger.error('Get file access logs error:', error);
      throw error;
    }
  }

  /**
   * Generate file integrity report
   */
  static async generateIntegrityReport(): Promise<{
    totalFiles: number;
    encryptedFiles: number;
    integrityIssues: string[];
  }> {
    try {
      const totalFiles = await prisma.file.count({
        where: { isDeleted: false },
      });

      const encryptedFiles = await prisma.file.count({
        where: {
          isDeleted: false,
          metadata: {
            path: ['encrypted'],
            equals: true,
          },
        },
      });

      const integrityIssues: string[] = [];

      // Check for files that should be encrypted but aren't
      const unencryptedFiles = await prisma.file.findMany({
        where: {
          isDeleted: false,
          OR: [
            { metadata: { equals: null } },
            { metadata: { path: ['encrypted'], equals: false } },
            { metadata: { not: { path: ['encrypted'] } } },
          ],
        },
        select: { id: true, originalName: true },
      });

      for (const file of unencryptedFiles) {
        integrityIssues.push(`File ${file.id} (${file.originalName}) is not encrypted`);
      }

      return {
        totalFiles,
        encryptedFiles,
        integrityIssues,
      };
    } catch (error) {
      logger.error('Integrity report generation error:', error);
      throw error;
    }
  }
}

export default FileEncryptionService;