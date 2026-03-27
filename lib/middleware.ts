import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';
import redis from './redis';
import logger from './logger';
import { RateLimitError, AuthenticationError, AuthorizationError } from './errors';

// Rate limiting middleware
export const rateLimitMiddleware = async (
  req: NextRequest,
  limit: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): Promise<boolean> => {
  try {
    const ip = req.ip || req.headers.get('x-forwarded-for') || 'unknown';
    const key = `rate_limit:${ip}`;
    const window = Math.floor(Date.now() / windowMs);
    const windowKey = `${key}:${window}`;
    
    const current = await redis.get(windowKey);
    const count = current ? parseInt(current) : 0;
    
    if (count >= limit) {
      return false;
    }
    
    await redis.setex(windowKey, Math.floor(windowMs / 1000), count + 1);
    const allowed = true;
    
    if (!allowed) {
      logger.warn(`Rate limit exceeded for IP: ${ip}`);
      throw new RateLimitError('Too many requests, please try again later');
    }
    
    return true;
  } catch (error) {
    if (error instanceof RateLimitError) {
      throw error;
    }
    // If Redis is down, allow the request
    logger.error('Rate limiting error:', error);
    return true;
  }
};

// Authentication middleware
export const authMiddleware = async (req: NextRequest): Promise<any> => {
  try {
    const token = await getToken({
      req,
      secret: process.env.NEXTAUTH_SECRET,
    });
    
    if (!token) {
      throw new AuthenticationError('Authentication required');
    }
    
    return token;
  } catch (error) {
    logger.error('Authentication error:', error);
    throw new AuthenticationError('Invalid or expired token');
  }
};

// Role-based authorization middleware
export const roleMiddleware = (allowedRoles: string[]) => {
  return async (req: NextRequest, user: any): Promise<boolean> => {
    if (!user || !user.role) {
      throw new AuthorizationError('User role not found');
    }
    
    if (!allowedRoles.includes(user.role)) {
      logger.warn(`Access denied for user ${user.id} with role ${user.role}`);
      throw new AuthorizationError(`Access denied. Required roles: ${allowedRoles.join(', ')}`);
    }
    
    return true;
  };
};

// CORS middleware
export const corsMiddleware = (req: NextRequest): NextResponse => {
  const response = NextResponse.next();
  
  const origin = req.headers.get('origin');
  const allowedOrigins = [
    process.env.NEXTAUTH_URL || 'http://localhost:3000',
    'http://localhost:3000',
    'http://localhost:3001',
  ];
  
  if (origin && allowedOrigins.includes(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
  }
  
  response.headers.set('Access-Control-Allow-Credentials', 'true');
  response.headers.set(
    'Access-Control-Allow-Methods',
    'GET, POST, PUT, DELETE, OPTIONS'
  );
  response.headers.set(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-Requested-With'
  );
  
  return response;
};

// Security headers middleware
export const securityHeadersMiddleware = (response: NextResponse): NextResponse => {
  // Prevent clickjacking
  response.headers.set('X-Frame-Options', 'DENY');
  
  // Prevent MIME type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');
  
  // Enable XSS protection
  response.headers.set('X-XSS-Protection', '1; mode=block');
  
  // Referrer policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  
  // Content Security Policy
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "media-src 'self' https:",
    "connect-src 'self' https: wss: ws:",
    "frame-src 'self' https://accounts.google.com https://github.com",
  ].join('; ');
  
  response.headers.set('Content-Security-Policy', csp);
  
  return response;
};

// Request logging middleware
export const loggingMiddleware = (req: NextRequest): void => {
  const start = Date.now();
  const { method, url, headers } = req;
  const userAgent = headers.get('user-agent') || 'unknown';
  const ip = req.ip || headers.get('x-forwarded-for') || 'unknown';
  
  logger.info('Incoming request:', {
    method,
    url,
    userAgent,
    ip,
    timestamp: new Date().toISOString(),
  });
  
  // Log response time (this would need to be called after response)
  const logResponse = (status: number) => {
    const duration = Date.now() - start;
    logger.info('Request completed:', {
      method,
      url,
      status,
      duration: `${duration}ms`,
      ip,
    });
  };
  
  // Attach to request for later use
  (req as any).logResponse = logResponse;
};

// File upload validation middleware
export const fileUploadMiddleware = (
  maxSize: number = 50 * 1024 * 1024, // 50MB
  allowedTypes: string[] = []
) => {
  return (req: NextRequest): boolean => {
    const contentLength = req.headers.get('content-length');
    
    if (contentLength && parseInt(contentLength) > maxSize) {
      throw new Error(`File size exceeds maximum allowed size of ${maxSize / (1024 * 1024)}MB`);
    }
    
    const contentType = req.headers.get('content-type');
    if (allowedTypes.length > 0 && contentType && !allowedTypes.some(type => contentType.includes(type))) {
      throw new Error(`File type not allowed. Allowed types: ${allowedTypes.join(', ')}`);
    }
    
    return true;
  };
};

// API key validation middleware (for external integrations)
export const apiKeyMiddleware = async (req: NextRequest): Promise<boolean> => {
  const apiKey = req.headers.get('x-api-key');
  
  if (!apiKey) {
    throw new AuthenticationError('API key required');
  }
  
  // In a real application, you would validate against stored API keys
  // For now, we'll use a simple environment variable check
  const validApiKeys = process.env.VALID_API_KEYS?.split(',') || [];
  
  if (!validApiKeys.includes(apiKey)) {
    throw new AuthenticationError('Invalid API key');
  }
  
  return true;
};

// Combine multiple middlewares
export const combineMiddlewares = (...middlewares: Function[]) => {
  return async (req: NextRequest, ...args: any[]) => {
    for (const middleware of middlewares) {
      await middleware(req, ...args);
    }
  };
};

// Middleware wrapper for API routes
export const withMiddleware = (
  handler: Function,
  middlewares: Function[] = []
) => {
  return async (req: NextRequest, context?: any) => {
    try {
      // Apply middlewares
      for (const middleware of middlewares) {
        await middleware(req, context);
      }
      
      // Execute handler
      return await handler(req, context);
    } catch (error) {
      logger.error('Middleware error:', error);
      throw error;
    }
  };
};

// Health check middleware
export const healthCheckMiddleware = (req: NextRequest): NextResponse => {
  if (req.nextUrl.pathname === '/api/health') {
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  }
  
  return NextResponse.next();
};