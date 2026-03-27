import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import PasswordPolicyService from '../../../../../lib/security/password-policy';
import RBACService from '../../../../../lib/security/rbac';
import logger from '../../../../../lib/logger';

export async function GET(request: NextRequest) {
  try {
    const policy = await PasswordPolicyService.getPasswordPolicy();

    return NextResponse.json({
      success: true,
      data: policy,
    });
  } catch (error) {
    logger.error('Get password policy error:', error);
    return NextResponse.json(
      { error: 'Failed to get password policy' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user has permission to modify security settings
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'security',
      action: 'write',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const policyUpdates = await request.json();

    // Update password policy
    await PasswordPolicyService.updatePasswordPolicy(policyUpdates);

    return NextResponse.json({
      success: true,
      message: 'Password policy updated successfully',
    });
  } catch (error) {
    logger.error('Update password policy error:', error);
    return NextResponse.json(
      { error: 'Failed to update password policy' },
      { status: 500 }
    );
  }
}