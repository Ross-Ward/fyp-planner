import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import logger from './logger';

// AWS S3 Configuration
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'us-east-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

const bucketName = process.env.AWS_S3_BUCKET || 'fyp-planner-files';

// File type validation
const allowedFileTypes = {
  documents: ['.pdf', '.doc', '.docx', '.txt', '.rtf', '.odt'],
  images: ['.jpg', '.jpeg', '.png', '.gif', '.bmp', '.webp', '.svg'],
  presentations: ['.ppt', '.pptx', '.odp'],
  spreadsheets: ['.xls', '.xlsx', '.ods', '.csv'],
  archives: ['.zip', '.rar', '.7z', '.tar', '.gz'],
  code: ['.js', '.ts', '.py', '.java', '.cpp', '.c', '.html', '.css', '.json', '.xml'],
  videos: ['.mp4', '.avi', '.mov', '.wmv', '.flv', '.webm'],
  audio: ['.mp3', '.wav', '.ogg', '.m4a', '.flac'],
};

const getAllowedExtensions = () => {
  return Object.values(allowedFileTypes).flat();
};

// File size limits (in bytes)
const fileSizeLimits = {
  documents: 50 * 1024 * 1024, // 50MB
  images: 10 * 1024 * 1024, // 10MB
  presentations: 100 * 1024 * 1024, // 100MB
  spreadsheets: 25 * 1024 * 1024, // 25MB
  archives: 200 * 1024 * 1024, // 200MB
  code: 5 * 1024 * 1024, // 5MB
  videos: 500 * 1024 * 1024, // 500MB
  audio: 50 * 1024 * 1024, // 50MB
  default: 25 * 1024 * 1024, // 25MB default
};

// Get file category based on extension
const getFileCategory = (extension: string): string => {
  for (const [category, extensions] of Object.entries(allowedFileTypes)) {
    if (extensions.includes(extension.toLowerCase())) {
      return category;
    }
  }
  return 'default';
};

// Multer configuration for memory storage
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Math.max(...Object.values(fileSizeLimits)), // Use the largest limit
  },
  fileFilter: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const allowedExtensions = getAllowedExtensions();
    
    if (allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${extension} is not allowed`));
    }
  },
});

// Upload file to S3
export const uploadToS3 = async (
  file: Express.Multer.File,
  userId: string,
  projectId?: string
): Promise<{ key: string; url: string; size: number }> => {
  try {
    const extension = path.extname(file.originalname).toLowerCase();
    const category = getFileCategory(extension);
    const sizeLimit = fileSizeLimits[category as keyof typeof fileSizeLimits] || fileSizeLimits.default;
    
    // Check file size
    if (file.size > sizeLimit) {
      throw new Error(`File size exceeds limit of ${sizeLimit / (1024 * 1024)}MB for ${category} files`);
    }
    
    // Generate unique file key
    const fileId = uuidv4();
    const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    const key = projectId 
      ? `projects/${projectId}/${userId}/${fileId}_${sanitizedFilename}`
      : `users/${userId}/${fileId}_${sanitizedFilename}`;
    
    // Upload to S3
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
      Metadata: {
        originalName: file.originalname,
        uploadedBy: userId,
        uploadedAt: new Date().toISOString(),
        category: category,
      },
    });
    
    await s3Client.send(command);
    
    // Generate public URL (you might want to use CloudFront for production)
    const url = `https://${bucketName}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    
    logger.info(`File uploaded successfully: ${key}`);
    
    return {
      key,
      url,
      size: file.size,
    };
  } catch (error) {
    logger.error('Error uploading file to S3:', error);
    throw error;
  }
};

// Delete file from S3
export const deleteFromS3 = async (key: string): Promise<boolean> => {
  try {
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    
    await s3Client.send(command);
    logger.info(`File deleted successfully: ${key}`);
    return true;
  } catch (error) {
    logger.error('Error deleting file from S3:', error);
    return false;
  }
};

// Generate presigned URL for secure file access
export const generatePresignedUrl = async (
  key: string,
  expiresIn: number = 3600
): Promise<string> => {
  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    
    const url = await getSignedUrl(s3Client, command, { expiresIn });
    return url;
  } catch (error) {
    logger.error('Error generating presigned URL:', error);
    throw error;
  }
};

// File validation helper
export const validateFile = (file: Express.Multer.File): { valid: boolean; error?: string } => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedExtensions = getAllowedExtensions();
  
  if (!allowedExtensions.includes(extension)) {
    return {
      valid: false,
      error: `File type ${extension} is not allowed`,
    };
  }
  
  const category = getFileCategory(extension);
  const sizeLimit = fileSizeLimits[category as keyof typeof fileSizeLimits] || fileSizeLimits.default;
  
  if (file.size > sizeLimit) {
    return {
      valid: false,
      error: `File size exceeds limit of ${sizeLimit / (1024 * 1024)}MB for ${category} files`,
    };
  }
  
  return { valid: true };
};

// Get file info from S3
export const getFileInfo = async (key: string) => {
  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    });
    
    const response = await s3Client.send(command);
    return {
      contentType: response.ContentType,
      contentLength: response.ContentLength,
      lastModified: response.LastModified,
      metadata: response.Metadata,
    };
  } catch (error) {
    logger.error('Error getting file info from S3:', error);
    throw error;
  }
};

// Batch upload helper
export const uploadMultipleFiles = async (
  files: Express.Multer.File[],
  userId: string,
  projectId?: string
): Promise<Array<{ key: string; url: string; size: number; originalName: string }>> => {
  const uploadPromises = files.map(async (file) => {
    const result = await uploadToS3(file, userId, projectId);
    return {
      ...result,
      originalName: file.originalname,
    };
  });
  
  return Promise.all(uploadPromises);
};

export { s3Client, bucketName };