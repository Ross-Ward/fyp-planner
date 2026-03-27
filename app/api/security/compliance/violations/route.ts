import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import ComplianceService from '../../../../../lib/security/compliance';
import RBACService from '../../../../../lib/security/rbac';
import logger from '../../../../../lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user can view compliance violations
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'security',
      action: 'read',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    // Monitor compliance violations
    const violations = await ComplianceService.monitorViolations();

    return NextResponse.json({
      success: true,
      data: violations,
    });
  } catch (error) {
    logger.error('Compliance violations monitoring error:', error);
    return NextResponse.json(
      { error: 'Failed to monitor violations' },
      { status: 500 }
    );
  }
}