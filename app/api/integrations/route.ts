// External Integrations API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { prisma } from '../../../lib/prisma';
import { GoogleCalendarClient } from '../../../lib/integrations/calendar/google-calendar';
import { ZoomClient } from '../../../lib/integrations/video/zoom-client';

// GET /api/integrations - List user's integrations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const integrations = await prisma.externalIntegration.findMany({
      where: { userId: session.user.id },
      include: {
        _count: {
          select: {
            syncLogs: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Hide sensitive credentials
    const sanitizedIntegrations = integrations.map(integration => ({
      ...integration,
      credentials: Object.keys(integration.credentials as any).reduce((acc, key) => {
        acc[key] = '***';
        return acc;
      }, {} as any)
    }));

    return NextResponse.json({ integrations: sanitizedIntegrations });
  } catch (error) {
    console.error('Failed to fetch integrations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch integrations' },
      { status: 500 }
    );
  }
}

// POST /api/integrations - Create or update integration
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { provider, type, name, credentials, settings } = body;

    // Validate required fields
    if (!provider || !type || !name) {
      return NextResponse.json(
        { error: 'Provider, type, and name are required' },
        { status: 400 }
      );
    }

    // Create or update integration
    const integration = await prisma.externalIntegration.upsert({
      where: {
        userId_provider_type: {
          userId: session.user.id,
          provider,
          type
        }
      },
      create: {
        userId: session.user.id,
        provider,
        type,
        name,
        credentials: credentials || {},
        settings: settings || {},
        isActive: true
      },
      update: {
        name,
        credentials: credentials || {},
        settings: settings || {},
        isActive: true
      }
    });

    return NextResponse.json({ integration }, { status: 201 });
  } catch (error) {
    console.error('Failed to create integration:', error);
    return NextResponse.json(
      { error: 'Failed to create integration' },
      { status: 500 }
    );
  }
}