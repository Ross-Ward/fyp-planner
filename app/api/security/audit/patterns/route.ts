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

    // Check if user can view security patterns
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

    // Detect suspicious patterns
    const patterns = await AuditLogger.detectSuspiciousPatterns();

    // Log the pattern detection request
    await AuditLogger.logEvent({
      userId: session.user.id,
      action: 'pattern_detection',
      resource: 'security_patterns',
      details: {
        patternsFound: patterns.patterns.length,
      },
      ipAddress: request.ip || request.headers.get('x-forwarded-for') || undefined,
      userAgent: request.headers.get('user-agent') || undefined,
      outcome: 'success',
      riskLevel: 'medium',
    });

    return NextResponse.json({
      success: true,
      data: patterns,
    });
  } catch (error) {
    logger.error('Pattern detection error:', error);
    return NextResponse.json(
      { error: 'Failed to detect patterns' },
      { status: 500 }
    );
  }
}