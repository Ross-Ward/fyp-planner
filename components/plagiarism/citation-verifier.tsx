'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, BookCheck, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { PlagiarismService } from '@/lib/plagiarism/types';

interface CitationVerifierProps {
  citationId: string;
  onVerificationComplete?: (result: any) => void;
}

export function CitationVerifier({ 
  citationId, 
  onVerificationComplete 
}: CitationVerifierProps) {
  const [service, setService] = useState<PlagiarismService>(PlagiarismService.LANGUAGETOOL);
  const [isVerifying, setIsVerifying] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [citation, setCitation] = useState<any>(null);
  const [verificationHistory, setVerificationHistory] = useState<any[]>([]);

  useEffect(() => {
    loadCitation();
    loadVerificationHistory();
  }, [citationId]);

  const loadCitation = async () => {
    try {
      const response = await fetch(`/api/citations/${citationId}`);
      if (response.ok) {
        const data = await response.json();
        setCitation(data.data);
      }
    } catch (err) {
      console.error('Failed to load citation:', err);
    }
  };

  const loadVerificationHistory = async () => {
    try {
      const response = await fetch(`/api/plagiarism/citations/verify?citationId=${citationId}`);
      if (response.ok) {
        const data = await response.json();
        setVerificationHistory(data.data || []);
      }
    } catch (err) {
      console.error('Failed to load verification history:', err);
    }
  };

  const handleVerify = async () => {
    setIsVerifying(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/plagiarism/citations/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          citationId,
          service,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to verify citation');
      }

      setResult(data.data);
      await loadVerificationHistory(); // Refresh history
      
      if (onVerificationComplete) {
        onVerificationComplete(data.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsVerifying(false);
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600';
    if (confidence >= 70) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getConfidenceBadgeVariant = (confidence: number) => {
    if (confidence >= 90) return 'default';
    if (confidence >= 70) return 'secondary';
    return 'destructive';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BookCheck className="h-5 w-5" />
            Citation Verification
          </CardTitle>
          <CardDescription>
            Verify the accuracy and formatting of your citation
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {citation && (
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Citation to Verify</h4>
              <div className="text-sm space-y-1">
                <div><strong>Title:</strong> {citation.title}</div>
                {citation.authors && citation.authors.length > 0 && (
                  <div><strong>Authors:</strong> {citation.authors.map((a: any) => `${a.firstName} ${a.lastName}`).join(', ')}</div>
                )}
                {citation.publication && (
                  <div><strong>Publication:</strong> {citation.publication}</div>
                )}
                {citation.year && (
                  <div><strong>Year:</strong> {citation.year}</div>
                )}
                <div><strong>Type:</strong> {citation.citationType}</div>
                <div><strong>Style:</strong> {citation.citationStyle}</div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label className="text-sm font-medium">Verification Service</label>
            <Select
              value={service}
              onValueChange={(value) => setService(value as PlagiarismService)}
              disabled={isVerifying}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={PlagiarismService.LANGUAGETOOL}>
                  LanguageTool (Free)
                </SelectItem>
                <SelectItem value={PlagiarismService.GRAMMARLY}>
                  Grammarly (Premium)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleVerify}
            disabled={isVerifying}
            className="w-full"
          >
            {isVerifying ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying Citation...
              </>
            ) : (
              'Verify Citation'
            )}
          </Button>
        </CardContent>
      </Card>

      {result && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {result.isValid ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              Verification Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="text-center">
                <div className={`text-2xl font-bold ${result.isValid ? 'text-green-600' : 'text-red-600'}`}>
                  {result.isValid ? 'VALID' : 'INVALID'}
                </div>
                <div className="text-sm text-muted-foreground">Citation Status</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${getConfidenceColor(result.confidence)}`}>
                  {Math.round(result.confidence)}%
                </div>
                <div className="text-sm text-muted-foreground">Confidence</div>
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Confidence Score</h4>
              <div className="flex items-center gap-2">
                <Progress 
                  value={result.confidence} 
                  className="flex-1" 
                />
                <Badge variant={getConfidenceBadgeVariant(result.confidence)}>
                  {Math.round(result.confidence)}%
                </Badge>
              </div>
            </div>

            {result.issues && result.issues.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Issues Found</h4>
                <div className="space-y-2">
                  {result.issues.map((issue: string, index: number) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-red-50 border border-red-200 rounded">
                      <XCircle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-red-700">{issue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {result.suggestions && result.suggestions.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Suggestions</h4>
                <div className="space-y-2">
                  {result.suggestions.map((suggestion: string, index: number) => (
                    <div key={index} className="flex items-start gap-2 p-2 bg-blue-50 border border-blue-200 rounded">
                      <CheckCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-blue-700">{suggestion}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {verificationHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Verification History</CardTitle>
            <CardDescription>
              Previous verification results for this citation
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {verificationHistory.map((verification: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {verification.isValid ? (
                      <CheckCircle className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    <div>
                      <div className="font-medium text-sm">
                        {verification.service} Verification
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(verification.verifiedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getConfidenceBadgeVariant(verification.confidence || 0)}>
                      {Math.round(verification.confidence || 0)}%
                    </Badge>
                    <Badge variant={verification.isValid ? 'default' : 'destructive'}>
                      {verification.isValid ? 'Valid' : 'Invalid'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}