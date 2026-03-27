import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateCitationSchema = z.object({
  title: z.string().min(1, 'Title is required').optional(),
  authors: z.array(z.object({
    firstName: z.string(),
    lastName: z.string(),
    middleName: z.string().optional(),
  })).optional(),
  publication: z.string().optional(),
  year: z.number().int().min(1000).max(new Date().getFullYear() + 10).optional(),
  doi: z.string().optional(),
  url: z.string().url().optional(),
  citationType: z.enum(['book', 'journal', 'website', 'conference', 'thesis', 'report', 'other']).optional(),
  citationStyle: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']).optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  volume: z.string().optional(),
  issue: z.string().optional(),
  pages: z.string().optional(),
  publisher: z.string().optional(),
  location: z.string().optional(),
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
      include: {
        project: {
          select: {
            id: true,
            title: true,
          },
        },
      },
    });

    if (!citation) {
      return NextResponse.json({ error: 'Citation not found' }, { status: 404 });
    }

    return NextResponse.json({ citation });
  } catch (error) {
    console.error('Error fetching citation:', error);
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
    const validatedData = updateCitationSchema.parse(body);

    // Verify user has access to the citation
    const existingCitation = await prisma.citation.findFirst({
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

    if (!existingCitation) {
      return NextResponse.json({ error: 'Citation not found or access denied' }, { status: 404 });
    }

    const citation = await prisma.citation.update({
      where: { id: params.id },
      data: validatedData,
    });

    return NextResponse.json({ citation });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error updating citation:', error);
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

    // Verify user has access to the citation
    const existingCitation = await prisma.citation.findFirst({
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

    if (!existingCitation) {
      return NextResponse.json({ error: 'Citation not found or access denied' }, { status: 404 });
    }

    await prisma.citation.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ message: 'Citation deleted successfully' });
  } catch (error) {
    console.error('Error deleting citation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}