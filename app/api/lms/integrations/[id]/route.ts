// LMS Integration Management API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../lib/prisma';
import { LMSManager } from '../../../../../lib/lms/lms-manager';

const lmsManager = new LMSManager();

// GET /api/lms/integrations/[id] - Get specific LMS integration
export async function GET(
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

    const integration = await prisma.lMSIntegration.findUnique({
      where: { id: params.id },
      include: {
        courses: {
          select: {
            id: true,
            lmsId: true,
            name: true,
            code: true,
            isActive: true,
            lastSyncAt: true,
            _count: {
              select: {
                enrollments: true,
                assignments: true
              }
            }
          }
        },
        users: {
          select: {
            id: true,
            lmsId: true,
            email: true,
            firstName: true,
            lastName: true,
            role: true,
            isActive: true,
            lastSyncAt: true
          },
          take: 10,
          orderBy: { lastSyncAt: 'desc' }
        },
        _count: {
          select: {
            courses: true,
            users: true,
            assignments: true,
            gradePassbacks: true
          }
        }
      }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    // Get sync status
    const syncStatus = await lmsManager.getSyncStatus(params.id);

    return NextResponse.json({
      integration: {
        ...integration,
        // Hide sensitive credentials
        clientSecret: integration.clientSecret ? '***' : null,
        apiSecret: integration.apiSecret ? '***' : null,
        ltiSecret: integration.ltiSecret ? '***' : null
      },
      syncStatus
    });
  } catch (error) {
    console.error('Failed to fetch LMS integration:', error);
    return NextResponse.json(
      { error: 'Failed to fetch integration' },
      { status: 500 }
    );
  }
}

// PUT /api/lms/integrations/[id] - Update LMS integration
export async function PUT(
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
    const {
      name,
      baseUrl,
      credentials,
      settings,
      isActive
    } = body;

    const updateData: any = {};
    
    if (name !== undefined) updateData.name = name;
    if (baseUrl !== undefined) updateData.baseUrl = baseUrl;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (settings !== undefined) updateData.settings = settings;

    // Update credentials if provided
    if (credentials) {
      if (credentials.clientId !== undefined) updateData.clientId = credentials.clientId;
      if (credentials.clientSecret !== undefined) updateData.clientSecret = credentials.clientSecret; // TODO: Encrypt
      if (credentials.apiKey !== undefined) updateData.apiKey = credentials.apiKey; // TODO: Encrypt
      if (credentials.apiSecret !== undefined) updateData.apiSecret = credentials.apiSecret; // TODO: Encrypt
      if (credentials.ltiKey !== undefined) updateData.ltiKey = credentials.ltiKey;
      if (credentials.ltiSecret !== undefined) updateData.ltiSecret = credentials.ltiSecret; // TODO: Encrypt
    }

    const integration = await prisma.lMSIntegration.update({
      where: { id: params.id },
      data: updateData
    });

    // Test connection if credentials were updated
    if (credentials && isActive !== false) {
      try {
        const isHealthy = await lmsManager.testConnection(params.id);
        if (!isHealthy) {
          console.warn(`LMS integration ${params.id} updated but connection test failed`);
        }
      } catch (error) {
        console.warn(`LMS integration ${params.id} updated but connection test failed:`, error);
      }
    }

    return NextResponse.json({ integration });
  } catch (error) {
    console.error('Failed to update LMS integration:', error);
    return NextResponse.json(
      { error: 'Failed to update integration' },
      { status: 500 }
    );
  }
}

// DELETE /api/lms/integrations/[id] - Delete LMS integration
export async function DELETE(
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

    // Delete integration (cascade will handle related records)
    await prisma.lMSIntegration.delete({
      where: { id: params.id }
    });

    return NextResponse.json({ message: 'Integration deleted successfully' });
  } catch (error) {
    console.error('Failed to delete LMS integration:', error);
    return NextResponse.json(
      { error: 'Failed to delete integration' },
      { status: 500 }
    );
  }
}