import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const importCitationSchema = z.object({
  projectId: z.string(),
  identifier: z.string(), // DOI, ISBN, or URL
  citationStyle: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']).default('APA'),
});

// Mock function to fetch citation data from external sources
async function fetchCitationData(identifier: string) {
  // In a real implementation, this would call external APIs like:
  // - CrossRef for DOI lookup
  // - Google Books API for ISBN lookup
  // - Web scraping for URL metadata
  
  // For now, return mock data based on identifier type
  if (identifier.startsWith('10.')) {
    // DOI format
    return {
      title: 'Sample Journal Article',
      authors: [
        { firstName: 'John', lastName: 'Doe' },
        { firstName: 'Jane', lastName: 'Smith' }
      ],
      publication: 'Journal of Computer Science',
      year: 2023,
      doi: identifier,
      citationType: 'journal',
      volume: '15',
      issue: '3',
      pages: '123-145',
    };
  } else if (identifier.match(/^\d{10}(\d{3})?$/)) {
    // ISBN format
    return {
      title: 'Sample Book Title',
      authors: [
        { firstName: 'Author', lastName: 'Name' }
      ],
      publisher: 'Academic Press',
      year: 2022,
      citationType: 'book',
      location: 'New York',
    };
  } else if (identifier.startsWith('http')) {
    // URL format
    return {
      title: 'Web Page Title',
      authors: [
        { firstName: 'Web', lastName: 'Author' }
      ],
      url: identifier,
      citationType: 'website',
      year: new Date().getFullYear(),
    };
  }
  
  throw new Error('Unable to fetch citation data for this identifier');
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, identifier, citationStyle } = importCitationSchema.parse(body);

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

    // Fetch citation data from external source
    const citationData = await fetchCitationData(identifier);

    // Check for duplicates
    const existingCitation = await prisma.citation.findFirst({
      where: {
        projectId,
        OR: [
          { doi: citationData.doi },
          { 
            AND: [
              { title: citationData.title },
              { authors: { equals: citationData.authors } }
            ]
          }
        ],
      },
    });

    if (existingCitation) {
      return NextResponse.json({ 
        error: 'Citation already exists in this project',
        existingCitation 
      }, { status: 409 });
    }

    // Create the citation
    const citation = await prisma.citation.create({
      data: {
        ...citationData,
        projectId,
        citationStyle,
      },
    });

    return NextResponse.json({ citation }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error importing citation:', error);
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Failed to import citation' 
    }, { status: 400 });
  }
}