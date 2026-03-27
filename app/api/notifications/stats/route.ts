import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { NotificationService } from '@/lib/notification-service';
import logger from '@/lib/logger';

// GET /api/notifications/stats - Get notification statistics
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const stats = await NotificationService.getNotificationStats(session.user.id);

    return NextResponse.json(stats);

  } catch (error) {
    logger.error('Error fetching notification stats:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}