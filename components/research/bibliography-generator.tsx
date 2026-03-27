'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FileText, 
  Download, 
  Copy, 
  Loader2, 
  CheckCircle,
  BookOpen,
  Globe,
  GraduationCap,
  Presentation,
  FileBarChart
} from 'lucide-react';
import { toast } from 'sonner';

const bibliographySchema = z.object({
  style: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']),
  sortBy: z.enum(['author', 'title', 'year', 'dateAdded']).default('author'),
  format: z.enum(['text', 'html', 'rtf']).default('text'),
});

type BibliographyFormData = z.infer<typeof bibliographySchema>;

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
  citationType: string;
  citationStyle: string;
  tags?: string[];
}

interface BibliographyGeneratorProps {
  projectId: string;
  citations: Citation[];
  onClose: () => void;
}

export function BibliographyGenerator({ projectId, citations, onClose }: BibliographyGeneratorProps) {
  const [selectedCitations, setSelectedCitations] = useState<string[]>(citations.map(c => c.id));
  const [generatedBibliography, setGeneratedBibliography] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [bibliographyData, setBibliographyData] = useState<any>(null);

  const form = useForm<BibliographyFormData>({
    resolver: zodResolver(bibliographySchema),
    defaultValues: {
      style: 'APA',
      sortBy: 'author',
      format: 'text',
    },
  });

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
      return `${author.lastName}, ${author.firstName}`;
    }
    if (authors.length === 2) {
      return `${authors[0].lastName}, ${authors[0].firstName} & ${authors[1].lastName}, ${authors[1].firstName}`;
    }
    return `${authors[0].lastName}, ${authors[0].firstName} et al.`;
  };

  const handleCitationToggle = (citationId: string, checked: boolean) => {
    if (checked) {
      setSelectedCitations([...selectedCitations, citationId]);
    } else {
      setSelectedCitations(selectedCitations.filter(id => id !== citationId));
    }
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCitations(citations.map(c => c.id));
    } else {
      setSelectedCitations([]);
    }
  };

  const handleGenerate = async (data: BibliographyFormData) => {
    if (selectedCitations.length === 0) {
      toast.error('Please select at least one citation');
      return;
    }

    setIsGenerating(true);
    try {
      const response = await fetch('/api/citations/bibliography', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          citationIds: selectedCitations,
          ...data,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setGeneratedBibliography(result.bibliography);
        setBibliographyData(result);
        toast.success('Bibliography generated successfully');
      } else {
        const error = await response.json();
        toast.error(error.error || 'Failed to generate bibliography');
      }
    } catch (error) {
      console.error('Error generating bibliography:', error);
      toast.error('Network error occurred');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyBibliography = async () => {
    if (generatedBibliography) {
      try {
        await navigator.clipboard.writeText(generatedBibliography);
        toast.success('Bibliography copied to clipboard');
      } catch (error) {
        toast.error('Failed to copy bibliography');
      }
    }
  };

  const handleDownloadBibliography = () => {
    if (!generatedBibliography || !bibliographyData) return;

    const { format, style } = bibliographyData;
    let mimeType = 'text/plain';
    let extension = 'txt';

    switch (format) {
      case 'html':
        mimeType = 'text/html';
        extension = 'html';
        break;
      case 'rtf':
        mimeType = 'application/rtf';
        extension = 'rtf';
        break;
    }

    const blob = new Blob([generatedBibliography], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bibliography_${style.toLowerCase()}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success('Bibliography downloaded');
  };

  const selectedCitationObjects = citations.filter(c => selectedCitations.includes(c.id));

  return (
    <Card className="w-full max-w-6xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Bibliography Generator
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Left Panel - Citation Selection and Settings */}
          <div className="space-y-6">
            {/* Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Bibliography Settings</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(handleGenerate)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="style"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Citation Style</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select citation style" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="APA">APA</SelectItem>
                              <SelectItem value="MLA">MLA</SelectItem>
                              <SelectItem value="IEEE">IEEE</SelectItem>
                              <SelectItem value="Harvard">Harvard</SelectItem>
                              <SelectItem value="Chicago">Chicago</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="sortBy"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sort By</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select sort order" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="author">Author (A-Z)</SelectItem>
                              <SelectItem value="title">Title (A-Z)</SelectItem>
                              <SelectItem value="year">Year (Newest First)</SelectItem>
                              <SelectItem value="dateAdded">Date Added</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="format"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Output Format</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select output format" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="text">Plain Text</SelectItem>
                              <SelectItem value="html">HTML</SelectItem>
                              <SelectItem value="rtf">Rich Text Format (RTF)</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" disabled={isGenerating || selectedCitations.length === 0}>
                      {isGenerating ? (
                        <>
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <FileText className="h-4 w-4 mr-2" />
                          Generate Bibliography
                        </>
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>

            {/* Citation Selection */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    Select Citations ({selectedCitations.length}/{citations.length})
                  </CardTitle>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={selectedCitations.length === citations.length}
                      onCheckedChange={handleSelectAll}
                    />
                    <span className="text-sm">Select All</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {citations.map((citation) => {
                    const IconComponent = citationTypeIcons[citation.citationType as keyof typeof citationTypeIcons] || FileText;
                    
                    return (
                      <div key={citation.id} className="flex items-start gap-3 p-3 border rounded-lg">
                        <Checkbox
                          checked={selectedCitations.includes(citation.id)}
                          onCheckedChange={(checked) => handleCitationToggle(citation.id, checked as boolean)}
                        />
                        
                        <IconComponent className="h-4 w-4 text-muted-foreground mt-1 flex-shrink-0" />
                        
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm leading-tight mb-1">
                            {citation.title}
                          </h4>
                          <p className="text-xs text-muted-foreground mb-1">
                            {formatAuthors(citation.authors)}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            <Badge variant="outline" className="text-xs">
                              {citation.citationType}
                            </Badge>
                            {citation.year && (
                              <Badge variant="outline" className="text-xs">
                                {citation.year}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Panel - Generated Bibliography */}
          <div className="space-y-6">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">Generated Bibliography</CardTitle>
                  {generatedBibliography && (
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={handleCopyBibliography}>
                        <Copy className="h-4 w-4 mr-2" />
                        Copy
                      </Button>
                      <Button variant="outline" size="sm" onClick={handleDownloadBibliography}>
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {generatedBibliography ? (
                  <Tabs defaultValue="preview" className="w-full">
                    <TabsList>
                      <TabsTrigger value="preview">Preview</TabsTrigger>
                      <TabsTrigger value="raw">Raw Text</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="preview" className="mt-4">
                      <div className="border rounded-lg p-4 bg-muted/50 min-h-96 max-h-96 overflow-y-auto">
                        {bibliographyData?.format === 'html' ? (
                          <div dangerouslySetInnerHTML={{ __html: generatedBibliography }} />
                        ) : (
                          <pre className="whitespace-pre-wrap text-sm font-mono">
                            {generatedBibliography}
                          </pre>
                        )}
                      </div>
                      
                      {bibliographyData && (
                        <div className="mt-4 text-xs text-muted-foreground">
                          <p>Style: {bibliographyData.style} | Format: {bibliographyData.format} | Citations: {bibliographyData.citationCount}</p>
                          <p>Generated: {new Date(bibliographyData.generatedAt).toLocaleString()}</p>
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="raw" className="mt-4">
                      <Textarea
                        value={generatedBibliography}
                        readOnly
                        className="min-h-96 max-h-96 font-mono text-sm"
                        placeholder="Generated bibliography will appear here..."
                      />
                    </TabsContent>
                  </Tabs>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Bibliography Generated</h3>
                    <p className="text-muted-foreground">
                      Select citations and click "Generate Bibliography" to create your reference list.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}