import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { z } from 'zod';

const formatCitationSchema = z.object({
  citation: z.object({
    title: z.string(),
    authors: z.array(z.object({
      firstName: z.string(),
      lastName: z.string(),
      middleName: z.string().optional(),
    })),
    publication: z.string().optional(),
    year: z.number().optional(),
    doi: z.string().optional(),
    url: z.string().optional(),
    citationType: z.string(),
    volume: z.string().optional(),
    issue: z.string().optional(),
    pages: z.string().optional(),
    publisher: z.string().optional(),
    location: z.string().optional(),
  }),
  style: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']),
});

function formatAuthorName(author: any, style: string, isFirst: boolean = false) {
  const { firstName, lastName, middleName } = author;
  
  switch (style) {
    case 'APA':
      if (isFirst) {
        return `${lastName}, ${firstName.charAt(0)}.${middleName ? ` ${middleName.charAt(0)}.` : ''}`;
      }
      return `${firstName.charAt(0)}.${middleName ? ` ${middleName.charAt(0)}.` : ''} ${lastName}`;
    
    case 'MLA':
      if (isFirst) {
        return `${lastName}, ${firstName}${middleName ? ` ${middleName}` : ''}`;
      }
      return `${firstName}${middleName ? ` ${middleName}` : ''} ${lastName}`;
    
    case 'IEEE':
      return `${firstName.charAt(0)}.${middleName ? ` ${middleName.charAt(0)}.` : ''} ${lastName}`;
    
    case 'Harvard':
      if (isFirst) {
        return `${lastName}, ${firstName.charAt(0)}.${middleName ? `${middleName.charAt(0)}.` : ''}`;
      }
      return `${firstName.charAt(0)}.${middleName ? `${middleName.charAt(0)}.` : ''} ${lastName}`;
    
    case 'Chicago':
      if (isFirst) {
        return `${lastName}, ${firstName}${middleName ? ` ${middleName}` : ''}`;
      }
      return `${firstName}${middleName ? ` ${middleName}` : ''} ${lastName}`;
    
    default:
      return `${firstName} ${lastName}`;
  }
}

function formatAuthors(authors: any[], style: string) {
  if (authors.length === 0) return '';
  
  if (authors.length === 1) {
    return formatAuthorName(authors[0], style, true);
  }
  
  if (authors.length === 2) {
    const first = formatAuthorName(authors[0], style, true);
    const second = formatAuthorName(authors[1], style);
    
    switch (style) {
      case 'APA':
      case 'Harvard':
        return `${first}, & ${second}`;
      case 'MLA':
        return `${first}, and ${second}`;
      case 'IEEE':
        return `${first} and ${second}`;
      case 'Chicago':
        return `${first}, and ${second}`;
      default:
        return `${first} and ${second}`;
    }
  }
  
  // More than 2 authors
  const first = formatAuthorName(authors[0], style, true);
  
  switch (style) {
    case 'APA':
      if (authors.length <= 20) {
        const middle = authors.slice(1, -1).map(a => formatAuthorName(a, style)).join(', ');
        const last = formatAuthorName(authors[authors.length - 1], style);
        return `${first}, ${middle}, & ${last}`;
      }
      return `${first}, et al.`;
    
    case 'MLA':
      return `${first}, et al.`;
    
    case 'IEEE':
      if (authors.length <= 6) {
        return authors.map((a, i) => formatAuthorName(a, style, i === 0)).join(', ');
      }
      return `${first}, et al.`;
    
    case 'Harvard':
      return `${first} et al.`;
    
    case 'Chicago':
      const middle = authors.slice(1, -1).map(a => formatAuthorName(a, style)).join(', ');
      const last = formatAuthorName(authors[authors.length - 1], style);
      return `${first}, ${middle}, and ${last}`;
    
    default:
      return authors.map((a, i) => formatAuthorName(a, style, i === 0)).join(', ');
  }
}

function formatCitation(citation: any, style: string) {
  const { title, authors, publication, year, doi, url, citationType, volume, issue, pages, publisher, location } = citation;
  const authorString = formatAuthors(authors, style);
  
  switch (style) {
    case 'APA':
      return formatAPACitation(citation, authorString);
    case 'MLA':
      return formatMLACitation(citation, authorString);
    case 'IEEE':
      return formatIEEECitation(citation, authorString);
    case 'Harvard':
      return formatHarvardCitation(citation, authorString);
    case 'Chicago':
      return formatChicagoCitation(citation, authorString);
    default:
      return `${authorString}. ${title}. ${publication || ''}. ${year || ''}.`;
  }
}

function formatAPACitation(citation: any, authorString: string) {
  const { title, publication, year, doi, url, citationType, volume, issue, pages, publisher, location } = citation;
  
  let formatted = `${authorString} (${year || 'n.d.'}).`;
  
  switch (citationType) {
    case 'journal':
      formatted += ` ${title}. *${publication}*`;
      if (volume) formatted += `, *${volume}*`;
      if (issue) formatted += `(${issue})`;
      if (pages) formatted += `, ${pages}`;
      if (doi) formatted += `. https://doi.org/${doi}`;
      else if (url) formatted += `. ${url}`;
      break;
    
    case 'book':
      formatted += ` *${title}*`;
      if (publisher) {
        formatted += `. ${publisher}`;
        if (location) formatted = formatted.replace(`. ${publisher}`, `. ${location}: ${publisher}`);
      }
      break;
    
    case 'website':
      formatted += ` ${title}`;
      if (publication) formatted += `. *${publication}*`;
      if (url) formatted += `. ${url}`;
      break;
    
    default:
      formatted += ` ${title}`;
      if (publication) formatted += `. ${publication}`;
      break;
  }
  
  return formatted;
}

