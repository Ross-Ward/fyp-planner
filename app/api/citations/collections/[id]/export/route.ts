import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'bibtex';

    // Check if user has access to the collection
    const collection = await prisma.citationCollection.findFirst({
      where: {
        id: params.id,
        OR: [
          { createdById: session.user.id },
          { isPublic: true },
          {
            collaborators: {
              some: {
                userId: session.user.id,
              },
            },
          },
        ],
      },
      include: {
        citations: {
          include: {
            citation: true,
          },
          orderBy: { addedAt: 'desc' },
        },
      },
    });

    if (!collection) {
      return NextResponse.json({ error: 'Collection not found or access denied' }, { status: 404 });
    }

    const citations = collection.citations.map(c => c.citation);

    let exportContent: string;
    let contentType: string;
    let fileExtension: string;

    switch (format.toLowerCase()) {
      case 'bibtex':
        exportContent = generateBibTeX(citations);
        contentType = 'application/x-bibtex';
        fileExtension = 'bib';
        break;
      case 'ris':
        exportContent = generateRIS(citations);
        contentType = 'application/x-research-info-systems';
        fileExtension = 'ris';
        break;
      case 'json':
        exportContent = JSON.stringify(citations, null, 2);
        contentType = 'application/json';
        fileExtension = 'json';
        break;
      default:
        return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
    }

    const headers = new Headers();
    headers.set('Content-Type', contentType);
    headers.set('Content-Disposition', `attachment; filename="collection-${collection.name.replace(/[^a-zA-Z0-9]/g, '_')}.${fileExtension}"`);

    return new NextResponse(exportContent, { headers });
  } catch (error) {
    console.error('Error exporting collection:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function generateBibTeX(citations: any[]): string {
  return citations.map(citation => {
    const authors = citation.authors
      .map((author: any) => `${author.firstName} ${author.lastName}`)
      .join(' and ');
    
    const key = `${citation.authors[0]?.lastName || 'unknown'}${citation.year || 'nodate'}${citation.title.split(' ')[0] || 'notitle'}`.toLowerCase().replace(/[^a-zA-Z0-9]/g, '');
    
    let entry = `@${getBibTeXType(citation.citationType)}{${key},\n`;
    entry += `  title = {${citation.title}},\n`;
    entry += `  author = {${authors}},\n`;
    
    if (citation.year) {
      entry += `  year = {${citation.year}},\n`;
    }
    
    if (citation.publication) {
      if (citation.citationType === 'journal') {
        entry += `  journal = {${citation.publication}},\n`;
      } else if (citation.citationType === 'book') {
        entry += `  publisher = {${citation.publication}},\n`;
      } else {
        entry += `  booktitle = {${citation.publication}},\n`;
      }
    }
    
    if (citation.volume) {
      entry += `  volume = {${citation.volume}},\n`;
    }
    
    if (citation.issue) {
      entry += `  number = {${citation.issue}},\n`;
    }
    
    if (citation.pages) {
      entry += `  pages = {${citation.pages}},\n`;
    }
    
    if (citation.publisher && citation.citationType !== 'book') {
      entry += `  publisher = {${citation.publisher}},\n`;
    }
    
    if (citation.location) {
      entry += `  address = {${citation.location}},\n`;
    }
    
    if (citation.doi) {
      entry += `  doi = {${citation.doi}},\n`;
    }
    
    if (citation.url) {
      entry += `  url = {${citation.url}},\n`;
    }
    
    if (citation.notes) {
      entry += `  note = {${citation.notes}},\n`;
    }
    
    entry += '}\n';
    return entry;
  }).join('\n');
}

function generateRIS(citations: any[]): string {
  return citations.map(citation => {
    let entry = `TY  - ${getRISType(citation.citationType)}\n`;
    entry += `TI  - ${citation.title}\n`;
    
    citation.authors.forEach((author: any) => {
      entry += `AU  - ${author.lastName}, ${author.firstName}${author.middleName ? ` ${author.middleName}` : ''}\n`;
    });
    
    if (citation.year) {
      entry += `PY  - ${citation.year}\n`;
    }
    
    if (citation.publication) {
      if (citation.citationType === 'journal') {
        entry += `JO  - ${citation.publication}\n`;
      } else if (citation.citationType === 'book') {
        entry += `PB  - ${citation.publication}\n`;
      } else {
        entry += `T2  - ${citation.publication}\n`;
      }
    }
    
    if (citation.volume) {
      entry += `VL  - ${citation.volume}\n`;
    }
    
    if (citation.issue) {
      entry += `IS  - ${citation.issue}\n`;
    }
    
    if (citation.pages) {
      entry += `SP  - ${citation.pages.split('-')[0]}\n`;
      if (citation.pages.includes('-')) {
        entry += `EP  - ${citation.pages.split('-')[1]}\n`;
      }
    }
    
    if (citation.publisher && citation.citationType !== 'book') {
      entry += `PB  - ${citation.publisher}\n`;
    }
    
    if (citation.location) {
      entry += `CY  - ${citation.location}\n`;
    }
    
    if (citation.doi) {
      entry += `DO  - ${citation.doi}\n`;
    }
    
    if (citation.url) {
      entry += `UR  - ${citation.url}\n`;
    }
    
    if (citation.notes) {
      entry += `N1  - ${citation.notes}\n`;
    }
    
    entry += 'ER  -\n';
    return entry;
  }).join('\n');
}

function getBibTeXType(citationType: string): string {
  const typeMap: { [key: string]: string } = {
    journal: 'article',
    book: 'book',
    website: 'misc',
    conference: 'inproceedings',
    thesis: 'phdthesis',
    report: 'techreport',
    other: 'misc',
  };
  return typeMap[citationType] || 'misc';
}

function getRISType(citationType: string): string {
  const typeMap: { [key: string]: string } = {
    journal: 'JOUR',
    book: 'BOOK',
    website: 'ELEC',
    conference: 'CONF',
    thesis: 'THES',
    report: 'RPRT',
    other: 'GEN',
  };
  return typeMap[citationType] || 'GEN';
}