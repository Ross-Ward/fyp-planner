import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import logger from '@/lib/logger';

// GET /api/notifications/preferences - Get notification preferences
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { preferences: true }
    });

    const defaultPreferences = {
      notifications: {
        inApp: true,
        email: true,
        push: true,
        sms: false,
        types: {
          TASK_ASSIGNED: { inApp: true, email: true, push: true, sms: false },
          TASK_COMPLETED: { inApp: true, email: false, push: true, sms: false },
          SUBMISSION_RECEIVED: { inApp: true, email: true, push: true, sms: false },
          FEEDBACK_PROVIDED: { inApp: true, email: true, push: true, sms: false },
          MEETING_SCHEDULED: { inApp: true, email: true, push: true, sms: false },
          MEETING_REMINDER: { inApp: true, email: false, push: true, sms: true },
          DEADLINE_APPROACHING: { inApp: true, email: true, push: true, sms: true },
          SYSTEM_ANNOUNCEMENT: { inApp: true, email: true, push: true, sms: false }
        }
      }
    };

    const preferences = user?.preferences || defaultPreferences;

    return NextResponse.json(preferences);

  } catch (error) {
    logger.error('Error fetching notification preferences:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/notifications/preferences - Update notification preferences
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { notifications } = body;

    if (!notifications) {
      return NextResponse.json({ 
        error: 'Notification preferences are required' 
      }, { status: 400 });
    }

    // Get current preferences
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { preferences: true }
    });

    const currentPreferences = user?.preferences as any || {};

    // Update notification preferences
    const updatedPreferences = {
      ...currentPreferences,
      notifications: {
        ...currentPreferences.notifications,
        ...notifications
      }
    };

    // Save to database
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        preferences: updatedPreferences
      }
    });

    logger.info(`Notification preferences updated for user ${session.user.id}`);

    return NextResponse.json({ 
      message: 'Notification preferences updated',
      preferences: updatedPreferences
    });

  } catch (error) {
    logger.error('Error updating notification preferences:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}