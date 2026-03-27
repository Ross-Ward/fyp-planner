import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PeerReviewService } from '@/lib/peer-review';
import { z } from 'zod';

const createAssignmentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  courseId: z.string().optional(),
  dueDate: z.string().transform(str => new Date(str)),
  maxReviews: z.number().min(1).max(10).optional(),
  minReviews: z.number().min(1).max(5).optional(),
  isAnonymous: z.boolean().optional(),
  rubricId: z.string().optional(),
  instructions: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only lecturers can create peer review assignments
    if (session.user.role !== 'LECTURER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createAssignmentSchema.parse(body);

    const assignment = await PeerReviewService.createAssignment({
      ...validatedData,
      lecturerId: session.user.id,
    });

    return NextResponse.json(assignment);
  } catch (error) {
    console.error('Error creating peer review assignment:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create assignment' },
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

    // Only lecturers can view their assignments
    if (session.user.role !== 'LECTURER') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const assignments = await PeerReviewService.getAssignmentsByLecturer(session.user.id);
    return NextResponse.json(assignments);
  } catch (error) {
    console.error('Error fetching peer review assignments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch assignments' },
      { status: 500 }
    );
  }
}