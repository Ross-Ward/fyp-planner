// LMS Grade Passback API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../lib/prisma';
import { LMSManager } from '../../../../../lib/lms/lms-manager';

const lmsManager = new LMSManager();

// POST /api/lms/grades/passback - Send grade back to LMS
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only lecturers and admins can send grades
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (!user || !['LECTURER', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const {
      integrationId,
      assignmentId,
      userId,
      grade,
      maxGrade,
      comment
    } = body;

    // Validate required fields
    if (!integrationId || !assignmentId || !userId || grade === undefined || !maxGrade) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Validate grade range
    if (grade < 0 || grade > maxGrade) {
      return NextResponse.json(
        { error: 'Grade must be between 0 and maxGrade' },
        { status: 400 }
      );
    }

    // Check if integration exists and is active
    const integration = await prisma.lMSIntegration.findUnique({
      where: { id: integrationId }
    });

    if (!integration || !integration.isActive) {
      return NextResponse.json(
        { error: 'Integration not found or inactive' },
        { status: 404 }
      );
    }

    // Check if assignment exists
    const assignment = await prisma.lMSAssignment.findUnique({
      where: { id: assignmentId }
    });

    if (!assignment) {
      return NextResponse.json(
        { error: 'Assignment not found' },
        { status: 404 }
      );
    }

    // Check if user exists
    const targetUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!targetUser) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Send grade passback
    try {
      const success = await lmsManager.sendGradePassback(
        integrationId,
        assignmentId,
        userId,
        grade,
        maxGrade,
        comment
      );

      if (success) {
        return NextResponse.json({
          success: true,
          message: 'Grade sent successfully'
        });
      } else {
        return NextResponse.json(
          { error: 'Grade passback failed' },
          { status: 500 }
        );
      }
    } catch (error) {
      console.error('Grade passback error:', error);
      return NextResponse.json(
        { error: error.message || 'Grade passback failed' },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Grade passback API error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/lms/grades/passback - Get grade passback status
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (!user || !['LECTURER', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const integrationId = searchParams.get('integrationId');
    const assignmentId = searchParams.get('assignmentId');
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');

    const where: any = {};
    
    if (integrationId) where.integrationId = integrationId;
    if (assignmentId) where.assignmentId = assignmentId;
    if (userId) where.userId = userId;
    if (status) where.status = status;

    const gradePassbacks = await prisma.lMSGradePassback.findMany({
      where,
      include: {
        integration: {
          select: {
            id: true,
            name: true,
            type: true
          }
        },
        assignment: {
          select: {
            id: true,
            name: true,
            lmsId: true
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 100
    });

    // Get summary statistics
    const summary = await prisma.lMSGradePassback.groupBy({
      by: ['status'],
      where,
      _count: {
        status: true
      }
    });

    return NextResponse.json({
      gradePassbacks,
      summary: summary.reduce((acc, item) => {
        acc[item.status] = item._count.status;
        return acc;
      }, {} as Record<string, number>)
    });
  } catch (error) {
    console.error('Failed to fetch grade passbacks:', error);
    return NextResponse.json(
      { error: 'Failed to fetch grade passbacks' },
      { status: 500 }
    );
  }
}

// PUT /api/lms/grades/passback - Retry failed grade passbacks
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (!user || !['LECTURER', 'ADMIN'].includes(user.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { gradePassbackIds } = body;

    if (!gradePassbackIds || !Array.isArray(gradePassbackIds)) {
      return NextResponse.json(
        { error: 'gradePassbackIds array is required' },
        { status: 400 }
      );
    }

    const results = [];

    for (const id of gradePassbackIds) {
      try {
        const gradePassback = await prisma.lMSGradePassback.findUnique({
          where: { id }
        });

        if (!gradePassback) {
          results.push({
            id,
            success: false,
            error: 'Grade passback not found'
          });
          continue;
        }

        const success = await lmsManager.sendGradePassback(
          gradePassback.integrationId,
          gradePassback.assignmentId,
          gradePassback.userId,
          gradePassback.grade,
          gradePassback.maxGrade,
          gradePassback.comment || undefined
        );

        results.push({
          id,
          success,
          error: success ? null : 'Retry failed'
        });
      } catch (error) {
        results.push({
          id,
          success: false,
          error: error.message
        });
      }
    }

    const successCount = results.filter(r => r.success).length;
    const failureCount = results.length - successCount;

    return NextResponse.json({
      results,
      summary: {
        total: results.length,
        succeeded: successCount,
        failed: failureCount
      }
    });
  } catch (error) {
    console.error('Grade passback retry failed:', error);
    return NextResponse.json(
      { error: 'Retry operation failed' },
      { status: 500 }
    );
  }
}