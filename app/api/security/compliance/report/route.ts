import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import ComplianceService from '../../../../../lib/security/compliance';
import RBACService from '../../../../../lib/security/rbac';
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

    // Check if user can generate compliance reports
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'security',
      action: 'audit',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const {
      frameworkId,
      startDate,
      endDate,
    } = await request.json();

    if (!frameworkId || !startDate || !endDate) {
      return NextResponse.json(
        { error: 'frameworkId, startDate, and endDate are required' },
        { status: 400 }
      );
    }

    // Generate compliance report
    const report = await ComplianceService.generateComplianceReport(
      frameworkId,
      new Date(startDate),
      new Date(endDate)
    );

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch (error) {
    logger.error('Compliance report generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate compliance report' },
      { status: 500 }
    );
  }
}