import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { RecommendationEngine } from '@/lib/ai/recommendation-engine';
import { z } from 'zod';

const recommendationEngine = new RecommendationEngine();

const generateRequestSchema = z.object({
  type: z.enum(['research-direction', 'timeline-optimization', 'learning-path', 'resource-suggestion']),
  projectId: z.string().optional(),
  context: z.record(z.any()).optional()
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const type = searchParams.get('type');
    const limit = parseInt(searchParams.get('limit') || '10');

    const recommendations = await recommendationEngine.getUserRecommendations(
      session.user.id,
      projectId || undefined,
      type || undefined,
      limit
    );

    return NextResponse.json({ recommendations });
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch recommendations' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { type, projectId, context } = generateRequestSchema.parse(body);

    let recommendations;

    switch (type) {
      case 'research-direction':
        if (!projectId) {
          return NextResponse.json(
            { error: 'Project ID is required for research direction recommendations' },
            { status: 400 }
          );
        }
        recommendations = await recommendationEngine.generateResearchDirections(
          projectId,
          session.user.id
        );
        break;

      case 'timeline-optimization':
        if (!projectId) {
          return NextResponse.json(
            { error: 'Project ID is required for timeline optimization' },
            { status: 400 }
          );
        }
        recommendations = await recommendationEngine.optimizeTimeline(
          projectId,
          session.user.id
        );
        break;

      case 'learning-path':
        recommendations = await recommendationEngine.generateLearningPath(
          session.user.id,
          projectId
        );
        break;

      case 'resource-suggestion':
        if (!projectId) {
          return NextResponse.json(
            { error: 'Project ID is required for resource suggestions' },
            { status: 400 }
          );
        }
        recommendations = await recommendationEngine.suggestResources(
          projectId,
          session.user.id,
          context
        );
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid recommendation type' },
          { status: 400 }
        );
    }

    return NextResponse.json(recommendations);
  } catch (error) {
    console.error('Error generating recommendations:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate recommendations' },
      { status: 500 }
    );
  }
}