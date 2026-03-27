import { NextRequest, NextResponse } from 'next/server';
import { hash, compare } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { headers } from 'next/headers';
import { auditLogger } from '@/lib/security/audit-logger';

// Overlord credentials (in production, these should be in secure environment variables)
const OVERLORD_CREDENTIALS = {
  username: process.env.OVERLORD_USERNAME || 'overlord',
  passwordHash: process.env.OVERLORD_PASSWORD_HASH || '$2a$12$LQv3c1yqBwEHXE.9oJNnyu3lRw9TC8bVfaQVqQ4dQpd/SBLja/At2', // 'OverlordMaster2024!'
  secretKey: process.env.OVERLORD_SECRET_KEY || 'OVERLORD_SUPREME_KEY_2024_SECURE',
  jwtSecret: process.env.OVERLORD_JWT_SECRET || 'overlord-jwt-secret-key-ultra-secure-2024'
};

// Rate limiting storage (in production, use Redis)
const rateLimitStore = new Map<string, { attempts: number; lockoutUntil?: number }>();

export async function POST(request: NextRequest) {
  try {
    const headersList = headers();
    const clientIP = headersList.get('x-forwarded-for') || 
                    headersList.get('x-real-ip') || 
                    'unknown';
    
    const userAgent = headersList.get('user-agent') || 'unknown';
    
    // Check rate limiting
    const rateLimitKey = `overlord_auth_${clientIP}`;
    const rateLimitData = rateLimitStore.get(rateLimitKey);
    
    if (rateLimitData?.lockoutUntil && Date.now() < rateLimitData.lockoutUntil) {
      await auditLogger.logSecurityEvent({
        event: 'overlord_auth_blocked',
        severity: 'high',
        details: {
          ip: clientIP,
          userAgent,
          reason: 'rate_limited'
        }
      });
      
      return NextResponse.json(
        { error: 'Too many attempts. Try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const { username, password, secretKey } = body;

    // Validate input
    if (!username || !password || !secretKey) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check credentials
    const isValidUsername = username === OVERLORD_CREDENTIALS.username;
    const isValidPassword = await compare(password, OVERLORD_CREDENTIALS.passwordHash);
    const isValidSecretKey = secretKey === OVERLORD_CREDENTIALS.secretKey;

    if (!isValidUsername || !isValidPassword || !isValidSecretKey) {
      // Update rate limiting
      const currentAttempts = (rateLimitData?.attempts || 0) + 1;
      const lockoutUntil = currentAttempts >= 3 ? Date.now() + (5 * 60 * 1000) : undefined; // 5 minutes
      
      rateLimitStore.set(rateLimitKey, {
        attempts: currentAttempts,
        lockoutUntil
      });

      await auditLogger.logSecurityEvent({
        event: 'overlord_auth_failed',
        severity: 'critical',
        details: {
          ip: clientIP,
          userAgent,
          username,
          attempts: currentAttempts,
          locked: !!lockoutUntil
        }
      });

      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    // Clear rate limiting on successful auth
    rateLimitStore.delete(rateLimitKey);

    // Generate JWT token
    const token = jwt.sign(
      {
        type: 'overlord',
        username: OVERLORD_CREDENTIALS.username,
        ip: clientIP,
        timestamp: Date.now()
      },
      OVERLORD_CREDENTIALS.jwtSecret,
      { expiresIn: '4h' } // 4 hour session
    );

    const expires = new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString();

    await auditLogger.logSecurityEvent({
      event: 'overlord_auth_success',
      severity: 'high',
      details: {
        ip: clientIP,
        userAgent,
        username: OVERLORD_CREDENTIALS.username,
        sessionExpires: expires
      }
    });

    return NextResponse.json({
      success: true,
      token,
      expires,
      message: 'Overlord access granted'
    });

  } catch (error) {
    console.error('Overlord auth error:', error);
    
    await auditLogger.logSecurityEvent({
      event: 'overlord_auth_error',
      severity: 'high',
      details: {
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    });

    return NextResponse.json(
      { error: 'Authentication service error' },
      { status: 500 }
    );
  }
}

// Utility function to verify overlord token
export async function verifyOverlordToken(token: string): Promise<boolean> {
  try {
    const decoded = jwt.verify(token, OVERLORD_CREDENTIALS.jwtSecret) as any;
    return decoded.type === 'overlord' && decoded.username === OVERLORD_CREDENTIALS.username;
  } catch {
    return false;
  }
}