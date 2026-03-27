import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { RecommendationEngine } from '@/lib/ai/recommendation-engine';
import { z } from 'zod';

const recommendationEngine = new RecommendationEngine();

const actionSchema = z.object({
  action: z.enum(['accept', 'reject'])
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = actionSchema.parse(body);
    const recommendationId = params.id;

    if (action === 'accept') {
      await recommendationEngine.acceptRecommendation(recommendationId, session.user.id);
    } else {
      await recommendationEngine.rejectRecommendation(recommendationId, session.user.id);
    }

    return NextResponse.json({ 
      success: true, 
      message: `Recommendation ${action}ed successfully` 
    });
  } catch (error) {
    console.error('Error updating recommendation:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update recommendation' },
      { status: 500 }
    );
  }
}