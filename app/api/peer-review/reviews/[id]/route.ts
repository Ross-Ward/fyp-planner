import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PeerReviewService } from '@/lib/peer-review';
import { z } from 'zod';

const submitReviewSchema = z.object({
  score: z.number().min(0).max(100).optional(),
  feedback: z.string().optional(),
  rubricScores: z.any().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only students can submit reviews
    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = submitReviewSchema.parse(body);

    const review = await PeerReviewService.submitReview(params.id, validatedData);
    return NextResponse.json(review);
  } catch (error) {
    console.error('Error submitting review:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to submit review' },
      { status: 500 }
    );
  }
}