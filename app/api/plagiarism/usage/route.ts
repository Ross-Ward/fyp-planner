import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { plagiarismManager } from '@/lib/plagiarism/plagiarism-manager';
import { z } from 'zod';

const usageStatsSchema = z.object({
  timeframe: z.enum(['day', 'week', 'month']).default('month'),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') as 'day' | 'week' | 'month' || 'month';

    const stats = await plagiarismManager.getUsageStats(session.user.id, timeframe);

    // Get current limits based on user's tier
    const { prisma } = await import('@/lib/prisma');
    
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { preferences: true },
    });

    const userTier = (user?.preferences as any)?.serviceTier || 'FREE';
    
    // Define limits based on tier
    const limits = {
      FREE: {
        plagiarismChecks: 10,
        grammarChecks: 50,
        citationVerifications: 25,
        maxContentLength: 10000,
      },
      PREMIUM: {
        plagiarismChecks: 1000,
        grammarChecks: 5000,
        citationVerifications: 2500,
        maxContentLength: 100000,
      },
    };

    const currentLimits = limits[userTier as keyof typeof limits] || limits.FREE;

    return NextResponse.json({
      success: true,
      data: {
        usage: stats,
        limits: currentLimits,
        tier: userTier,
        timeframe,
      },
    });
  } catch (error) {
    console.error('Get usage stats error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve usage statistics' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // This endpoint could be used to update user's service tier preferences
    const body = await request.json();
    const { serviceTier } = body;

    if (!['FREE', 'PREMIUM'].includes(serviceTier)) {
      return NextResponse.json(
        { error: 'Invalid service tier' },
        { status: 400 }
      );
    }

    const { prisma } = await import('@/lib/prisma');
    
    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        preferences: {
          ...(session.user.preferences as any || {}),
          serviceTier,
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Service tier updated successfully',
    });
  } catch (error) {
    console.error('Update service tier error:', error);
    return NextResponse.json(
      { error: 'Failed to update service tier' },
      { status: 500 }
    );
  }
}