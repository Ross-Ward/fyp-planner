// LMS Connection Test API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../../lib/prisma';
import { LMSManager } from '../../../../../../lib/lms/lms-manager';

const lmsManager = new LMSManager();

// POST /api/lms/integrations/[id]/test - Test LMS connection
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

    // Check if integration exists
    const integration = await prisma.lMSIntegration.findUnique({
      where: { id: params.id }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    // Test connection
    const startTime = Date.now();
    let isHealthy = false;
    let error: string | null = null;
    let details: any = {};

    try {
      isHealthy = await lmsManager.testConnection(params.id);
      
      if (isHealthy) {
        // Get additional connection details
        const client = await lmsManager.getClient(params.id);
        
        // Try to get basic info to verify connection
        try {
          const courses = await client.getCourses();
          details.courseCount = courses.length;
        } catch (e) {
          details.courseError = e.message;
        }

        try {
          const users = await client.getUsers();
          details.userCount = users.length;
        } catch (e) {
          details.userError = e.message;
        }
      }
    } catch (e) {
      error = e.message;
      isHealthy = false;
    }

    const responseTime = Date.now() - startTime;

    // Log the test result
    await prisma.systemSyncLog.create({
      data: {
        systemId: params.id,
        operation: 'connectionTest',
        status: isHealthy ? 'completed' : 'failed',
        recordsProcessed: 0,
        recordsSucceeded: isHealthy ? 1 : 0,
        recordsFailed: isHealthy ? 0 : 1,
        startedAt: new Date(startTime),
        completedAt: new Date(),
        errorMessage: error,
        details: {
          responseTime,
          ...details
        }
      }
    });

    return NextResponse.json({
      isHealthy,
      responseTime,
      error,
      details,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('LMS connection test failed:', error);
    return NextResponse.json(
      { error: 'Connection test failed' },
      { status: 500 }
    );
  }
}