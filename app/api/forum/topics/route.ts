import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CollaborativeLearningService } from '@/lib/collaborative-learning';
import { z } from 'zod';

const createTopicSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  groupId: z.string().optional(),
  tags: z.array(z.string()).optional(),
  isPinned: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createTopicSchema.parse(body);

    const topic = await CollaborativeLearningService.createForumTopic({
      ...validatedData,
      authorId: session.user.id,
    });

    return NextResponse.json(topic);
  } catch (error) {
    console.error('Error creating forum topic:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create topic' },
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
    const groupId = searchParams.get('groupId') || undefined;
    const authorId = searchParams.get('authorId') || undefined;

    const topics = await CollaborativeLearningService.getForumTopics(groupId, authorId);
    return NextResponse.json(topics);
  } catch (error) {
    console.error('Error fetching forum topics:', error);
    return NextResponse.json(
      { error: 'Failed to fetch topics' },
      { status: 500 }
    );
  }
}