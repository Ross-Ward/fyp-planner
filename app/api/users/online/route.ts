import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import redis from '@/lib/redis';
import logger from '@/lib/logger';

// GET /api/users/online - Get online users
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all online user keys
    const onlineKeys = await redis.keys('user_online:*');
    const onlineUserIds = onlineKeys.map(key => key.replace('user_online:', ''));

    return NextResponse.json({ onlineUsers: onlineUserIds });

  } catch (error) {
    logger.error('Error fetching online users:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}