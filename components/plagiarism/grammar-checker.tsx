'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, BookOpen, AlertTriangle, CheckCircle } from 'lucide-react';
import { PlagiarismService, ServiceTier } from '@/lib/plagiarism/types';

interface GrammarCheckerProps {
  submissionId?: string;
  initialContent?: string;
  onCheckComplete?: (assistanceId: string) => void;
}

export function GrammarChecker({ 
  submissionId, 
  initialContent = '', 
  onCheckComplete 
}: GrammarCheckerProps) {
  const [content, setContent] = useState(initialContent);
  const [service, setService] = useState<PlagiarismService>(PlagiarismService.LANGUAGETOOL);
  const [serviceTier, setServiceTier] = useState<ServiceTier>(ServiceTier.FREE);
  const [language, setLanguage] = useState('en-US');
  const [isChecking, setIsChecking] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCheck = async () => {
    if (!content.trim()) {
      setError('Please enter content to check');
      return;
    }

    setIsChecking(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/plagiarism/grammar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          submissionId,
          service,
          serviceTier,
          language,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check grammar');
      }

      // Get the results
      const assistanceResponse = await fetch(`/api/plagiarism/grammar?assistanceId=${data.assistanceId}`);
      const assistanceData = await assistanceResponse.json();

      if (assistanceResponse.ok) {
        setResult(assistanceData.data);
      }
      
      if (onCheckComplete) {
        onCheckComplete(data.assistanceId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsChecking(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreBadgeVariant = (score: number) => {
    if (score >= 90) return 'default';
    if (score >= 75) return 'secondary';
    return 'destructive';
  };

  const getSeverityColor = (category: string) => {
    switch (category.toLowerCase()) {
      case 'grammar':
        return 'text-red-600';
      case 'style':
        return 'text-blue-600';
      case 'spelling':
        return 'text-orange-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Grammar & Style Checker
          </CardTitle>
          <CardDescription>
            Check your content for grammar, style, and readability issues
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Content to Check</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your content here to check for grammar and style issues..."
              className="min-h-[200px]"
              disabled={isChecking}
            />
            <div className="text-xs text-muted-foreground">
              {content.length} characters • {content.split(/\s+/).filter(w => w.length > 0).length} words
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Service</label>
              <Select
                value={service}
                onValueChange={(value) => setService(value as PlagiarismService)}
                disabled={isChecking}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={PlagiarismService.LANGUAGETOOL}>
                    LanguageTool
                  </SelectItem>
                  <SelectItem value={PlagiarismService.GRAMMARLY}>
                    Grammarly (Premium)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Service Tier</label>
              <Select
                value={serviceTier}
                onValueChange={(value) => setServiceTier(value as ServiceTier)}
                disabled={isChecking}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ServiceTier.FREE}>Free</SelectItem>
                  <SelectItem value={ServiceTier.PREMIUM}>Premium</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Language</label>
              <Select
                value={language}
                onValueChange={setLanguage}
                disabled={isChecking}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="en-US">English (US)</SelectItem>
                  <SelectItem value="en-GB">English (UK)</SelectItem>
                  <SelectItem value="en-CA">English (Canada)</SelectItem>
                  <SelectItem value="en-AU">English (Australia)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleCheck}
            disabled={isChecking || !content.trim()}
            className="w-full"
          >
            {isChecking ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Checking Grammar & Style...
              </>
            ) : (
              'Check Grammar & Style'
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Grammar & Style Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(result.clarityScore || 0)}`}>
                  {Math.round(result.clarityScore || 0)}%
                </div>
                <div className="text-sm text-muted-foreground">Clarity Score</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(result.readabilityScore || 0)}`}>
                  {Math.round(result.readabilityScore || 0)}%
                </div>
                <div className="text-sm text-muted-foreground">Readability</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Clarity Score</h4>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={result.clarityScore || 0} 
                    className="flex-1" 
                  />
                  <Badge variant={getScoreBadgeVariant(result.clarityScore || 0)}>
                    {Math.round(result.clarityScore || 0)}%
                  </Badge>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Readability Score</h4>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={result.readabilityScore || 0} 
                    className="flex-1" 
                  />
                  <Badge variant={getScoreBadgeVariant(result.readabilityScore || 0)}>
                    {Math.round(result.readabilityScore || 0)}%
                  </Badge>
                </div>
              </div>
            </div>

            {result.grammarIssues && result.grammarIssues.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Grammar Issues ({result.grammarIssues.length})</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {result.grammarIssues.map((issue: any, index: number) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-medium text-sm">{issue.shortMessage || issue.message}</div>
                        <Badge variant="outline" className={getSeverityColor(issue.category)}>
                          {issue.category}
                        </Badge>
                      </div>
                      {issue.replacements && issue.replacements.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          Suggestions: {issue.replacements.slice(0, 3).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.styleIssues && result.styleIssues.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Style Issues ({result.styleIssues.length})</h4>
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {result.styleIssues.map((issue: any, index: number) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div className="font-medium text-sm">{issue.message}</div>
                        <Badge variant="outline" className="text-blue-600">
                          Style
                        </Badge>
                      </div>
                      {issue.suggestions && issue.suggestions.length > 0 && (
                        <div className="text-xs text-muted-foreground">
                          Suggestions: {issue.suggestions.slice(0, 3).join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.suggestions && result.suggestions.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Recommendations</h4>
                <ul className="space-y-1">
                  {result.suggestions.map((suggestion: string, index: number) => (
                    <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                      <span className="text-blue-500 mt-1">•</span>
                      {suggestion}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}