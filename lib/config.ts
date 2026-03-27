import logger from './logger';

// Environment configuration with validation
export const config = {
  // Database
  database: {
    url: process.env.DATABASE_URL,
  },
  
  // Authentication
  auth: {
    nextAuthUrl: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    nextAuthSecret: process.env.NEXTAUTH_SECRET,
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
    github: {
      clientId: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
    },
  },
  
  // Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },
  
  // AWS S3
  aws: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    region: process.env.AWS_REGION || 'us-east-1',
    s3Bucket: process.env.AWS_S3_BUCKET || 'fyp-planner-files',
  },
  
  // Email
  email: {
    serverHost: process.env.EMAIL_SERVER_HOST,
    serverPort: parseInt(process.env.EMAIL_SERVER_PORT || '587'),
    serverUser: process.env.EMAIL_SERVER_USER,
    serverPassword: process.env.EMAIL_SERVER_PASSWORD,
    from: process.env.EMAIL_FROM || 'noreply@fyp-planner.com',
  },
  
  // Application
  app: {
    nodeEnv: process.env.NODE_ENV || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
    port: parseInt(process.env.PORT || '3000'),
  },
  
  // Feature flags
  features: {
    enableVideoCall: process.env.ENABLE_VIDEO_CALL !== 'false',
    enableFileUpload: process.env.ENABLE_FILE_UPLOAD !== 'false',
    enableNotifications: process.env.ENABLE_NOTIFICATIONS !== 'false',
    enableAnalytics: process.env.ENABLE_ANALYTICS !== 'false',
    enableLMSIntegration: process.env.ENABLE_LMS_INTEGRATION !== 'false',
    enableSSOIntegration: process.env.ENABLE_SSO_INTEGRATION !== 'false',
  },
  
  // LMS Integration
  lms: {
    encryptionKey: process.env.LMS_ENCRYPTION_KEY || 'default-key-change-in-production',
    defaultSyncInterval: parseInt(process.env.LMS_SYNC_INTERVAL || '3600'), // 1 hour in seconds
    maxRetryAttempts: parseInt(process.env.LMS_MAX_RETRY_ATTEMPTS || '3'),
    requestTimeout: parseInt(process.env.LMS_REQUEST_TIMEOUT || '30000'), // 30 seconds
  },
  
  // Rate limiting
  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
  },
  
  // File upload limits
  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '52428800'), // 50MB
    maxFiles: parseInt(process.env.MAX_FILES_PER_UPLOAD || '10'),
  },
};

// Validation function
export const validateConfig = (): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];
  
  // Required environment variables
  const required = [
    'DATABASE_URL',
    'NEXTAUTH_SECRET',
  ];
  
  for (const key of required) {
    if (!process.env[key]) {
      errors.push(`Missing required environment variable: ${key}`);
    }
  }
  
  // Validate database URL format
  if (config.database.url && !config.database.url.startsWith('postgresql://')) {
    errors.push('DATABASE_URL must be a valid PostgreSQL connection string');
  }
  
  // Validate email configuration if email features are enabled
  if (config.features.enableNotifications) {
    if (!config.email.serverHost || !config.email.serverUser || !config.email.serverPassword) {
      logger.warn('Email configuration incomplete - email notifications will be disabled');
    }
  }
  
  // Validate AWS configuration if file upload is enabled
  if (config.features.enableFileUpload) {
    if (!config.aws.accessKeyId || !config.aws.secretAccessKey) {
      logger.warn('AWS configuration incomplete - file upload will use local storage fallback');
    }
  }
  
  // Validate OAuth configuration
  if (!config.auth.google.clientId || !config.auth.google.clientSecret) {
    logger.warn('Google OAuth configuration incomplete - Google login will be disabled');
  }
  
  if (!config.auth.github.clientId || !config.auth.github.clientSecret) {
    logger.warn('GitHub OAuth configuration incomplete - GitHub login will be disabled');
  }
  
  return {
    valid: errors.length === 0,
    errors,
  };
};

// Initialize configuration validation
export const initializeConfig = () => {
  const validation = validateConfig();
  
  if (!validation.valid) {
    logger.error('Configuration validation failed:', validation.errors);
    if (config.app.nodeEnv === 'production') {
      throw new Error('Invalid configuration for production environment');
    }
  } else {
    logger.info('Configuration validation passed');
  }
  
  // Log configuration summary (without sensitive data)
  logger.info('Application configuration:', {
    nodeEnv: config.app.nodeEnv,
    logLevel: config.app.logLevel,
    port: config.app.port,
    features: config.features,
    database: { configured: !!config.database.url },
    redis: { configured: !!config.redis.url },
    aws: { configured: !!(config.aws.accessKeyId && config.aws.secretAccessKey) },
    email: { configured: !!(config.email.serverHost && config.email.serverUser) },
    oauth: {
      google: !!(config.auth.google.clientId && config.auth.google.clientSecret),
      github: !!(config.auth.github.clientId && config.auth.github.clientSecret),
    },
  });
};

export default config;