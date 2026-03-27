import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PeerReviewService } from '@/lib/peer-review';
import { z } from 'zod';

const submitForReviewSchema = z.object({
  assignmentId: z.string().min(1, 'Assignment ID is required'),
  title: z.string().min(1, 'Title is required'),
  content: z.string().optional(),
  files: z.array(z.any()).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only students can submit for peer review
    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = submitForReviewSchema.parse(body);

    const submission = await PeerReviewService.submitForReview({
      ...validatedData,
      studentId: session.user.id,
    });

    return NextResponse.json(submission);
  } catch (error) {
    console.error('Error submitting for peer review:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to submit for review' },
      { status: 500 }
    );
  }
}