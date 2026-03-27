import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WorkflowOptimizer } from '@/lib/ai/workflow-optimizer';
import { z } from 'zod';

const workflowOptimizer = new WorkflowOptimizer();

const optimizeRequestSchema = z.object({
  projectId: z.string(),
  options: z.object({
    includePrioritization: z.boolean().optional(),
    includeDeadlineOptimization: z.boolean().optional(),
    includeNotificationOptimization: z.boolean().optional(),
    includeInterventionAnalysis: z.boolean().optional(),
    includeQualityChecks: z.boolean().optional(),
    includeAutomationSuggestions: z.boolean().optional()
  }).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, options } = optimizeRequestSchema.parse(body);

    const optimization = await workflowOptimizer.optimizeProjectWorkflow(
      projectId,
      session.user.id,
      options
    );

    return NextResponse.json(optimization);
  } catch (error) {
    console.error('Error optimizing workflow:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to optimize workflow' },
      { status: 500 }
    );
  }
}