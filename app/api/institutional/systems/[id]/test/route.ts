// Test Institutional System Connection

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../../lib/prisma';
import { SISService } from '../../../../../../lib/institutional/sis-service';

// POST /api/institutional/systems/[id]/test - Test system connection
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

    // Check if system exists
    const system = await prisma.institutionalSystem.findUnique({
      where: { id: params.id }
    });

    if (!system) {
      return NextResponse.json({ error: 'System not found' }, { status: 404 });
    }

    const startTime = Date.now();
    let isHealthy = false;
    let error: string | null = null;
    let details: any = {};

    try {
      switch (system.type) {
        case 'sis':
          const sisService = new SISService({
            id: system.id,
            name: system.name,
            type: 'sis',
            baseUrl: system.baseUrl,
            credentials: {
              apiKey: system.apiKey,
              apiSecret: system.apiSecret,
              username: system.username,
              password: system.password
            }
          });

          isHealthy = await sisService.testConnection();
          
          if (isHealthy) {
            // Try to get sample data
            try {
              const students = await sisService.getStudents();
              details.studentCount = students.length;
            } catch (e) {
              details.studentError = e.message;
            }
          }
          break;

        case 'registrar':
          // Registrar system test would go here
          const registrarResponse = await fetch(`${system.baseUrl}/health`, {
            headers: system.apiKey ? {
              'Authorization': `Bearer ${system.apiKey}`
            } : {}
          });
          isHealthy = registrarResponse.ok;
          break;

        case 'directory':
          // Directory system test would go here
          const directoryResponse = await fetch(`${system.baseUrl}/health`, {
            headers: system.apiKey ? {
              'Authorization': `Bearer ${system.apiKey}`
            } : {}
          });
          isHealthy = directoryResponse.ok;
          break;

        case 'library':
          // Library system test would go here
          const libraryResponse = await fetch(`${system.baseUrl}/health`, {
            headers: system.apiKey ? {
              'Authorization': `Bearer ${system.apiKey}`
            } : {}
          });
          isHealthy = libraryResponse.ok;
          break;

        default:
          throw new Error(`Unsupported system type: ${system.type}`);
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
    console.error('System connection test failed:', error);
    return NextResponse.json(
      { error: 'Connection test failed' },
      { status: 500 }
    );
  }
}