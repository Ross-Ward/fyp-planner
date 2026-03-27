import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { CollaborativeLearningService } from '@/lib/collaborative-learning';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const membership = await CollaborativeLearningService.joinStudyGroup(
      params.id,
      session.user.id
    );

    return NextResponse.json(membership);
  } catch (error) {
    console.error('Error joining study group:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to join study group' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await CollaborativeLearningService.leaveStudyGroup(
      params.id,
      session.user.id
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error leaving study group:', error);
    return NextResponse.json(
      { error: 'Failed to leave study group' },
      { status: 500 }
    );
  }
}