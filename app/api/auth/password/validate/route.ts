import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import PasswordPolicyService from '../../../../../lib/security/password-policy';
import logger from '../../../../../lib/logger';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { password } = await request.json();

    if (!password) {
      return NextResponse.json(
        { error: 'Password is required' },
        { status: 400 }
      );
    }

    // Validate password against policy
    const validation = await PasswordPolicyService.validatePassword(password, {
      email: session.user.email!,
      firstName: session.user.firstName,
      lastName: session.user.lastName,
    });

    return NextResponse.json({
      success: true,
      data: validation,
    });
  } catch (error) {
    logger.error('Password validation error:', error);
    return NextResponse.json(
      { error: 'Failed to validate password' },
      { status: 500 }
    );
  }
}