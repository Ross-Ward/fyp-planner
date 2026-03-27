// Library and Research Database Integration Service

import { LibraryConfig, LibraryResource, LibrarySearchResult, IntegrationError } from '../calendar/types';

export class LibraryService {
  private config: LibraryConfig;

  constructor(config: LibraryConfig) {
    this.config = config;
  }

  /**
   * Search for academic resources
   */
  async searchResources(
    query: string,
    filters?: {
      type?: string[];
      year?: { from?: number; to?: number };
      authors?: string[];
      publication?: string;
    },
    limit: number = 20,
    offset: number = 0
  ): Promise<LibrarySearchResult> {
    try {
      switch (this.config.provider) {
        case 'crossref':
          return await this.searchCrossRef(query, filters, limit, offset);
        case 'pubmed':
          return await this.searchPubMed(query, filters, limit, offset);
        case 'ieee':
          return await this.searchIEEE(query, filters, limit, offset);
        case 'acm':
          return await this.searchACM(query, filters, limit, offset);
        default:
          throw new Error(`Unsupported library provider: ${this.config.provider}`);
      }
    } catch (error) {
      throw new IntegrationError(`Failed to search resources: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get resource by DOI
   */
  async getResourceByDOI(doi: string): Promise<LibraryResource | null> {
    try {
      switch (this.config.provider) {
        case 'crossref':
          return await this.getCrossRefByDOI(doi);
        default:
          throw new Error(`DOI lookup not supported for ${this.config.provider}`);
      }
    } catch (error) {
      throw new IntegrationError(`Failed to get resource by DOI: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Get resource metadata
   */
  async getResourceMetadata(resourceId: string): Promise<LibraryResource | null> {
    try {
      switch (this.config.provider) {
        case 'pubmed':
          return await this.getPubMedMetadata(resourceId);
        case 'ieee':
          return await this.getIEEEMetadata(resourceId);
        default:
          throw new Error(`Metadata lookup not supported for ${this.config.provider}`);
      }
    } catch (error) {
      throw new IntegrationError(`Failed to get resource metadata: ${error.message}`) as IntegrationError;
    }
  }

  /**
   * Search CrossRef database
   */
  private async searchCrossRef(
    query: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0
  ): Promise<LibrarySearchResult> {
    const baseUrl = 'https://api.crossref.org/works';
    const params = new URLSearchParams({
      query: query,
      rows: limit.toString(),
      offset: offset.toString()
    });

    if (filters?.year?.from) {
      params.append('filter', `from-pub-date:${filters.year.from}`);
    }
    if (filters?.year?.to) {
      params.append('filter', `until-pub-date:${filters.year.to}`);
    }

    const response = await fetch(`${baseUrl}?${params.toString()}`, {
      headers: {
        'User-Agent': 'FYP-Planner/1.0 (mailto:admin@fyp-planner.com)'
      }
    });

    if (!response.ok) {
      throw new Error(`CrossRef API error: ${response.status}`);
    }

    const data = await response.json();
    const resources = data.message.items.map(this.mapCrossRefResource);

    return {
      resources,
      totalCount: data.message['total-results'],
      nextPageToken: offset + limit < data.message['total-results'] ? (offset + limit).toString() : undefined
    };
  }

  /**
   * Get CrossRef resource by DOI
   */
  private async getCrossRefByDOI(doi: string): Promise<LibraryResource | null> {
    const response = await fetch(`https://api.crossref.org/works/${doi}`, {
      headers: {
        'User-Agent': 'FYP-Planner/1.0 (mailto:admin@fyp-planner.com)'
      }
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`CrossRef API error: ${response.status}`);
    }

    const data = await response.json();
    return this.mapCrossRefResource(data.message);
  }

  /**
   * Search PubMed database
   */
  private async searchPubMed(
    query: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0
  ): Promise<LibrarySearchResult> {
    const baseUrl = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
    
    // First, search for PMIDs
    const searchParams = new URLSearchParams({
      db: 'pubmed',
      term: query,
      retmax: limit.toString(),
      retstart: offset.toString(),
      retmode: 'json'
    });

    const searchResponse = await fetch(`${baseUrl}/esearch.fcgi?${searchParams.toString()}`);
    if (!searchResponse.ok) {
      throw new Error(`PubMed search error: ${searchResponse.status}`);
    }

    const searchData = await searchResponse.json();
    const pmids = searchData.esearchresult.idlist;

    if (pmids.length === 0) {
      return { resources: [], totalCount: 0 };
    }

    // Fetch details for the PMIDs
    const summaryParams = new URLSearchParams({
      db: 'pubmed',
      id: pmids.join(','),
      retmode: 'json'
    });

    const summaryResponse = await fetch(`${baseUrl}/esummary.fcgi?${summaryParams.toString()}`);
    if (!summaryResponse.ok) {
      throw new Error(`PubMed summary error: ${summaryResponse.status}`);
    }

    const summaryData = await summaryResponse.json();
    const resources = Object.values(summaryData.result)
      .filter((item: any) => item.uid)
      .map(this.mapPubMedResource);

    return {
      resources,
      totalCount: parseInt(searchData.esearchresult.count),
      nextPageToken: offset + limit < parseInt(searchData.esearchresult.count) ? (offset + limit).toString() : undefined
    };
  }

  /**
   * Get PubMed resource metadata
   */
  private async getPubMedMetadata(pmid: string): Promise<LibraryResource | null> {
    const baseUrl = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
    const params = new URLSearchParams({
      db: 'pubmed',
      id: pmid,
      retmode: 'json'
    });

    const response = await fetch(`${baseUrl}/esummary.fcgi?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`PubMed API error: ${response.status}`);
    }

    const data = await response.json();
    const resource = data.result[pmid];
    
    return resource ? this.mapPubMedResource(resource) : null;
  }

  /**
   * Search IEEE Xplore database
   */
  private async searchIEEE(
    query: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0
  ): Promise<LibrarySearchResult> {
    if (!this.config.credentials.apiKey) {
      throw new Error('IEEE API key is required');
    }

    const baseUrl = 'https://ieeexploreapi.ieee.org/api/v1/search/articles';
    const params = new URLSearchParams({
      querytext: query,
      max_records: limit.toString(),
      start_record: (offset + 1).toString(), // IEEE uses 1-based indexing
      apikey: this.config.credentials.apiKey
    });

    if (filters?.year?.from) {
      params.append('start_year', filters.year.from.toString());
    }
    if (filters?.year?.to) {
      params.append('end_year', filters.year.to.toString());
    }

    const response = await fetch(`${baseUrl}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`IEEE API error: ${response.status}`);
    }

    const data = await response.json();
    const resources = data.articles.map(this.mapIEEEResource);

    return {
      resources,
      totalCount: data.total_records,
      nextPageToken: offset + limit < data.total_records ? (offset + limit).toString() : undefined
    };
  }

  /**
   * Get IEEE resource metadata
   */
  private async getIEEEMetadata(articleNumber: string): Promise<LibraryResource | null> {
    if (!this.config.credentials.apiKey) {
      throw new Error('IEEE API key is required');
    }

    const baseUrl = 'https://ieeexploreapi.ieee.org/api/v1/search/articles';
    const params = new URLSearchParams({
      article_number: articleNumber,
      apikey: this.config.credentials.apiKey
    });

    const response = await fetch(`${baseUrl}?${params.toString()}`);
    if (!response.ok) {
      throw new Error(`IEEE API error: ${response.status}`);
    }

    const data = await response.json();
    return data.articles.length > 0 ? this.mapIEEEResource(data.articles[0]) : null;
  }

  /**
   * Search ACM Digital Library
   */
  private async searchACM(
    query: string,
    filters?: any,
    limit: number = 20,
    offset: number = 0
  ): Promise<LibrarySearchResult> {
    // ACM Digital Library API implementation would go here
    // This is a placeholder as ACM's API access is more restricted
    throw new Error('ACM Digital Library integration not yet implemented');
  }

  /**
   * Test connection to library service
   */
  async testConnection(): Promise<boolean> {
    try {
      switch (this.config.provider) {
        case 'crossref':
          const response = await fetch('https://api.crossref.org/works?rows=1', {
            headers: {
              'User-Agent': 'FYP-Planner/1.0 (mailto:admin@fyp-planner.com)'
            }
          });
          return response.ok;
        
        case 'pubmed':
          const pubmedResponse = await fetch('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=test&retmax=1');
          return pubmedResponse.ok;
        
        case 'ieee':
          if (!this.config.credentials.apiKey) return false;
          const ieeeResponse = await fetch(`https://ieeexploreapi.ieee.org/api/v1/search/articles?querytext=test&max_records=1&apikey=${this.config.credentials.apiKey}`);
          return ieeeResponse.ok;
        
        default:
          return false;
      }
    } catch (error) {
      return false;
    }
  }

  /**
   * Map CrossRef resource to our format
   */
  private mapCrossRefResource = (crossrefItem: any): LibraryResource => {
    return {
      id: crossrefItem.DOI,
      title: crossrefItem.title?.[0] || 'Untitled',
      authors: crossrefItem.author?.map((author: any) => 
        `${author.given || ''} ${author.family || ''}`.trim()
      ) || [],
      publication: crossrefItem['container-title']?.[0],
      year: crossrefItem.published?.['date-parts']?.[0]?.[0],
      doi: crossrefItem.DOI,
      url: crossrefItem.URL,
      abstract: crossrefItem.abstract,
      type: this.mapCrossRefType(crossrefItem.type),
      metadata: {
        publisher: crossrefItem.publisher,
        volume: crossrefItem.volume,
        issue: crossrefItem.issue,
        pages: crossrefItem.page,
        issn: crossrefItem.ISSN,
        isbn: crossrefItem.ISBN,
        subject: crossrefItem.subject
      }
    };
  };

  /**
   * Map PubMed resource to our format
   */
  private mapPubMedResource = (pubmedItem: any): LibraryResource => {
    return {
      id: pubmedItem.uid,
      title: pubmedItem.title,
      authors: pubmedItem.authors?.map((author: any) => author.name) || [],
      publication: pubmedItem.source,
      year: parseInt(pubmedItem.pubdate?.split(' ')[0]) || undefined,
      url: `https://pubmed.ncbi.nlm.nih.gov/${pubmedItem.uid}/`,
      type: 'article',
      metadata: {
        pmid: pubmedItem.uid,
        volume: pubmedItem.volume,
        issue: pubmedItem.issue,
        pages: pubmedItem.pages,
        pubtype: pubmedItem.pubtype,
        lang: pubmedItem.lang
      }
    };
  };

  /**
   * Map IEEE resource to our format
   */
  private mapIEEEResource = (ieeeItem: any): LibraryResource => {
    return {
      id: ieeeItem.article_number,
      title: ieeeItem.title,
      authors: ieeeItem.authors?.authors?.map((author: any) => author.full_name) || [],
      publication: ieeeItem.publication_title,
      year: ieeeItem.publication_year,
      doi: ieeeItem.doi,
      url: ieeeItem.html_url,
      abstract: ieeeItem.abstract,
      keywords: ieeeItem.index_terms?.ieee_terms || [],
      type: this.mapIEEEType(ieeeItem.content_type),
      metadata: {
        articleNumber: ieeeItem.article_number,
        volume: ieeeItem.volume,
        issue: ieeeItem.issue,
        startPage: ieeeItem.start_page,
        endPage: ieeeItem.end_page,
        publisher: ieeeItem.publisher,
        isbn: ieeeItem.isbn
      }
    };
  };

  /**
   * Map CrossRef type to our format
   */
  private mapCrossRefType(type: string): LibraryResource['type'] {
    switch (type) {
      case 'journal-article': return 'article';
      case 'book': return 'book';
      case 'book-chapter': return 'book';
      case 'proceedings-article': return 'conference';
      case 'dissertation': return 'thesis';
      case 'report': return 'report';
      default: return 'article';
    }
  }

  /**
   * Map IEEE type to our format
   */
  private mapIEEEType(type: string): LibraryResource['type'] {
    switch (type?.toLowerCase()) {
      case 'conferences': return 'conference';
      case 'journals': return 'article';
      case 'books': return 'book';
      case 'standards': return 'report';
      default: return 'article';
    }
  }
}