import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { headers } from 'next/headers';

const OVERLORD_JWT_SECRET = process.env.OVERLORD_JWT_SECRET || 'overlord-jwt-secret-key-ultra-secure-2024';

export async function GET(request: NextRequest) {
  try {
    const headersList = headers();
    const authorization = headersList.get('authorization');
    
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'No valid authorization token' },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);
    
    try {
      const decoded = jwt.verify(token, OVERLORD_JWT_SECRET) as any;
      
      if (decoded.type !== 'overlord') {
        return NextResponse.json(
          { error: 'Invalid token type' },
          { status: 401 }
        );
      }

      return NextResponse.json({
        username: decoded.username,
        ip: decoded.ip,
        loginTime: new Date(decoded.timestamp).toISOString(),
        expires: new Date(decoded.exp * 1000).toISOString()
      });

    } catch (jwtError) {
      return NextResponse.json(
        { error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json(
      { error: 'Session verification failed' },
      { status: 500 }
    );
  }
}