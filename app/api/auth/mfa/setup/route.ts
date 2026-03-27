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

    // Check if MFA is already enabled
    const isMFAEnabled = await MFAService.isMFAEnabled(session.user.id);
    if (isMFAEnabled) {
      return NextResponse.json(
        { error: 'MFA is already enabled' },
        { status: 400 }
      );
    }

    // Generate MFA setup
    const setupResult = await MFAService.setupMFA(
      session.user.id,
      session.user.email!
    );

    return NextResponse.json({
      success: true,
      data: {
        qrCodeUrl: setupResult.qrCodeUrl,
        backupCodes: setupResult.backupCodes,
        // Don't return the secret to the client
      },
    });
  } catch (error) {
    logger.error('MFA setup error:', error);
    return NextResponse.json(
      { error: 'Failed to setup MFA' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const mfaStatus = await MFAService.getMFAStatus(session.user.id);

    return NextResponse.json({
      success: true,
      data: mfaStatus,
    });
  } catch (error) {
    logger.error('MFA status error:', error);
    return NextResponse.json(
      { error: 'Failed to get MFA status' },
      { status: 500 }
    );
  }
}