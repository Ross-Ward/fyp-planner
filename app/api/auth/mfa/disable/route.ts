import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import MFAService from '../../../../../lib/security/mfa';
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
        { error: 'Password is required to disable MFA' },
        { status: 400 }
      );
    }

    // Disable MFA with password verification
    const success = await MFAService.disableMFA(session.user.id, password);

    if (!success) {
      return NextResponse.json(
        { error: 'Invalid password' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'MFA disabled successfully',
    });
  } catch (error) {
    logger.error('MFA disable error:', error);
    return NextResponse.json(
      { error: 'Failed to disable MFA' },
      { status: 500 }
    );
  }
}