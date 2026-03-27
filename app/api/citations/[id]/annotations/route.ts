import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createAnnotationSchema = z.object({
  content: z.string().min(1, 'Annotation content is required'),
  isPrivate: z.boolean().default(true),
});

const updateAnnotationSchema = z.object({
  content: z.string().min(1, 'Annotation content is required').optional(),
  isPrivate: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Verify user has access to the citation
    const citation = await prisma.citation.findFirst({
      where: {
        id: params.id,
        project: {
          OR: [
            { studentId: session.user.id },
            { lecturerId: session.user.id },
          ],
        },
      },
    });

    if (!citation) {
      return NextResponse.json({ error: 'Citation not found or access denied' }, { status: 404 });
    }

    // Get annotations - user's private annotations and all public annotations
    const annotations = await prisma.citationAnnotation.findMany({
      where: {
        citationId: params.id,
        OR: [
          { userId: session.user.id }, // User's own annotations (private or public)
          { isPrivate: false }, // Public annotations from others
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ annotations });
  } catch (error) {
    console.error('Error fetching citation annotations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createAnnotationSchema.parse(body);

    // Verify user has access to the citation
    const citation = await prisma.citation.findFirst({
      where: {
        id: params.id,
        project: {
          OR: [
            { studentId: session.user.id },
            { lecturerId: session.user.id },
          ],
        },
      },
    });

    if (!citation) {
      return NextResponse.json({ error: 'Citation not found or access denied' }, { status: 404 });
    }

    // Create annotation
    const annotation = await prisma.citationAnnotation.create({
      data: {
        ...validatedData,
        citationId: params.id,
        userId: session.user.id,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({ annotation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error creating citation annotation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { annotationId, ...validatedData } = updateAnnotationSchema.extend({
      annotationId: z.string(),
    }).parse(body);

    // Verify user owns the annotation
    const existingAnnotation = await prisma.citationAnnotation.findFirst({
      where: {
        id: annotationId,
        citationId: params.id,
        userId: session.user.id,
      },
    });

    if (!existingAnnotation) {
      return NextResponse.json({ error: 'Annotation not found or access denied' }, { status: 404 });
    }

    // Update annotation
    const annotation = await prisma.citationAnnotation.update({
      where: { id: annotationId },
      data: validatedData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    return NextResponse.json({ annotation });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error updating citation annotation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const annotationId = searchParams.get('annotationId');

    if (!annotationId) {
      return NextResponse.json({ error: 'Annotation ID is required' }, { status: 400 });
    }

    // Verify user owns the annotation
    const existingAnnotation = await prisma.citationAnnotation.findFirst({
      where: {
        id: annotationId,
        citationId: params.id,
        userId: session.user.id,
      },
    });

    if (!existingAnnotation) {
      return NextResponse.json({ error: 'Annotation not found or access denied' }, { status: 404 });
    }

    // Delete annotation
    await prisma.citationAnnotation.delete({
      where: { id: annotationId },
    });

    return NextResponse.json({ message: 'Annotation deleted successfully' });
  } catch (error) {
    console.error('Error deleting citation annotation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}