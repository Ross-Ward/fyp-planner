import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PresentationShowcaseService } from '@/lib/presentation-showcase';
import { z } from 'zod';

const voteSchema = z.object({
  value: z.number().int().min(-1).max(1),
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { value } = voteSchema.parse(body);

    const vote = await PresentationShowcaseService.voteOnShowcase(
      params.id,
      session.user.id,
      value
    );

    return NextResponse.json(vote);
  } catch (error) {
    console.error('Error voting on showcase:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to vote' },
      { status: 500 }
    );
  }
}