import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { AIService } from '@/lib/ai/ai-service';
import { z } from 'zod';

const aiService = new AIService();

const upgradeSchema = z.object({
  tier: z.enum(['free', 'paid'])
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get('days') || '30');

    const usageStats = await aiService.getUserUsageStats(session.user.id, days);
    
    return NextResponse.json(usageStats);
  } catch (error) {
    console.error('Error fetching usage stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch usage statistics' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { tier } = upgradeSchema.parse(body);

    await aiService.upgradeUserTier(session.user.id, tier);
    
    return NextResponse.json({ 
      success: true, 
      message: `User tier upgraded to ${tier}` 
    });
  } catch (error) {
    console.error('Error upgrading user tier:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to upgrade user tier' },
      { status: 500 }
    );
  }
}