// SIS Sync API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../lib/prisma';
import { SISService } from '../../../../../lib/institutional/sis-service';

// POST /api/institutional/sis/sync - Trigger SIS sync
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can trigger SIS sync
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { operations, systemId } = body;

    // Get SIS system configuration
    const sisSystem = await prisma.institutionalSystem.findFirst({
      where: {
        id: systemId || undefined,
        type: 'sis',
        isActive: true
      }
    });

    if (!sisSystem) {
      return NextResponse.json({ error: 'SIS system not found or inactive' }, { status: 404 });
    }

    // Initialize SIS service
    const sisService = new SISService({
      id: sisSystem.id,
      name: sisSystem.name,
      type: 'sis',
      baseUrl: sisSystem.baseUrl,
      credentials: {
        apiKey: sisSystem.apiKey,
        apiSecret: sisSystem.apiSecret,
        username: sisSystem.username,
        password: sisSystem.password
      },
      settings: sisSystem.settings as Record<string, any> || {}
    });

    const results: any = {};

    // Sync students
    if (!operations || operations.includes('students')) {
      try {
        results.students = await sisService.syncStudents();
      } catch (error) {
        results.students = {
          operation: 'syncStudents',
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
        results.courses = await sisService.syncCourses();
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
    if (!operations || operations.includes('enrollments')) {
      try {
        results.enrollments = await sisService.syncEnrollments();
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

    // Log sync operation
    await prisma.systemSyncLog.create({
      data: {
        systemId: sisSystem.id,
        operation: 'fullSync',
        status: Object.values(results).every((r: any) => r.status === 'completed') ? 'completed' : 'partial',
        recordsProcessed: Object.values(results).reduce((sum: number, r: any) => sum + r.recordsProcessed, 0),
        recordsSucceeded: Object.values(results).reduce((sum: number, r: any) => sum + r.recordsSucceeded, 0),
        recordsFailed: Object.values(results).reduce((sum: number, r: any) => sum + r.recordsFailed, 0),
        startedAt: new Date(),
        completedAt: new Date(),
        details: results
      }
    });

    // Update system last sync time
    await prisma.institutionalSystem.update({
      where: { id: sisSystem.id },
      data: { lastSyncAt: new Date() }
    });

    return NextResponse.json({ results });
  } catch (error) {
    console.error('SIS sync failed:', error);
    return NextResponse.json(
      { error: 'Sync operation failed' },
      { status: 500 }
    );
  }
}

// GET /api/institutional/sis/sync - Get sync status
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

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const systemId = searchParams.get('systemId');

    const where: any = { type: 'sis' };
    if (systemId) where.id = systemId;

    const systems = await prisma.institutionalSystem.findMany({
      where,
      include: {
        syncLogs: {
          orderBy: { startedAt: 'desc' },
          take: 5
        }
      }
    });

    return NextResponse.json({ systems });
  } catch (error) {
    console.error('Failed to get sync status:', error);
    return NextResponse.json(
      { error: 'Failed to get sync status' },
      { status: 500 }
    );
  }
}