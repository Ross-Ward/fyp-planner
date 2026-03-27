// LMS Sync API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../../lib/prisma';
import { LMSManager } from '../../../../../../lib/lms/lms-manager';

const lmsManager = new LMSManager();

// POST /api/lms/integrations/[id]/sync - Trigger sync operations
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { operations, courseId } = body;

    // Validate integration exists and is active
    const integration = await prisma.lMSIntegration.findUnique({
      where: { id: params.id }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    if (!integration.isActive) {
      return NextResponse.json({ error: 'Integration is not active' }, { status: 400 });
    }

    const results: any = {};

    // Sync users
    if (!operations || operations.includes('users')) {
      try {
        results.users = await lmsManager.syncUsers(params.id, courseId);
      } catch (error) {
        results.users = {
          operation: 'syncUsers',
          status: 'failed',
          recordsProcessed: 0,
          recordsSucceeded: 0,
          recordsFailed: 0,
          errors: [error.message]
        };
      }
    }

    // Sync courses
    if (!operations || operations.includes('courses')) {
      try {
        results.courses = await lmsManager.syncCourses(params.id);
      } catch (error) {
        results.courses = {
          operation: 'syncCourses',
          status: 'failed',
          recordsProcessed: 0,
          recordsSucceeded: 0,
          recordsFailed: 0,
          errors: [error.message]
        };
      }
    }

    // Sync enrollments
    if (courseId && (!operations || operations.includes('enrollments'))) {
      try {
        results.enrollments = await lmsManager.syncEnrollments(params.id, courseId);
      } catch (error) {
        results.enrollments = {
          operation: 'syncEnrollments',
          status: 'failed',
          recordsProcessed: 0,
          recordsSucceeded: 0,
          recordsFailed: 0,
          errors: [error.message]
        };
      }
    }

    // Sync assignments
    if (courseId && (!operations || operations.includes('assignments'))) {
      try {
        const client = await lmsManager.getClient(params.id);
        const assignments = await client.getAssignments(courseId);
        
        let succeeded = 0;
        let failed = 0;
        const errors: string[] = [];

        for (const assignment of assignments) {
          try {
            await prisma.lMSAssignment.upsert({
              where: {
                integrationId_lmsId: {
                  integrationId: params.id,
                  lmsId: assignment.id
                }
              },
              create: {
                integrationId: params.id,
                lmsId: assignment.id,
                courseId: assignment.courseId,
                name: assignment.name,
                description: assignment.description,
                dueDate: assignment.dueDate,
                maxGrade: assignment.maxGrade,
                isPublished: assignment.isPublished,
                metadata: assignment.metadata,
                lastSyncAt: new Date()
              },
              update: {
                name: assignment.name,
                description: assignment.description,
                dueDate: assignment.dueDate,
                maxGrade: assignment.maxGrade,
                isPublished: assignment.isPublished,
                metadata: assignment.metadata,
                lastSyncAt: new Date()
              }
            });
            succeeded++;
          } catch (error) {
            failed++;
            errors.push(`Failed to sync assignment ${assignment.id}: ${error.message}`);
          }
        }

        results.assignments = {
          operation: 'syncAssignments',
          status: failed === 0 ? 'completed' : (succeeded > 0 ? 'partial' : 'failed'),
          recordsProcessed: assignments.length,
          recordsSucceeded: succeeded,
          recordsFailed: failed,
          errors: errors.length > 0 ? errors : undefined
        };
      } catch (error) {
        results.assignments = {
          operation: 'syncAssignments',
          status: 'failed',
          recordsProcessed: 0,
          recordsSucceeded: 0,
          recordsFailed: 0,
          errors: [error.message]
        };
      }
    }

    return NextResponse.json({ results });
  } catch (error) {
    console.error('LMS sync failed:', error);
    return NextResponse.json(
      { error: 'Sync operation failed' },
      { status: 500 }
    );
  }
}