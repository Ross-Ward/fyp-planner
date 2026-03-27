'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Download, Search, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

const importSchema = z.object({
  identifier: z.string().min(1, 'Identifier is required'),
  citationStyle: z.enum(['APA', 'MLA', 'IEEE', 'Harvard', 'Chicago']).default('APA'),
});

type ImportFormData = z.infer<typeof importSchema>;

interface CitationImportProps {
  projectId: string;
  onImportSuccess: (citation: any) => void;
  onCancel: () => void;
}

export function CitationImport({ projectId, onImportSuccess, onCancel }: CitationImportProps) {
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const form = useForm<ImportFormData>({
    resolver: zodResolver(importSchema),
    defaultValues: {
      identifier: '',
      citationStyle: 'APA',
    },
  });

  const handleImport = async (data: ImportFormData) => {
    setIsImporting(true);
    setImportResult(null);
    setImportError(null);

    try {
      const response = await fetch('/api/citations/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          ...data,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        setImportResult(result.citation);
        toast.success('Citation imported successfully');
      } else {
        setImportError(result.error || 'Failed to import citation');
        toast.error(result.error || 'Failed to import citation');
      }
    } catch (error) {
      console.error('Error importing citation:', error);
      setImportError('Network error occurred');
      toast.error('Network error occurred');
    } finally {
      setIsImporting(false);
    }
  };

  const handleConfirmImport = () => {
    if (importResult) {
      onImportSuccess(importResult);
    }
  };

  const detectIdentifierType = (identifier: string) => {
    if (identifier.startsWith('10.')) {
      return { type: 'DOI', description: 'Digital Object Identifier' };
    } else if (identifier.match(/^\d{10}(\d{3})?$/)) {
      return { type: 'ISBN', description: 'International Standard Book Number' };
    } else if (identifier.startsWith('http')) {
      return { type: 'URL', description: 'Web page or online resource' };
    } else if (identifier.match(/^\d{4}-\d{3}[\dX]$/)) {
      return { type: 'ISSN', description: 'International Standard Serial Number' };
    }
    return { type: 'Unknown', description: 'Unrecognized identifier format' };
  };

  const watchedIdentifier = form.watch('identifier');
  const identifierInfo = watchedIdentifier ? detectIdentifierType(watchedIdentifier) : null;

  const examples = [
    {
      type: 'DOI',
      example: '10.1038/nature12373',
      description: 'Journal articles, conference papers',
    },
    {
      type: 'ISBN',
      example: '9780123456789',
      description: 'Books and monographs',
    },
    {
      type: 'URL',
      example: 'https://example.com/article',
      description: 'Web pages and online resources',
    },
  ];

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Import Citation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="import" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="import">Import</TabsTrigger>
            <TabsTrigger value="examples">Examples</TabsTrigger>
          </TabsList>

          <TabsContent value="import" className="space-y-4">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleImport)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="identifier"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>DOI, ISBN, or URL</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Enter DOI (10.1000/182), ISBN (9780123456789), or URL"
                          {...field} 
                        />
                      </FormControl>
                      {identifierInfo && (
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline">{identifierInfo.type}</Badge>
                          <span className="text-sm text-muted-foreground">
                            {identifierInfo.description}
                          </span>
                        </div>
                      )}
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="citationStyle"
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

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isImporting}>
                    {isImporting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Importing...
                      </>
                    ) : (
                      <>
                        <Search className="h-4 w-4 mr-2" />
                        Import Citation
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </Form>

            {/* Import Result */}
            {importResult && (
              <Card className="border-green-200 bg-green-50">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle className="h-5 w-5 text-green-600" />
                    <CardTitle className="text-green-800">Citation Found</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <h4 className="font-semibold">{importResult.title}</h4>
                    <p className="text-sm text-muted-foreground">
                      {importResult.authors?.map((author: any) => 
                        `${author.firstName} ${author.lastName}`
                      ).join(', ')}
                    </p>
                    {importResult.publication && (
                      <p className="text-sm text-muted-foreground">
                        {importResult.publication} {importResult.year && `(${importResult.year})`}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{importResult.citationType}</Badge>
                    <Badge variant="outline">{importResult.citationStyle}</Badge>
                  </div>

                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setImportResult(null)}>
                      Try Another
                    </Button>
                    <Button onClick={handleConfirmImport}>
                      Add to Library
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Import Error */}
            {importError && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-6">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                    <div>
                      <h4 className="font-semibold text-red-800">Import Failed</h4>
                      <p className="text-sm text-red-700">{importError}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="examples" className="space-y-4">
            <div className="space-y-4">
              <h3 className="font-semibold">Supported Identifier Types</h3>
              
              {examples.map((example) => (
                <Card key={example.type}>
                  <CardContent className="pt-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{example.type}</Badge>
                        <span className="text-sm font-medium">{example.description}</span>
                      </div>
                      <div className="bg-muted p-2 rounded font-mono text-sm">
                        {example.example}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div className="text-sm text-blue-800">
                      <p className="font-semibold mb-1">Note:</p>
                      <p>
                        This is a demo implementation. In a production environment, 
                        this would integrate with real APIs like CrossRef (DOI), 
                        Google Books (ISBN), and web scraping services for URLs.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}