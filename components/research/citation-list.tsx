'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator 
} from '@/components/ui/dropdown-menu';
import { 
  Search, 
  Filter, 
  MoreVertical, 
  Edit, 
  Trash2, 
  Copy, 
  ExternalLink,
  BookOpen,
  FileText,
  Globe,
  GraduationCap,
  Presentation,
  FileBarChart,
  MessageSquare
} from 'lucide-react';
import { toast } from 'sonner';

interface Citation {
  id: string;
  title: string;
  authors: Array<{
    firstName: string;
    lastName: string;
    middleName?: string;
  }>;
  publication?: string;
  year?: number;
  doi?: string;
  url?: string;
  citationType: string;
  citationStyle: string;
  notes?: string;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

interface CitationListProps {
  citations: Citation[];
  onEdit: (citation: Citation) => void;
  onDelete: (citationId: string) => void;
  onRefresh: () => void;
  onViewAnnotations?: (citation: Citation) => void;
  isLoading?: boolean;
}

export function CitationList({ citations, onEdit, onDelete, onRefresh, onViewAnnotations, isLoading }: CitationListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStyle, setSelectedStyle] = useState<string>('all');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedCitations, setSelectedCitations] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<string>('dateAdded');

  const citationTypeIcons = {
    journal: FileText,
    book: BookOpen,
    website: Globe,
    conference: Presentation,
    thesis: GraduationCap,
    report: FileBarChart,
    other: FileText,
  };

  const formatAuthors = (authors: Citation['authors']) => {
    if (authors.length === 0) return 'Unknown Author';
    if (authors.length === 1) {
      const author = authors[0];
      return `${author.lastName}, ${author.firstName}${author.middleName ? ` ${author.middleName}` : ''}`;
    }
    if (authors.length === 2) {
      return `${authors[0].lastName}, ${authors[0].firstName} & ${authors[1].lastName}, ${authors[1].firstName}`;
    }
    return `${authors[0].lastName}, ${authors[0].firstName} et al.`;
  };

  const formatCitationPreview = (citation: Citation) => {
    const authors = formatAuthors(citation.authors);
    const year = citation.year ? `(${citation.year})` : '';
    const publication = citation.publication ? `. ${citation.publication}` : '';
    return `${authors} ${year}. ${citation.title}${publication}`;
  };

  // Get all unique tags from citations
  const allTags = Array.from(
    new Set(citations.flatMap(citation => citation.tags || []))
  ).sort();

  // Filter citations
  const filteredCitations = citations.filter(citation => {
    const matchesSearch = searchTerm === '' || 
      citation.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      citation.authors.some(author => 
        `${author.firstName} ${author.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
      ) ||
      citation.publication?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      citation.notes?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedType === 'all' || citation.citationType === selectedType;
    const matchesStyle = selectedStyle === 'all' || citation.citationStyle === selectedStyle;
    const matchesTags = selectedTags.length === 0 || 
      selectedTags.every(tag => citation.tags?.includes(tag));

    return matchesSearch && matchesType && matchesStyle && matchesTags;
  });

  // Sort citations
  const sortedCitations = [...filteredCitations].sort((a, b) => {
    switch (sortBy) {
      case 'author':
        return formatAuthors(a.authors).localeCompare(formatAuthors(b.authors));
      case 'title':
        return a.title.localeCompare(b.title);
      case 'year':
        return (b.year || 0) - (a.year || 0);
      case 'dateAdded':
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const handleSelectCitation = (citationId: string, checked: boolean) => {
    if (checked) {
      setSelectedCitations([...selectedCitations, citationId]);
    } else {
      setSelectedCitations(selectedCitations.filter(id => id !== citationId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCitations(sortedCitations.map(c => c.id));
    } else {
      setSelectedCitations([]);
    }
  };

  const handleCopyCitation = async (citation: Citation) => {
    try {
      const response = await fetch('/api/citations/format', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          citation,
          style: citation.citationStyle,
        }),
      });

      if (response.ok) {
        const { formattedCitation } = await response.json();
        await navigator.clipboard.writeText(formattedCitation);
        toast.success('Citation copied to clipboard');
      } else {
        throw new Error('Failed to format citation');
      }
    } catch (error) {
      console.error('Error copying citation:', error);
      toast.error('Failed to copy citation');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedCitations.length === 0) return;
    
    if (confirm(`Are you sure you want to delete ${selectedCitations.length} citation(s)?`)) {
      try {
        await Promise.all(selectedCitations.map(id => onDelete(id)));
        setSelectedCitations([]);
        toast.success(`${selectedCitations.length} citation(s) deleted`);
      } catch (error) {
        toast.error('Failed to delete citations');
      }
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Citations ({sortedCitations.length})
            </CardTitle>
            
            {selectedCitations.length > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">
                  {selectedCitations.length} selected
                </span>
                <Button variant="destructive" size="sm" onClick={handleBulkDelete}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Selected
                </Button>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search citations by title, author, or publication..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-4">
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Citation Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="journal">Journal Article</SelectItem>
                  <SelectItem value="book">Book</SelectItem>
                  <SelectItem value="website">Website</SelectItem>
                  <SelectItem value="conference">Conference</SelectItem>
                  <SelectItem value="thesis">Thesis</SelectItem>
                  <SelectItem value="report">Report</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedStyle} onValueChange={setSelectedStyle}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Style" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Styles</SelectItem>
                  <SelectItem value="APA">APA</SelectItem>
                  <SelectItem value="MLA">MLA</SelectItem>
                  <SelectItem value="IEEE">IEEE</SelectItem>
                  <SelectItem value="Harvard">Harvard</SelectItem>
                  <SelectItem value="Chicago">Chicago</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="dateAdded">Date Added</SelectItem>
                  <SelectItem value="author">Author</SelectItem>
                  <SelectItem value="title">Title</SelectItem>
                  <SelectItem value="year">Year</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Tag filters */}
            {allTags.length > 0 && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Filter by tags:</label>
                <div className="flex flex-wrap gap-2">
                  {allTags.map(tag => (
                    <Badge
                      key={tag}
                      variant={selectedTags.includes(tag) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleTag(tag)}
                    >
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Citations List */}
      <div className="space-y-4">
        {sortedCitations.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BookOpen className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No citations found</h3>
              <p className="text-muted-foreground text-center">
                {citations.length === 0 
                  ? "Start building your reference library by adding your first citation."
                  : "Try adjusting your search or filter criteria."
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Select All */}
            <div className="flex items-center gap-2 px-4">
              <Checkbox
                checked={selectedCitations.length === sortedCitations.length}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm text-muted-foreground">Select all</span>
            </div>

            {sortedCitations.map((citation) => {
              const IconComponent = citationTypeIcons[citation.citationType as keyof typeof citationTypeIcons] || FileText;
              
              return (
                <Card key={citation.id} className="hover:shadow-md transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Checkbox
                        checked={selectedCitations.includes(citation.id)}
                        onCheckedChange={(checked) => handleSelectCitation(citation.id, checked as boolean)}
                      />
                      
                      <IconComponent className="h-5 w-5 text-muted-foreground mt-1 flex-shrink-0" />
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-lg leading-tight mb-1">
                              {citation.title}
                            </h3>
                            <p className="text-sm text-muted-foreground mb-2">
                              {formatCitationPreview(citation)}
                            </p>
                            
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                              <Badge variant="outline" className="text-xs">
                                {citation.citationType}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                {citation.citationStyle}
                              </Badge>
                              {citation.year && (
                                <Badge variant="outline" className="text-xs">
                                  {citation.year}
                                </Badge>
                              )}
                            </div>

                            {citation.tags && citation.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 mb-2">
                                {citation.tags.map(tag => (
                                  <Badge key={tag} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            )}

                            {citation.notes && (
                              <p className="text-sm text-muted-foreground line-clamp-2">
                                {citation.notes}
                              </p>
                            )}
                          </div>

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => onEdit(citation)}>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              {onViewAnnotations && (
                                <DropdownMenuItem onClick={() => onViewAnnotations(citation)}>
                                  <MessageSquare className="h-4 w-4 mr-2" />
                                  View Annotations
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuItem onClick={() => handleCopyCitation(citation)}>
                                <Copy className="h-4 w-4 mr-2" />
                                Copy Citation
                              </DropdownMenuItem>
                              {citation.url && (
                                <DropdownMenuItem asChild>
                                  <a href={citation.url} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    Open URL
                                  </a>
                                </DropdownMenuItem>
                              )}
                              {citation.doi && (
                                <DropdownMenuItem asChild>
                                  <a href={`https://doi.org/${citation.doi}`} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-4 w-4 mr-2" />
                                    View DOI
                                  </a>
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => onDelete(citation.id)}
                                className="text-destructive"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}