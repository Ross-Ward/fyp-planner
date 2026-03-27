'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Shield, AlertTriangle, CheckCircle, TrendingUp, FileText } from 'lucide-react';

interface IntegrityReportProps {
  projectId?: string;
  submissionId?: string;
  onReportGenerated?: (report: any) => void;
}

export function IntegrityReport({ 
  projectId, 
  submissionId, 
  onReportGenerated 
}: IntegrityReportProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [reportHistory, setReportHistory] = useState<any[]>([]);

  useEffect(() => {
    loadReportHistory();
  }, [projectId, submissionId]);

  const loadReportHistory = async () => {
    try {
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      if (submissionId) params.append('submissionId', submissionId);

      const response = await fetch(`/api/plagiarism/integrity-report?${params}`);
      if (response.ok) {
        const data = await response.json();
        setReportHistory(data.data || []);
        if (data.data && data.data.length > 0) {
          setReport(data.data[0]); // Show most recent report
        }
      }
    } catch (err) {
      console.error('Failed to load report history:', err);
    }
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch('/api/plagiarism/integrity-report', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          projectId,
          submissionId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate integrity report');
      }

      setReport(data.data);
      await loadReportHistory(); // Refresh history
      
      if (onReportGenerated) {
        onReportGenerated(data.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsGenerating(false);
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

  const getRiskLevelColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'LOW':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'MEDIUM':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'HIGH':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'CRITICAL':
        return 'text-red-600 bg-red-50 border-red-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel) {
      case 'LOW':
        return <CheckCircle className="h-4 w-4" />;
      case 'MEDIUM':
        return <AlertTriangle className="h-4 w-4" />;
      case 'HIGH':
        return <AlertTriangle className="h-4 w-4" />;
      case 'CRITICAL':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Shield className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Academic Integrity Report
          </CardTitle>
          <CardDescription>
            Generate a comprehensive report on academic integrity and originality
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleGenerateReport}
            disabled={isGenerating}
            className="w-full"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating Report...
              </>
            ) : (
              'Generate Integrity Report'
            )}
          </Button>
        </CardContent>
      </Card>

      {report && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Integrity Report Results
            </CardTitle>
            <CardDescription>
              Generated on {new Date(report.generatedAt).toLocaleDateString()}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Overall Score */}
            <div className="text-center">
              <div className={`text-4xl font-bold ${getScoreColor(report.overallIntegrityScore)}`}>
                {Math.round(report.overallIntegrityScore)}%
              </div>
              <div className="text-sm text-muted-foreground">Overall Integrity Score</div>
            </div>

            {/* Risk Level */}
            <div className="flex justify-center">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border ${getRiskLevelColor(report.riskLevel)}`}>
                {getRiskIcon(report.riskLevel)}
                <span className="font-medium">{report.riskLevel} RISK</span>
              </div>
            </div>

            {/* Score Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <h4 className="font-medium mb-2">Plagiarism Score</h4>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={report.plagiarismScore} 
                    className="flex-1" 
                  />
                  <Badge variant={getScoreBadgeVariant(report.plagiarismScore)}>
                    {Math.round(report.plagiarismScore)}%
                  </Badge>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Citation Score</h4>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={report.citationScore} 
                    className="flex-1" 
                  />
                  <Badge variant={getScoreBadgeVariant(report.citationScore)}>
                    {Math.round(report.citationScore)}%
                  </Badge>
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Originality Score</h4>
                <div className="flex items-center gap-2">
                  <Progress 
                    value={report.originalityScore} 
                    className="flex-1" 
                  />
                  <Badge variant={getScoreBadgeVariant(report.originalityScore)}>
                    {Math.round(report.originalityScore)}%
                  </Badge>
                </div>
              </div>
            </div>

            {/* Issues */}
            {report.issues && report.issues.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Issues Identified</h4>
                <div className="space-y-2">
                  {report.issues.map((issue: string, index: number) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                      <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-red-700">{issue}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {report.recommendations && report.recommendations.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Recommendations</h4>
                <div className="space-y-2">
                  {report.recommendations.map((recommendation: string, index: number) => (
                    <div key={index} className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                      <CheckCircle className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-blue-700">{recommendation}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Summary */}
            <div className="p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">Summary</h4>
              <p className="text-sm text-muted-foreground">
                {report.riskLevel === 'LOW' && 
                  "Excellent academic integrity with high originality and proper citation practices."
                }
                {report.riskLevel === 'MEDIUM' && 
                  "Good academic integrity with minor areas for improvement in originality or citations."
                }
                {report.riskLevel === 'HIGH' && 
                  "Moderate concerns about academic integrity. Review flagged content and improve citations."
                }
                {report.riskLevel === 'CRITICAL' && 
                  "Serious academic integrity concerns detected. Immediate review and revision required."
                }
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Report History */}
      {reportHistory.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Report History
            </CardTitle>
            <CardDescription>
              Track your academic integrity progress over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reportHistory.slice(0, 5).map((historyReport: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-full ${getRiskLevelColor(historyReport.riskLevel)}`}>
                      {getRiskIcon(historyReport.riskLevel)}
                    </div>
                    <div>
                      <div className="font-medium text-sm">
                        {Math.round(historyReport.overallIntegrityScore)}% Integrity Score
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(historyReport.generatedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={getScoreBadgeVariant(historyReport.overallIntegrityScore)}>
                      {Math.round(historyReport.overallIntegrityScore)}%
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={getRiskLevelColor(historyReport.riskLevel)}
                    >
                      {historyReport.riskLevel}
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