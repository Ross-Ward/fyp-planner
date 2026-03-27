// LMS Integrations API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { prisma } from '../../../../lib/prisma';
import { LMSManager } from '../../../../lib/lms/lms-manager';

const lmsManager = new LMSManager();

// GET /api/lms/integrations - List all LMS integrations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can view LMS integrations
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const integrations = await prisma.lMSIntegration.findMany({
      select: {
        id: true,
        name: true,
        type: true,
        baseUrl: true,
        isActive: true,
        lastSyncAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            courses: true,
            users: true,
            assignments: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ integrations });
  } catch (error) {
    console.error('Failed to fetch LMS integrations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch integrations' },
      { status: 500 }
    );
  }
}

// POST /api/lms/integrations - Create new LMS integration
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can create LMS integrations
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
      type,
      baseUrl,
      credentials,
      settings,
      institutionId
    } = body;

    // Validate required fields
    if (!name || !type || !baseUrl) {
      return NextResponse.json(
        { error: 'Name, type, and baseUrl are required' },
        { status: 400 }
      );
    }

    // Validate LMS type
    const validTypes = ['moodle', 'canvas', 'blackboard', 'brightspace', 'schoology', 'google-classroom', 'microsoft-teams'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid LMS type' },
        { status: 400 }
      );
    }

    // Create integration
    const integration = await prisma.lMSIntegration.create({
      data: {
        name,
        type,
        baseUrl,
        institutionId,
        clientId: credentials?.clientId,
        clientSecret: credentials?.clientSecret, // TODO: Encrypt
        apiKey: credentials?.apiKey, // TODO: Encrypt
        apiSecret: credentials?.apiSecret, // TODO: Encrypt
        ltiKey: credentials?.ltiKey,
        ltiSecret: credentials?.ltiSecret, // TODO: Encrypt
        settings: settings || {},
        isActive: true
      }
    });

    // Test the connection
    try {
      const isHealthy = await lmsManager.testConnection(integration.id);
      if (!isHealthy) {
        console.warn(`LMS integration ${integration.id} created but connection test failed`);
      }
    } catch (error) {
      console.warn(`LMS integration ${integration.id} created but connection test failed:`, error);
    }

    return NextResponse.json({ integration }, { status: 201 });
  } catch (error) {
    console.error('Failed to create LMS integration:', error);
    return NextResponse.json(
      { error: 'Failed to create integration' },
      { status: 500 }
    );
  }
}