'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Shield, AlertTriangle, CheckCircle } from 'lucide-react';
import { PlagiarismService, ServiceTier } from '@/lib/plagiarism/types';

interface PlagiarismCheckerProps {
  submissionId: string;
  initialContent?: string;
  onCheckComplete?: (checkId: string) => void;
}

export function PlagiarismChecker({ 
  submissionId, 
  initialContent = '', 
  onCheckComplete 
}: PlagiarismCheckerProps) {
  const [content, setContent] = useState(initialContent);
  const [service, setService] = useState<PlagiarismService>(PlagiarismService.DIFFCHECKER);
  const [serviceTier, setServiceTier] = useState<ServiceTier>(ServiceTier.FREE);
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
      const response = await fetch('/api/plagiarism/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          submissionId,
          service,
          serviceTier,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to check plagiarism');
      }

      // Poll for results
      const checkId = data.checkId;
      await pollForResults(checkId);
      
      if (onCheckComplete) {
        onCheckComplete(checkId);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsChecking(false);
    }
  };

  const pollForResults = async (checkId: string) => {
    const maxAttempts = 30;
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const response = await fetch(`/api/plagiarism/check?checkId=${checkId}`);
        const data = await response.json();

        if (data.success && data.data.status === 'COMPLETED') {
          setResult(data.data);
          break;
        } else if (data.data.status === 'FAILED') {
          throw new Error('Plagiarism check failed');
        }

        // Wait 2 seconds before next poll
        await new Promise(resolve => setTimeout(resolve, 2000));
        attempts++;
      } catch (err) {
        throw new Error('Failed to retrieve results');
      }
    }

    if (attempts >= maxAttempts) {
      throw new Error('Check timed out. Please try again.');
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

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Plagiarism Detection
          </CardTitle>
          <CardDescription>
            Check your content for originality and potential plagiarism
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Content to Check</label>
            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste your content here to check for plagiarism..."
              className="min-h-[200px]"
              disabled={isChecking}
            />
            <div className="text-xs text-muted-foreground">
              {content.length} characters
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  <SelectItem value={PlagiarismService.DIFFCHECKER}>
                    DiffChecker
                  </SelectItem>
                  <SelectItem value={PlagiarismService.TURNITIN}>
                    Turnitin (Premium)
                  </SelectItem>
                  <SelectItem value={PlagiarismService.COPYSCAPE}>
                    Copyscape (Premium)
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
                Checking for Plagiarism...
              </>
            ) : (
              'Check Plagiarism'
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              Plagiarism Check Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(result.originalityScore || 0)}`}>
                  {Math.round(result.originalityScore || 0)}%
                </div>
                <div className="text-sm text-muted-foreground">Originality</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getScoreColor(100 - (result.similarityScore || 0))}`}>
                  {Math.round(result.similarityScore || 0)}%
                </div>
                <div className="text-sm text-muted-foreground">Similarity</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold">
                  {result.report?.matchedSources || 0}
                </div>
                <div className="text-sm text-muted-foreground">Sources Found</div>
              </div>
            </div>

            {result.report && (
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Overall Score</h4>
                  <div className="flex items-center gap-2">
                    <Progress 
                      value={result.report.overallScore} 
                      className="flex-1" 
                    />
                    <Badge variant={getScoreBadgeVariant(result.report.overallScore)}>
                      {Math.round(result.report.overallScore)}%
                    </Badge>
                  </div>
                </div>

                {result.report.recommendations && result.report.recommendations.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Recommendations</h4>
                    <ul className="space-y-1">
                      {result.report.recommendations.map((rec: string, index: number) => (
                        <li key={index} className="text-sm text-muted-foreground flex items-start gap-2">
                          <span className="text-blue-500 mt-1">•</span>
                          {rec}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.matches && result.matches.length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">Matches Found</h4>
                    <div className="space-y-2">
                      {result.matches.slice(0, 5).map((match: any, index: number) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <div className="flex justify-between items-start mb-2">
                            <div className="font-medium text-sm">{match.sourceTitle}</div>
                            <Badge variant="outline">
                              {match.matchPercentage}% match
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {match.matchedWords} words • {match.sourceAuthor}
                          </div>
                        </div>
                      ))}
                      {result.matches.length > 5 && (
                        <div className="text-sm text-muted-foreground text-center">
                          And {result.matches.length - 5} more matches...
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}