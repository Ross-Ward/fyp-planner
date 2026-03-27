import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PresentationShowcaseService } from '@/lib/presentation-showcase';
import { z } from 'zod';

const startSessionSchema = z.object({
  isRecorded: z.boolean().optional(),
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
    const validatedData = startSessionSchema.parse(body);

    const presentationSession = await PresentationShowcaseService.startPresentationSession({
      presentationId: params.id,
      ...validatedData,
    });

    return NextResponse.json(presentationSession);
  } catch (error) {
    console.error('Error starting presentation session:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to start session' },
      { status: 500 }
    );
  }
}