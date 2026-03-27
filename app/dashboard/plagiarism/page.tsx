import { Metadata } from 'next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PlagiarismChecker } from '@/components/plagiarism/plagiarism-checker';
import { GrammarChecker } from '@/components/plagiarism/grammar-checker';
import { IntegrityReport } from '@/components/plagiarism/integrity-report';
import { UsageDashboard } from '@/components/plagiarism/usage-dashboard';
import { Shield, BookOpen, FileText, Activity } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Plagiarism Detection & Writing Assistance',
  description: 'Check for plagiarism, verify citations, and improve your writing with AI-powered tools',
};

export default function PlagiarismPage() {
  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold">Academic Integrity Tools</h1>
          <p className="text-muted-foreground">
            Ensure originality and improve your writing with comprehensive plagiarism detection and writing assistance
          </p>
        </div>
      </div>

      <Tabs defaultValue="plagiarism" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="plagiarism" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Plagiarism Check
          </TabsTrigger>
          <TabsTrigger value="grammar" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Grammar & Style
          </TabsTrigger>
          <TabsTrigger value="integrity" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Integrity Report
          </TabsTrigger>
          <TabsTrigger value="usage" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Usage Dashboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="plagiarism" className="space-y-6">
          <PlagiarismChecker 
            submissionId="temp-submission" // This would be dynamic in real usage
            onCheckComplete={(checkId) => {
              console.log('Plagiarism check completed:', checkId);
            }}
          />
        </TabsContent>

        <TabsContent value="grammar" className="space-y-6">
          <GrammarChecker 
            onCheckComplete={(assistanceId) => {
              console.log('Grammar check completed:', assistanceId);
            }}
          />
        </TabsContent>

        <TabsContent value="integrity" className="space-y-6">
          <IntegrityReport 
            onReportGenerated={(report) => {
              console.log('Integrity report generated:', report);
            }}
          />
        </TabsContent>

        <TabsContent value="usage" className="space-y-6">
          <UsageDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
}