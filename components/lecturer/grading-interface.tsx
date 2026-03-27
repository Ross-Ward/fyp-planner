'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  FileText, 
  User, 
  Calendar, 
  Star, 
  MessageSquare, 
  Save, 
  Send,
  Download,
  Eye,
  Edit,
  Plus,
  Trash2,
  Copy
} from 'lucide-react';

interface GradingData {
  submission: {
    id: string;
    title: string;
    description: string;
    status: string;
    submittedAt: string;
    grade: number | null;
    maxGrade: number;
    files: any;
  };
  student: {
    id: string;
    name: string;
    email: string;
    studentNumber: string;
  };
  project: {
    id: string;
    title: string;
    status: string;
  };
  feedback: any[];
  files: any[];
  previousSubmissions: any[];
}

interface Rubric {
  id: string;
  name: string;
  description: string;
  criteria: Array<{
    id: string;
    name: string;
    description: string;
    maxPoints: number;
    weight: number;
    levels: Array<{
      name: string;
      points: number;
      description: string;
    }>;
  }>;
  totalPoints: number;
}

interface FeedbackTemplate {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  usageCount: number;
}

export function GradingInterface({ submissionId }: { submissionId: string }) {
  const [gradingData, setGradingData] = useState<GradingData | null>(null);
  const [rubrics, setRubrics] = useState<Rubric[]>([]);
  const [templates, setTemplates] = useState<FeedbackTemplate[]>([]);
  const [selectedRubric, setSelectedRubric] = useState<Rubric | null>(null);
  const [rubricScores, setRubricScores] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [maxGrade, setMaxGrade] = useState(100);
  const [annotations, setAnnotations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchGradingData();
    fetchRubrics();
    fetchTemplates();
  }, [submissionId]);

  const fetchGradingData = async () => {
    try {
      const response = await fetch(`/api/lecturer/grading/submissions/${submissionId}`);
      if (!response.ok) throw new Error('Failed to fetch grading data');
      
      const data = await response.json();
      setGradingData(data);
      setGrade(data.submission.grade);
      setMaxGrade(data.submission.maxGrade);
      
      // Load existing feedback
      if (data.feedback.length > 0) {
        const latestFeedback = data.feedback[0];
        setFeedback(latestFeedback.content);
        setAnnotations(latestFeedback.annotations || []);
        
        if (latestFeedback.rubric) {
          const rubricData = latestFeedback.rubric;
          setSelectedRubric(rubricData);
          const scores: Record<string, number> = {};
          rubricData.criteria?.forEach((criterion: any) => {
            scores[criterion.id] = criterion.selectedPoints || 0;
          });
          setRubricScores(scores);
        }
      }
    } catch (error) {
      console.error('Error fetching grading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchRubrics = async () => {
    try {
      const response = await fetch('/api/lecturer/grading/rubrics');
      if (response.ok) {
        const data = await response.json();
        setRubrics(data);
      }
    } catch (error) {
      console.error('Error fetching rubrics:', error);
    }
  };

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/lecturer/grading/templates');
      if (response.ok) {
        const data = await response.json();
        setTemplates(data);
      }
    } catch (error) {
      console.error('Error fetching templates:', error);
    }
  };

  const handleRubricSelect = (rubricId: string) => {
    const rubric = rubrics.find(r => r.id === rubricId);
    if (rubric) {
      setSelectedRubric(rubric);
      setMaxGrade(rubric.totalPoints);
      
      // Initialize scores
      const scores: Record<string, number> = {};
      rubric.criteria.forEach(criterion => {
        scores[criterion.id] = 0;
      });
      setRubricScores(scores);
    }
  };

  const handleCriterionScore = (criterionId: string, points: number) => {
    const newScores = { ...rubricScores, [criterionId]: points };
    setRubricScores(newScores);
    
    // Calculate total grade
    const totalGrade = Object.values(newScores).reduce((sum, score) => sum + score, 0);
    setGrade(totalGrade);
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setFeedback(prev => prev + (prev ? '\n\n' : '') + template.content);
    }
  };

  const handleSaveGrade = async (isPublished: boolean = false) => {
    if (!gradingData) return;
    
    try {
      setSaving(true);
      
      const rubricData = selectedRubric ? {
        ...selectedRubric,
        criteria: selectedRubric.criteria.map(criterion => ({
          ...criterion,
          selectedPoints: rubricScores[criterion.id] || 0
        }))
      } : null;

      const response = await fetch(`/api/lecturer/grading/submissions/${submissionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          grade,
          maxGrade,
          feedback,
          rubricData,
          annotations,
          status: isPublished ? 'APPROVED' : 'UNDER_REVIEW',
          isPublished,
          feedbackType: 'GENERAL'
        })
      });

      if (!response.ok) throw new Error('Failed to save grade');
      
      // Refresh data
      fetchGradingData();
      
      alert(isPublished ? 'Grade published successfully!' : 'Grade saved as draft!');
    } catch (error) {
      console.error('Error saving grade:', error);
      alert('Error saving grade. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'bg-blue-100 text-blue-800';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800';
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'NEEDS_REVISION': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="grid gap-6 md:grid-cols-2">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!gradingData) {
    return (
      <div className="text-center py-8">
        <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
        <p className="text-muted-foreground">Submission not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{gradingData.submission.title}</h1>
          <p className="text-muted-foreground">
            {gradingData.student.name} • {gradingData.student.studentNumber}
          </p>
        </div>
        <Badge className={getStatusColor(gradingData.submission.status)}>
          {gradingData.submission.status.replace('_', ' ')}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Submission Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Submission Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Submission Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Student</p>
                  <p className="font-medium">{gradingData.student.name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Submitted</p>
                  <p className="font-medium">
                    {new Date(gradingData.submission.submittedAt).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Project</p>
                  <p className="font-medium">{gradingData.project.title}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Current Grade</p>
                  <p className="font-medium">
                    {gradingData.submission.grade !== null ? 
                      `${gradingData.submission.grade}/${gradingData.submission.maxGrade}` : 
                      'Not graded'
                    }
                  </p>
                </div>
              </div>
              
              {gradingData.submission.description && (
                <div>
                  <p className="text-muted-foreground text-sm mb-2">Description</p>
                  <p className="text-sm">{gradingData.submission.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Files */}
          <Card>
            <CardHeader>
              <CardTitle>Submitted Files</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {gradingData.files.map((file) => (
                  <div key={file.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center space-x-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{file.originalName}</p>
                        <p className="text-sm text-muted-foreground">
                          {(file.size / 1024 / 1024).toFixed(2)} MB • 
                          Uploaded {new Date(file.uploadedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex space-x-2">
                      <Button size="sm" variant="outline">
                        <Eye className="h-3 w-3 mr-1" />
                        View
                      </Button>
                      <Button size="sm" variant="outline">
                        <Download className="h-3 w-3 mr-1" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
                
                {gradingData.files.length === 0 && (
                  <p className="text-muted-foreground text-center py-4">No files submitted</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Rubric Grading */}
          {selectedRubric && (
            <Card>
              <CardHeader>
                <CardTitle>Rubric: {selectedRubric.name}</CardTitle>
                <CardDescription>{selectedRubric.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {selectedRubric.criteria.map((criterion) => (
                    <div key={criterion.id} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold">{criterion.name}</h4>
                        <span className="text-sm text-muted-foreground">
                          Max: {criterion.maxPoints} points
                        </span>
                      </div>
                      
                      <p className="text-sm text-muted-foreground mb-4">
                        {criterion.description}
                      </p>
                      
                      <div className="grid gap-2">
                        {criterion.levels.map((level) => (
                          <label key={level.name} className="flex items-center space-x-3 p-2 border rounded cursor-pointer hover:bg-gray-50">
                            <input
                              type="radio"
                              name={`criterion_${criterion.id}`}
                              value={level.points}
                              checked={rubricScores[criterion.id] === level.points}
                              onChange={() => handleCriterionScore(criterion.id, level.points)}
                              className="text-primary"
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between">
                                <span className="font-medium">{level.name}</span>
                                <span className="text-sm text-muted-foreground">
                                  {level.points} points
                                </span>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {level.description}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
                  
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Total Score:</span>
                      <span className="text-xl font-bold text-blue-600">
                        {Object.values(rubricScores).reduce((sum, score) => sum + score, 0)} / {selectedRubric.totalPoints}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column - Grading Tools */}
        <div className="space-y-6">
          {/* Grade Input */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Grade
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-sm font-medium">Score</label>
                  <Input
                    type="number"
                    value={grade || ''}
                    onChange={(e) => setGrade(Number(e.target.value))}
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Max Score</label>
                  <Input
                    type="number"
                    value={maxGrade}
                    onChange={(e) => setMaxGrade(Number(e.target.value))}
                    placeholder="100"
                  />
                </div>
              </div>
              
              {grade !== null && (
                <div className="text-center p-3 bg-blue-50 rounded-lg">
                  <span className="text-2xl font-bold text-blue-600">
                    {((grade / maxGrade) * 100).toFixed(1)}%
                  </span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Rubric Selection */}
          <Card>
            <CardHeader>
              <CardTitle>Rubric</CardTitle>
            </CardHeader>
            <CardContent>
              <Select onValueChange={handleRubricSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a rubric" />
                </SelectTrigger>
                <SelectContent>
                  {rubrics.map((rubric) => (
                    <SelectItem key={rubric.id} value={rubric.id}>
                      {rubric.name} ({rubric.totalPoints} pts)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Button variant="outline" className="w-full mt-2">
                <Plus className="h-3 w-3 mr-1" />
                Create New Rubric
              </Button>
            </CardContent>
          </Card>

          {/* Feedback Templates */}
          <Card>
            <CardHeader>
              <CardTitle>Feedback Templates</CardTitle>
            </CardHeader>
            <CardContent>
              <Select onValueChange={handleTemplateSelect}>
                <SelectTrigger>
                  <SelectValue placeholder="Insert template" />
                </SelectTrigger>
                <SelectContent>
                  {templates.map((template) => (
                    <SelectItem key={template.id} value={template.id}>
                      {template.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              <Button variant="outline" className="w-full mt-2">
                <Plus className="h-3 w-3 mr-1" />
                Create Template
              </Button>
            </CardContent>
          </Card>

          {/* Feedback */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Feedback
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Provide detailed feedback for the student..."
                rows={8}
              />
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                onClick={() => handleSaveGrade(false)} 
                disabled={saving}
                variant="outline" 
                className="w-full"
              >
                <Save className="h-3 w-3 mr-1" />
                Save Draft
              </Button>
              
              <Button 
                onClick={() => handleSaveGrade(true)} 
                disabled={saving}
                className="w-full"
              >
                <Send className="h-3 w-3 mr-1" />
                Publish Grade
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full"
                onClick={() => window.location.href = `/dashboard/feedback/${submissionId}`}
              >
                <MessageSquare className="h-3 w-3 mr-1" />
                Advanced Feedback
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}