import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CollaborativeLearningService } from '@/lib/collaborative-learning';
import { z } from 'zod';

const createGroupSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  courseId: z.string().optional(),
  maxMembers: z.number().min(2).max(50).optional(),
  isPublic: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createGroupSchema.parse(body);

    const group = await CollaborativeLearningService.createStudyGroup({
      ...validatedData,
      createdById: session.user.id,
    });

    return NextResponse.json(group);
  } catch (error) {
    console.error('Error creating study group:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create study group' },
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

    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get('public') === 'true' ? true : undefined;

    const groups = await CollaborativeLearningService.getStudyGroups(
      session.user.id,
      isPublic
    );

    return NextResponse.json(groups);
  } catch (error) {
    console.error('Error fetching study groups:', error);
    return NextResponse.json(
      { error: 'Failed to fetch study groups' },
      { status: 500 }
    );
  }
}