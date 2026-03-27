import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import AuditLogger from '../../../../../lib/security/audit-logger';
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

    // Check if user can view audit logs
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

    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const query = {
      userId: searchParams.get('userId') || undefined,
      action: searchParams.get('action') || undefined,
      resource: searchParams.get('resource') || undefined,
      outcome: searchParams.get('outcome') as any || undefined,
      riskLevel: searchParams.get('riskLevel') as any || undefined,
      startDate: searchParams.get('startDate') ? new Date(searchParams.get('startDate')!) : undefined,
      endDate: searchParams.get('endDate') ? new Date(searchParams.get('endDate')!) : undefined,
      ipAddress: searchParams.get('ipAddress') || undefined,
      limit: parseInt(searchParams.get('limit') || '50'),
      offset: parseInt(searchParams.get('offset') || '0'),
    };

    const result = await AuditLogger.queryLogs(query);

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Audit logs query error:', error);
    return NextResponse.json(
      { error: 'Failed to query audit logs' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const {
      action,
      resource,
      resourceId,
      details,
      outcome,
      riskLevel,
    } = await request.json();

    if (!action || !resource || !outcome) {
      return NextResponse.json(
        { error: 'action, resource, and outcome are required' },
        { status: 400 }
      );
    }

    // Get client info
    const ipAddress = request.ip || 
                     request.headers.get('x-forwarded-for') || 
                     request.headers.get('x-real-ip');
    const userAgent = request.headers.get('user-agent');

    // Log the audit event
    await AuditLogger.logEvent({
      userId: session.user.id,
      action,
      resource,
      resourceId,
      details,
      ipAddress: ipAddress || undefined,
      userAgent: userAgent || undefined,
      outcome,
      riskLevel: riskLevel || 'low',
    });

    return NextResponse.json({
      success: true,
      message: 'Audit event logged successfully',
    });
  } catch (error) {
    logger.error('Audit event logging error:', error);
    return NextResponse.json(
      { error: 'Failed to log audit event' },
      { status: 500 }
    );
  }
}