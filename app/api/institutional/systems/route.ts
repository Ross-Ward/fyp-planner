// Institutional Systems Management API

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../auth/[...nextauth]/route';
import { prisma } from '../../../../lib/prisma';
import { SISService } from '../../../../lib/institutional/sis-service';

// GET /api/institutional/systems - List institutional systems
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can view institutional systems
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    });

    if (user?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');

    const where: any = {};
    if (type) where.type = type;

    const systems = await prisma.institutionalSystem.findMany({
      where,
      select: {
        id: true,
        name: true,
        type: true,
        baseUrl: true,
        isActive: true,
        syncEnabled: true,
        syncInterval: true,
        lastSyncAt: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: {
            syncLogs: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ systems });
  } catch (error) {
    console.error('Failed to fetch institutional systems:', error);
    return NextResponse.json(
      { error: 'Failed to fetch systems' },
      { status: 500 }
    );
  }
}

// POST /api/institutional/systems - Create institutional system
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can create institutional systems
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
      syncEnabled,
      syncInterval
    } = body;

    // Validate required fields
    if (!name || !type || !baseUrl) {
      return NextResponse.json(
        { error: 'Name, type, and baseUrl are required' },
        { status: 400 }
      );
    }

    // Validate system type
    const validTypes = ['sis', 'registrar', 'directory', 'library'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid system type' },
        { status: 400 }
      );
    }

    // Create system
    const system = await prisma.institutionalSystem.create({
      data: {
        name,
        type,
        baseUrl,
        apiKey: credentials?.apiKey, // TODO: Encrypt
        apiSecret: credentials?.apiSecret, // TODO: Encrypt
        username: credentials?.username,
        password: credentials?.password, // TODO: Encrypt
        settings: settings || {},
        isActive: true,
        syncEnabled: syncEnabled || false,
        syncInterval: syncInterval || 3600 // 1 hour default
      }
    });

    // Test the connection if it's a SIS system
    if (type === 'sis') {
      try {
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

        const isHealthy = await sisService.testConnection();
        if (!isHealthy) {
          console.warn(`SIS system ${system.id} created but connection test failed`);
        }
      } catch (error) {
        console.warn(`SIS system ${system.id} created but connection test failed:`, error);
      }
    }

    return NextResponse.json({ system }, { status: 201 });
  } catch (error) {
    console.error('Failed to create institutional system:', error);
    return NextResponse.json(
      { error: 'Failed to create system' },
      { status: 500 }
    );
  }
}