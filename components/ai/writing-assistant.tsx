'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  PenTool, 
  CheckCircle, 
  AlertCircle, 
  Lightbulb, 
  BookOpen,
  Loader2,
  Copy,
  RefreshCw,
  Zap,
  Target,
  Quote
} from 'lucide-react';
import { toast } from 'sonner';

interface WritingAnalysis {
  grammarIssues: Array<{
    type: string;
    message: string;
    startIndex: number;
    endIndex: number;
    suggestions: string[];
    severity: 'low' | 'medium' | 'high';
  }>;
  styleIssues: Array<{
    type: string;
    message: string;
    startIndex: number;
    endIndex: number;
    suggestions: string[];
    severity: 'low' | 'medium' | 'high';
  }>;
  clarityScore: number;
  readabilityScore: number;
  suggestions: Array<{
    type: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    actionable: boolean;
  }>;
  overallScore: number;
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
}

interface WritingAssistantProps {
  initialContent?: string;
  submissionId?: string;
  onContentChange?: (content: string) => void;
}

export function WritingAssistant({ 
  initialContent = '', 
  submissionId, 
  onContentChange 
}: WritingAssistantProps) {
  const [content, setContent] = useState(initialContent);
  const [analysis, setAnalysis] = useState<WritingAnalysis | null>(null);
  const [improvedText, setImprovedText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [improving, setImproving] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('editor');

  const handleContentChange = (value: string) => {
    setContent(value);
    onContentChange?.(value);
  };

  const analyzeWriting = async () => {
    if (!content.trim()) {
      toast.error('Please enter some text to analyze');
      return;
    }

    try {
      setLoading(true);
      
      const response = await fetch('/api/ai/writing/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          submissionId,
          options: {
            useGrammarService: 'auto',
            includeStyleAnalysis: true,
            includeCitationSuggestions: false,
            academicLevel: 'undergraduate'
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to analyze writing');
      }

      const analysisResult = await response.json();
      setAnalysis(analysisResult);
      setActiveTab('analysis');
      toast.success('Writing analysis completed');
    } catch (error) {
      console.error('Error analyzing writing:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to analyze writing');
    } finally {
      setLoading(false);
    }
  };

  const improveText = async (improvementType: string) => {
    if (!content.trim()) {
      toast.error('Please enter some text to improve');
      return;
    }

    try {
      setImproving(improvementType);
      
      const response = await fetch('/api/ai/writing/improve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          improvementType
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to improve text');
      }

      const result = await response.json();
      setImprovedText(result.improvedText);
      setActiveTab('improved');
      toast.success(`Text improved for ${improvementType}`);
    } catch (error) {
      console.error('Error improving text:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to improve text');
    } finally {
      setImproving(null);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy to clipboard');
    }
  };

  const applyImprovedText = () => {
    if (improvedText) {
      handleContentChange(improvedText);
      setImprovedText('');
      setActiveTab('editor');
      toast.success('Improved text applied');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600';
    if (score >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <PenTool className="h-5 w-5 text-blue-600" />
            AI Writing Assistant
          </h3>
          <p className="text-gray-600 text-sm mt-1">
            Improve your writing with AI-powered grammar, style, and clarity analysis
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={analyzeWriting}
            disabled={loading || !content.trim()}
            className="flex items-center gap-2"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Target className="h-4 w-4" />
            )}
            Analyze Writing
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="editor">Editor</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
          <TabsTrigger value="improved">Improved</TabsTrigger>
          <TabsTrigger value="suggestions">Suggestions</TabsTrigger>
        </TabsList>

        <TabsContent value="editor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Text Editor</CardTitle>
              <CardDescription>
                Enter or paste your text for AI-powered writing assistance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                value={content}
                onChange={(e) => handleContentChange(e.target.value)}
                placeholder="Enter your text here for analysis and improvement..."
                className="min-h-[300px] resize-none"
              />
              
              <div className="flex items-center justify-between mt-4 text-sm text-gray-500">
                <div className="flex gap-4">
                  <span>Words: {content.trim().split(/\s+/).filter(w => w.length > 0).length}</span>
                  <span>Characters: {content.length}</span>
                </div>
                
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => improveText('grammar')}
                    disabled={improving === 'grammar' || !content.trim()}
                  >
                    {improving === 'grammar' ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <CheckCircle className="h-3 w-3 mr-1" />
                    )}
                    Fix Grammar
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => improveText('clarity')}
                    disabled={improving === 'clarity' || !content.trim()}
                  >
                    {improving === 'clarity' ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <Lightbulb className="h-3 w-3 mr-1" />
                    )}
                    Improve Clarity
                  </Button>
                  
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => improveText('academic_tone')}
                    disabled={improving === 'academic_tone' || !content.trim()}
                  >
                    {improving === 'academic_tone' ? (
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                    ) : (
                      <BookOpen className="h-3 w-3 mr-1" />
                    )}
                    Academic Tone
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-4">
          {analysis ? (
            <>
              {/* Overall Scores */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Overall Score</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${getScoreColor(analysis.overallScore)}`}>
                      {Math.round(analysis.overallScore * 100)}%
                    </div>
                    <Progress value={analysis.overallScore * 100} className="h-2 mt-2" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Clarity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${getScoreColor(analysis.clarityScore)}`}>
                      {Math.round(analysis.clarityScore * 100)}%
                    </div>
                    <Progress value={analysis.clarityScore * 100} className="h-2 mt-2" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Readability</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-2xl font-bold ${getScoreColor(analysis.readabilityScore)}`}>
                      {Math.round(analysis.readabilityScore * 100)}%
                    </div>
                    <Progress value={analysis.readabilityScore * 100} className="h-2 mt-2" />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Issues Found</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-orange-600">
                      {analysis.grammarIssues.length + analysis.styleIssues.length}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Grammar: {analysis.grammarIssues.length}, Style: {analysis.styleIssues.length}
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Grammar Issues */}
              {analysis.grammarIssues.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertCircle className="h-5 w-5 text-red-600" />
                      Grammar Issues ({analysis.grammarIssues.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analysis.grammarIssues.slice(0, 10).map((issue, index) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge className={getSeverityColor(issue.severity)}>
                                {issue.severity.toUpperCase()}
                              </Badge>
                              <Badge variant="outline">{issue.type}</Badge>
                            </div>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{issue.message}</p>
                          {issue.suggestions.length > 0 && (
                            <div className="text-sm">
                              <span className="font-medium">Suggestions: </span>
                              <span className="text-blue-600">
                                {issue.suggestions.join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                      {analysis.grammarIssues.length > 10 && (
                        <p className="text-sm text-gray-500 text-center">
                          +{analysis.grammarIssues.length - 10} more issues
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Style Issues */}
              {analysis.styleIssues.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <PenTool className="h-5 w-5 text-blue-600" />
                      Style Issues ({analysis.styleIssues.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {analysis.styleIssues.slice(0, 10).map((issue, index) => (
                        <div key={index} className="p-3 border rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <Badge className={getSeverityColor(issue.severity)}>
                                {issue.severity.toUpperCase()}
                              </Badge>
                              <Badge variant="outline">{issue.type.replace('_', ' ')}</Badge>
                            </div>
                          </div>
                          <p className="text-sm text-gray-700 mb-2">{issue.message}</p>
                          {issue.suggestions.length > 0 && (
                            <div className="text-sm">
                              <span className="font-medium">Suggestions: </span>
                              <span className="text-blue-600">
                                {issue.suggestions.join(', ')}
                              </span>
                            </div>
                          )}
                        </div>
                      ))}
                      {analysis.styleIssues.length > 10 && (
                        <p className="text-sm text-gray-500 text-center">
                          +{analysis.styleIssues.length - 10} more issues
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Text Statistics */}
              <Card>
                <CardHeader>
                  <CardTitle>Text Statistics</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Word Count:</span>
                      <p className="text-gray-600">{analysis.wordCount}</p>
                    </div>
                    <div>
                      <span className="font-medium">Sentences:</span>
                      <p className="text-gray-600">{analysis.sentenceCount}</p>
                    </div>
                    <div>
                      <span className="font-medium">Avg Words/Sentence:</span>
                      <p className="text-gray-600">{analysis.avgWordsPerSentence.toFixed(1)}</p>
                    </div>
                    <div>
                      <span className="font-medium">Reading Level:</span>
                      <p className="text-gray-600">
                        {analysis.readabilityScore > 0.7 ? 'Easy' : 
                         analysis.readabilityScore > 0.5 ? 'Moderate' : 'Difficult'}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Target className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">No Analysis Available</h3>
                <p className="text-gray-600 mb-4">
                  Click "Analyze Writing" to get detailed feedback on your text.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="improved" className="space-y-4">
          {improvedText ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Zap className="h-5 w-5 text-green-600" />
                    Improved Text
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copyToClipboard(improvedText)}
                    >
                      <Copy className="h-4 w-4 mr-1" />
                      Copy
                    </Button>
                    <Button
                      size="sm"
                      onClick={applyImprovedText}
                    >
                      <RefreshCw className="h-4 w-4 mr-1" />
                      Apply Changes
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                  <p className="whitespace-pre-wrap">{improvedText}</p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Zap className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">No Improved Text</h3>
                <p className="text-gray-600 mb-4">
                  Use the improvement buttons in the editor to generate enhanced versions of your text.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="suggestions" className="space-y-4">
          {analysis?.suggestions && analysis.suggestions.length > 0 ? (
            <div className="space-y-4">
              {analysis.suggestions.map((suggestion, index) => (
                <Card key={index}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">{suggestion.title}</h4>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getSeverityColor(suggestion.priority)}>
                            {suggestion.priority.toUpperCase()}
                          </Badge>
                          <Badge variant="outline">{suggestion.type.replace('_', ' ')}</Badge>
                          {suggestion.actionable && (
                            <Badge variant="outline" className="text-green-600 border-green-200">
                              Actionable
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-700 text-sm">{suggestion.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Lightbulb className="h-16 w-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">No Suggestions Available</h3>
                <p className="text-gray-600 mb-4">
                  Analyze your writing first to receive personalized improvement suggestions.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}