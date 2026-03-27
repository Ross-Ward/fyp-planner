import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { PresentationShowcaseService } from '@/lib/presentation-showcase';
import { z } from 'zod';

const createPresentationSchema = z.object({
  projectId: z.string().optional(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  content: z.any(), // Presentation slides/content
  isPublic: z.boolean().optional(),
  scheduledAt: z.string().transform(str => str ? new Date(str) : undefined).optional(),
  duration: z.number().positive().optional(),
  maxAudience: z.number().positive().optional(),
  thumbnailUrl: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createPresentationSchema.parse(body);

    const presentation = await PresentationShowcaseService.createPresentation({
      ...validatedData,
      presenterId: session.user.id,
    });

    return NextResponse.json(presentation);
  } catch (error) {
    console.error('Error creating presentation:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create presentation' },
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
    const presenterId = searchParams.get('presenterId') || undefined;
    const projectId = searchParams.get('projectId') || undefined;
    const isPublic = searchParams.get('public') === 'true' ? true : undefined;

    const presentations = await PresentationShowcaseService.getPresentations({
      presenterId,
      projectId,
      isPublic,
    });

    return NextResponse.json(presentations);
  } catch (error) {
    console.error('Error fetching presentations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch presentations' },
      { status: 500 }
    );
  }
}