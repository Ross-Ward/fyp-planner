import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createCitationSchema = z.object({
  projectId: z.string(),
  title: z.string().min(1, 'Title is required'),
  authors: z.array(z.object({
    firstName: z.string(),
    lastName: z.string(),
    middleName: z.string().optional(),
  })),
  publication: z.string().optional(),
  year: z.number().int().min(1000).max(new Date().getFullYear() + 10).optional(),
  doi: z.string().optional(),
  url: z.string().url().optional(),
  citationType: z.enum(['book', 'journal', 'website', 'conference', 'thesis', 'report', 'other']),
  citationStyle: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']).default('APA'),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
  volume: z.string().optional(),
  issue: z.string().optional(),
  pages: z.string().optional(),
  publisher: z.string().optional(),
  location: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const search = searchParams.get('search');
    const tags = searchParams.get('tags')?.split(',');
    const citationType = searchParams.get('citationType');
    const citationStyle = searchParams.get('citationStyle');

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Verify user has access to the project
    const project = await prisma.project.findFirst({
      where: {
        id: projectId,
        OR: [
          { studentId: session.user.id },
          { lecturerId: session.user.id },
        ],
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found or access denied' }, { status: 404 });
    }

    const where: any = { projectId };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { publication: { contains: search, mode: 'insensitive' } },
        { notes: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (citationType) {
      where.citationType = citationType;
    }

    if (citationStyle) {
      where.citationStyle = citationStyle;
    }

    if (tags && tags.length > 0) {
      where.tags = {
        array_contains: tags,
      };
    }

    const citations = await prisma.citation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ citations });
  } catch (error) {
    console.error('Error fetching citations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createCitationSchema.parse(body);

    // Verify user has access to the project
    const project = await prisma.project.findFirst({
      where: {
        id: validatedData.projectId,
        OR: [
          { studentId: session.user.id },
          { lecturerId: session.user.id },
        ],
      },
    });

    if (!project) {
      return NextResponse.json({ error: 'Project not found or access denied' }, { status: 404 });
    }

    // Check for duplicate citations based on DOI or title + authors
    let duplicateCheck: any = {};
    if (validatedData.doi) {
      duplicateCheck.doi = validatedData.doi;
    } else {
      duplicateCheck = {
        AND: [
          { title: validatedData.title },
          { projectId: validatedData.projectId },
        ],
      };
    }

    const existingCitation = await prisma.citation.findFirst({
      where: duplicateCheck,
    });

    if (existingCitation) {
      return NextResponse.json({ 
        error: 'Duplicate citation detected',
        existingCitation 
      }, { status: 409 });
    }

    const citation = await prisma.citation.create({
      data: validatedData,
    });

    return NextResponse.json({ citation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error creating citation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}