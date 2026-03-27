import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import AuditLogger from '../../../../../lib/security/audit-logger';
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

    // Check if user can export audit logs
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
      startDate,
      endDate,
      format = 'json',
    } = await request.json();

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'startDate and endDate are required' },
        { status: 400 }
      );
    }

    // Export audit logs
    const exportData = await AuditLogger.exportAuditLogs(
      new Date(startDate),
      new Date(endDate),
      format
    );

    // Log the export action
    await AuditLogger.logEvent({
      userId: session.user.id,
      action: 'audit_export',
      resource: 'audit_logs',
      details: {
        startDate,
        endDate,
        format,
      },
      ipAddress: request.ip || request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      outcome: 'success',
      riskLevel: 'high',
    });

    // Set appropriate content type
    let contentType = 'application/json';
    let filename = `audit_logs_${startDate}_${endDate}.json`;

    if (format === 'csv') {
      contentType = 'text/csv';
      filename = `audit_logs_${startDate}_${endDate}.csv`;
    } else if (format === 'xml') {
      contentType = 'application/xml';
      filename = `audit_logs_${startDate}_${endDate}.xml`;
    }

    return new NextResponse(exportData, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    logger.error('Audit export error:', error);
    return NextResponse.json(
      { error: 'Failed to export audit logs' },
      { status: 500 }
    );
  }
}