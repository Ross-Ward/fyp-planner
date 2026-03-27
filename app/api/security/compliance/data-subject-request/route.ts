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

    const {
      requestType,
      subjectId,
      details,
    } = await request.json();

    if (!requestType || !subjectId) {
      return NextResponse.json(
        { error: 'requestType and subjectId are required' },
        { status: 400 }
      );
    }

    // Validate request type
    const validTypes = ['access', 'rectification', 'erasure', 'portability', 'restriction'];
    if (!validTypes.includes(requestType)) {
      return NextResponse.json(
        { error: 'Invalid request type' },
        { status: 400 }
      );
    }

    // Check if user can make data subject requests
    // Users can make requests for themselves, or admins can make requests for others
    if (subjectId !== session.user.id) {
      const accessResult = await RBACService.checkPermission({
        userId: session.user.id,
        userRole: session.user.role,
        resource: 'users',
        action: 'manage_roles',
      });

      if (!accessResult.granted) {
        return NextResponse.json(
          { error: 'Can only make requests for your own data' },
          { status: 403 }
        );
      }
    }

    // Handle data subject request
    const result = await ComplianceService.handleDataSubjectRequest(
      requestType,
      subjectId,
      session.user.id,
      details
    );

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    logger.error('Data subject request error:', error);
    return NextResponse.json(
      { error: 'Failed to process data subject request' },
      { status: 500 }
    );
  }
}