function formatMLACitation(citation: any, authorString: string) {
  const { title, publication, year, url, citationType, volume, issue, pages, publisher, location } = citation;
  
  let formatted = `${authorString}.`;
  
  switch (citationType) {
    case 'journal':
      formatted += ` "${title}." *${publication}*`;
      if (volume) formatted += `, vol. ${volume}`;
      if (issue) formatted += `, no. ${issue}`;
      if (year) formatted += `, ${year}`;
      if (pages) formatted += `, pp. ${pages}`;
      if (url) formatted += `. ${url}`;
      break;
    
    case 'book':
      formatted += ` *${title}*`;
      if (publisher) {
        formatted += `. ${publisher}`;
        if (location) formatted = formatted.replace(`. ${publisher}`, `. ${location}: ${publisher}`);
      }
      if (year) formatted += `, ${year}`;
      break;
    
    case 'website':
      formatted += ` "${title}."`;
      if (publication) formatted += ` *${publication}*`;
      if (year) formatted += `, ${year}`;
      if (url) formatted += `. ${url}`;
      break;
    
    default:
      formatted += ` "${title}."`;
      if (publication) formatted += ` ${publication}`;
      if (year) formatted += `, ${year}`;
      break;
  }
  
  return formatted;
}

function formatIEEECitation(citation: any, authorString: string) {
  const { title, publication, year, doi, url, citationType, volume, issue, pages } = citation;
  
  let formatted = `${authorString},`;
  
  switch (citationType) {
    case 'journal':
      formatted += ` "${title}," *${publication}*`;
      if (volume) formatted += `, vol. ${volume}`;
      if (issue) formatted += `, no. ${issue}`;
      if (pages) formatted += `, pp. ${pages}`;
      if (year) formatted += `, ${year}`;
      if (doi) formatted += `, doi: ${doi}`;
      else if (url) formatted += `. [Online]. Available: ${url}`;
      break;
    
    case 'book':
      formatted += ` *${title}*`;
      if (year) formatted += `, ${year}`;
      break;
    
    case 'website':
      formatted += ` "${title},"`;
      if (publication) formatted += ` *${publication}*`;
      if (url) formatted += `. [Online]. Available: ${url}`;
      if (year) formatted += `. [Accessed: ${year}]`;
      break;
    
    default:
      formatted += ` "${title},"`;
      if (publication) formatted += ` ${publication}`;
      if (year) formatted += `, ${year}`;
      break;
  }
  
  return formatted;
}

function formatHarvardCitation(citation: any, authorString: string) {
  const { title, publication, year, url, citationType, volume, issue, pages, publisher, location } = citation;
  
  let formatted = `${authorString} ${year || 'n.d.'},`;
  
  switch (citationType) {
    case 'journal':
      formatted += ` '${title}', *${publication}*`;
      if (volume) formatted += `, vol. ${volume}`;
      if (issue) formatted += `, no. ${issue}`;
      if (pages) formatted += `, pp. ${pages}`;
      if (url) formatted += `, viewed <${url}>`;
      break;
    
    case 'book':
      formatted += ` *${title}*`;
      if (publisher) {
        formatted += `, ${publisher}`;
        if (location) formatted = formatted.replace(`, ${publisher}`, `, ${publisher}, ${location}`);
      }
      break;
    
    case 'website':
      formatted += ` *${title}*`;
      if (publication) formatted += `, ${publication}`;
      if (url) formatted += `, viewed <${url}>`;
      break;
    
    default:
      formatted += ` '${title}'`;
      if (publication) formatted += `, ${publication}`;
      break;
  }
  
  return formatted;
}

function formatChicagoCitation(citation: any, authorString: string) {
  const { title, publication, year, url, citationType, volume, issue, pages, publisher, location } = citation;
  
  let formatted = `${authorString}.`;
  
  switch (citationType) {
    case 'journal':
      formatted += ` "${title}." *${publication}*`;
      if (volume) formatted += ` ${volume}`;
      if (issue) formatted += `, no. ${issue}`;
      if (year) formatted += ` (${year})`;
      if (pages) formatted += `: ${pages}`;
      if (url) formatted += `. ${url}`;
      break;
    
    case 'book':
      formatted += ` *${title}*`;
      if (location && publisher) formatted += `. ${location}: ${publisher}`;
      else if (publisher) formatted += `. ${publisher}`;
      if (year) formatted += `, ${year}`;
      break;
    
    case 'website':
      formatted += ` "${title}."`;
      if (publication) formatted += ` *${publication}*`;
      if (year) formatted += `. ${year}`;
      if (url) formatted += `. ${url}`;
      break;
    
    default:
      formatted += ` "${title}."`;
      if (publication) formatted += ` ${publication}`;
      if (year) formatted += `, ${year}`;
      break;
  }
  
  return formatted;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { citation, style } = formatCitationSchema.parse(body);

    const formattedCitation = formatCitation(citation, style);

    return NextResponse.json({ 
      formattedCitation,
      style,
      citation 
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validation error', details: error.errors }, { status: 400 });
    }
    console.error('Error formatting citation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}