import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const bibliographySchema = z.object({
  projectId: z.string(),
  style: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']),
  citationIds: z.array(z.string()).optional(), // If not provided, includes all citations
  sortBy: z.enum(['author', 'title', 'year', 'dateAdded']).default('author'),
  format: z.enum(['text', 'html', 'rtf']).default('text'),
});

function sortCitations(citations: any[], sortBy: string) {
  switch (sortBy) {
    case 'author':
      return citations.sort((a, b) => {
        const aAuthor = a.authors[0]?.lastName || '';
        const bAuthor = b.authors[0]?.lastName || '';
        return aAuthor.localeCompare(bAuthor);
      });
    
    case 'title':
      return citations.sort((a, b) => a.title.localeCompare(b.title));
    
    case 'year':
      return citations.sort((a, b) => (b.year || 0) - (a.year || 0));
    
    case 'dateAdded':
      return citations.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    default:
      return citations;
  }
}

function formatBibliography(citations: any[], style: string, format: string) {
  // Import the formatting function from the format route
  const formatCitation = (citation: any, style: string) => {
    // This is a simplified version - in practice, you'd import the actual formatting functions
    const { title, authors, publication, year } = citation;
    const authorString = authors.map((a: any) => `${a.lastName}, ${a.firstName}`).join(', ');
    return `${authorString} (${year}). ${title}. ${publication}.`;
  };

  const formattedCitations = citations.map(citation => formatCitation(citation, style));
  
  switch (format) {
    case 'html':
      return `
        <div class="bibliography">
          <h2>References</h2>
          <div class="citations">
            ${formattedCitations.map(citation => `<p class="citation">${citation}</p>`).join('\n')}
          </div>
        </div>
      `;
    
    case 'rtf':
      return `{\\rtf1\\ansi\\deff0 {\\fonttbl {\\f0 Times New Roman;}}
        \\f0\\fs24 References\\par
        ${formattedCitations.map(citation => `\\par ${citation}`).join('')}
      }`;
    
    case 'text':
    default:
      return `References\n\n${formattedCitations.join('\n\n')}`;
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { projectId, style, citationIds, sortBy, format } = bibliographySchema.parse(body);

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

    // Fetch citations
    const where: any = { projectId };
    if (citationIds && citationIds.length > 0) {
      where.id = { in: citationIds };
    }

    const citations = await prisma.citation.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    if (citations.length === 0) {
      return NextResponse.json({ error: 'No citations found' }, { status: 404 });
    }

    // Sort citations
    const sortedCitations = sortCitations(citations, sortBy);

    // Format bibliography
    const bibliography = formatBibliography(sortedCitations, style, format);

    return NextResponse.json({
      bibliography,
      style,
      format,
      citationCount: citations.length,
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error generating bibliography:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}