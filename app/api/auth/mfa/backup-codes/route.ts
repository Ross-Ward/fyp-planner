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

    // Check if MFA is enabled
    const isMFAEnabled = await MFAService.isMFAEnabled(session.user.id);
    if (!isMFAEnabled) {
      return NextResponse.json(
        { error: 'MFA is not enabled' },
        { status: 400 }
      );
    }

    // Regenerate backup codes
    const backupCodes = await MFAService.regenerateBackupCodes(session.user.id);

    return NextResponse.json({
      success: true,
      data: {
        backupCodes,
      },
    });
  } catch (error) {
    logger.error('MFA backup codes regeneration error:', error);
    return NextResponse.json(
      { error: 'Failed to regenerate backup codes' },
      { status: 500 }
    );
  }
}