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

    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'MFA token is required' },
        { status: 400 }
      );
    }

    // Verify MFA token
    const result = await MFAService.verifyMFA(session.user.id, token);

    if (!result.isValid) {
      return NextResponse.json(
        { error: 'Invalid MFA token' },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        isBackupCode: result.isBackupCode,
        remainingBackupCodes: result.remainingBackupCodes,
      },
    });
  } catch (error) {
    logger.error('MFA verify error:', error);
    return NextResponse.json(
      { error: 'Failed to verify MFA' },
      { status: 500 }
    );
  }
}