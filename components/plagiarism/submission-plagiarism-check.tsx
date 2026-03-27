'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle, 
  Loader2, 
  BookOpen,
  FileText,
  Eye
} from 'lucide-react';
import { PlagiarismChecker } from './plagiarism-checker';
import { GrammarChecker } from './grammar-checker';
import { IntegrityReport } from './integrity-report';
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

interface SubmissionPlagiarismCheckProps {
  submissionId: string;
  submissionContent?: string;
  onCheckComplete?: (results: any) => void;
}

export function SubmissionPlagiarismCheck({ 
  submissionId, 
  submissionContent,
  onCheckComplete 
}: SubmissionPlagiarismCheckProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'plagiarism' | 'grammar' | 'integrity'>('plagiarism');
  const [results, setResults] = useState<{
    plagiarism?: any;
    grammar?: any;
    integrity?: any;
  }>({});

  const handlePlagiarismComplete = (checkId: string) => {
    setResults(prev => ({ ...prev, plagiarism: { checkId } }));
    if (onCheckComplete) {
      onCheckComplete({ type: 'plagiarism', checkId });
    }
  };

  const handleGrammarComplete = (assistanceId: string) => {
    setResults(prev => ({ ...prev, grammar: { assistanceId } }));
    if (onCheckComplete) {
      onCheckComplete({ type: 'grammar', assistanceId });
    }
  };

  const handleIntegrityComplete = (report: any) => {
    setResults(prev => ({ ...prev, integrity: report }));
    if (onCheckComplete) {
      onCheckComplete({ type: 'integrity', report });
    }
  };

  const getOverallStatus = () => {
    const hasResults = Object.keys(results).length > 0;
    if (!hasResults) return { status: 'pending', color: 'text-gray-500', icon: Shield };

    // Check integrity report for overall status
    if (results.integrity) {
      const score = results.integrity.overallIntegrityScore;
      if (score >= 90) return { status: 'excellent', color: 'text-green-600', icon: CheckCircle };
      if (score >= 75) return { status: 'good', color: 'text-yellow-600', icon: AlertTriangle };
      return { status: 'needs-attention', color: 'text-red-600', icon: AlertTriangle };
    }

    return { status: 'partial', color: 'text-blue-600', icon: Shield };
  };

  const overallStatus = getOverallStatus();

  return (
    <div className="space-y-4">
      {/* Quick Status Display */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <overallStatus.icon className={`h-5 w-5 ${overallStatus.color}`} />
              <div>
                <div className="font-medium">Academic Integrity Status</div>
                <div className="text-sm text-muted-foreground">
                  {overallStatus.status === 'pending' && 'No checks performed yet'}
                  {overallStatus.status === 'excellent' && 'Excellent integrity score'}
                  {overallStatus.status === 'good' && 'Good integrity with minor issues'}
                  {overallStatus.status === 'needs-attention' && 'Requires attention'}
                  {overallStatus.status === 'partial' && 'Partial checks completed'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {results.integrity && (
                <Badge variant={
                  results.integrity.overallIntegrityScore >= 90 ? 'default' :
                  results.integrity.overallIntegrityScore >= 75 ? 'secondary' : 'destructive'
                }>
                  {Math.round(results.integrity.overallIntegrityScore)}%
                </Badge>
              )}
              <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Eye className="h-4 w-4 mr-2" />
                    Check Integrity
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Academic Integrity Tools</DialogTitle>
                    <DialogDescription>
                      Check your submission for plagiarism, grammar issues, and overall integrity
                    </DialogDescription>
                  </DialogHeader>
                  
                  <div className="space-y-6">
                    {/* Tab Navigation */}
                    <div className="flex space-x-1 bg-muted p-1 rounded-lg">
                      <button
                        onClick={() => setActiveTab('plagiarism')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          activeTab === 'plagiarism'
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <Shield className="h-4 w-4" />
                        Plagiarism
                      </button>
                      <button
                        onClick={() => setActiveTab('grammar')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          activeTab === 'grammar'
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <BookOpen className="h-4 w-4" />
                        Grammar
                      </button>
                      <button
                        onClick={() => setActiveTab('integrity')}
                        className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                          activeTab === 'integrity'
                            ? 'bg-background text-foreground shadow-sm'
                            : 'text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        <FileText className="h-4 w-4" />
                        Report
                      </button>
                    </div>

                    {/* Tab Content */}
                    {activeTab === 'plagiarism' && (
                      <PlagiarismChecker
                        submissionId={submissionId}
                        initialContent={submissionContent}
                        onCheckComplete={handlePlagiarismComplete}
                      />
                    )}

                    {activeTab === 'grammar' && (
                      <GrammarChecker
                        submissionId={submissionId}
                        initialContent={submissionContent}
                        onCheckComplete={handleGrammarComplete}
                      />
                    )}

                    {activeTab === 'integrity' && (
                      <IntegrityReport
                        submissionId={submissionId}
                        onReportGenerated={handleIntegrityComplete}
                      />
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Progress Indicators */}
          {Object.keys(results).length > 0 && (
            <div className="mt-4 space-y-2">
              {results.plagiarism && (
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Plagiarism check completed</span>
                </div>
              )}
              {results.grammar && (
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Grammar check completed</span>
                </div>
              )}
              {results.integrity && (
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span>Integrity report generated</span>
                  <Badge variant="outline">
                    {results.integrity.riskLevel} Risk
                  </Badge>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Button
          variant="outline"
          className="h-auto p-4 flex flex-col items-center gap-2"
          onClick={() => {
            setActiveTab('plagiarism');
            setIsOpen(true);
          }}
        >
          <Shield className="h-6 w-6" />
          <div className="text-center">
            <div className="font-medium">Check Plagiarism</div>
            <div className="text-xs text-muted-foreground">
              Detect similarity and originality
            </div>
          </div>
        </Button>

        <Button
          variant="outline"
          className="h-auto p-4 flex flex-col items-center gap-2"
          onClick={() => {
            setActiveTab('grammar');
            setIsOpen(true);
          }}
        >
          <BookOpen className="h-6 w-6" />
          <div className="text-center">
            <div className="font-medium">Check Grammar</div>
            <div className="text-xs text-muted-foreground">
              Improve writing quality
            </div>
          </div>
        </Button>

        <Button
          variant="outline"
          className="h-auto p-4 flex flex-col items-center gap-2"
          onClick={() => {
            setActiveTab('integrity');
            setIsOpen(true);
          }}
        >
          <FileText className="h-6 w-6" />
          <div className="text-center">
            <div className="font-medium">Generate Report</div>
            <div className="text-xs text-muted-foreground">
              Comprehensive integrity analysis
            </div>
          </div>
        </Button>
      </div>
    </div>
  );
}