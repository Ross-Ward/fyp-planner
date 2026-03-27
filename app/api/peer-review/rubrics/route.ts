import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PeerReviewService } from '@/lib/peer-review';
import { z } from 'zod';

const createRubricSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  criteria: z.array(z.object({
    name: z.string(),
    description: z.string(),
    weight: z.number().min(0).max(100),
    levels: z.array(z.object({
      name: z.string(),
      description: z.string(),
      points: z.number(),
    })),
  })),
  maxScore: z.number().positive().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only lecturers can create rubrics
    if (session.user.role !== 'LECTURER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createRubricSchema.parse(body);

    const rubric = await PeerReviewService.createRubric(validatedData);
    return NextResponse.json(rubric);
  } catch (error) {
    console.error('Error creating rubric:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create rubric' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rubrics = await PeerReviewService.getRubrics();
    return NextResponse.json(rubrics);
  } catch (error) {
    console.error('Error fetching rubrics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rubrics' },
      { status: 500 }
    );
  }
}