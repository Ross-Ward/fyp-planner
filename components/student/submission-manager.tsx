'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Upload, 
  FileText, 
  Clock, 
  CheckCircle, 
  AlertTriangle,
  Eye,
  Download,
  MessageSquare,
  Star,
  Calendar,
  User,
  Send,
  Save,
  RefreshCw,
  History,
  Award,
  TrendingUp,
  Target
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useDropzone } from 'react-dropzone';
import { cn } from '@/lib/utils';

interface Submission {
  id: string;
  title: string;
  description: string;
  status: 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'NEEDS_REVISION' | 'APPROVED' | 'REJECTED';
  submittedAt: string | null;
  grade: number | null;
  maxGrade: number;
  files: SubmissionFile[];
  feedback: Feedback[];
  version: number;
  dueDate: string;
  project: {
    id: string;
    title: string;
  };
  student: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

interface SubmissionFile {
  id: string;
  filename: string;
  originalName: string;
  size: number;
  mimeType: string;
  uploadedAt: string;
}

interface Feedback {
  id: string;
  content: string;
  score: number | null;
  createdAt: string;
  annotations: Annotation[];
  lecturer: {
    user: {
      firstName: string;
      lastName: string;
    };
  };
}

interface Annotation {
  id: string;
  text: string;
  position: {
    page?: number;
    x: number;
    y: number;
  };
  comment: string;
}

interface SubmissionManagerProps {
  projectId: string;
}

export function SubmissionManager({ projectId }: SubmissionManagerProps) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  
  // Form state for new submission
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    files: [] as File[],
  });

  useEffect(() => {
    fetchSubmissions();
  }, [projectId]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/submissions?projectId=${projectId}`);
      if (!response.ok) {
        throw new Error('Failed to fetch submissions');
      }
      const data = await response.json();
      setSubmissions(data);
      if (data.length > 0 && !selectedSubmission) {
        setSelectedSubmission(data[0]);
      }
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const onDrop = (acceptedFiles: File[]) => {
    setFormData(prev => ({
      ...prev,
      files: [...prev.files, ...acceptedFiles]
    }));
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    maxSize: 50 * 1024 * 1024, // 50MB
  });

  const removeFile = (index: number) => {
    setFormData(prev => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index)
    }));
  };

  const submitAssignment = async (isDraft: boolean = false) => {
    if (!formData.title.trim()) {
      alert('Please enter a submission title');
      return;
    }

    setSubmitting(true);
    try {
      const submissionData = new FormData();
      submissionData.append('title', formData.title);
      submissionData.append('description', formData.description);
      submissionData.append('projectId', projectId);
      submissionData.append('isDraft', isDraft.toString());
      
      formData.files.forEach((file, index) => {
        submissionData.append(`files`, file);
      });

      const response = await fetch('/api/submissions', {
        method: 'POST',
        body: submissionData,
      });

      if (!response.ok) {
        throw new Error('Failed to submit assignment');
      }

      const newSubmission = await response.json();
      setSubmissions(prev => [newSubmission, ...prev]);
      setSelectedSubmission(newSubmission);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        files: [],
      });

      setActiveTab('overview');
    } catch (error) {
      console.error('Error submitting assignment:', error);
      alert('Failed to submit assignment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resubmit = async (submissionId: string) => {
    if (!formData.title.trim()) {
      alert('Please enter a submission title');
      return;
    }

    setSubmitting(true);
    try {
      const submissionData = new FormData();
      submissionData.append('title', formData.title);
      submissionData.append('description', formData.description);
      
      formData.files.forEach((file, index) => {
        submissionData.append(`files`, file);
      });

      const response = await fetch(`/api/submissions/${submissionId}/resubmit`, {
        method: 'POST',
        body: submissionData,
      });

      if (!response.ok) {
        throw new Error('Failed to resubmit assignment');
      }

      const updatedSubmission = await response.json();
      setSubmissions(prev => prev.map(s => s.id === submissionId ? updatedSubmission : s));
      setSelectedSubmission(updatedSubmission);
      
      // Reset form
      setFormData({
        title: '',
        description: '',
        files: [],
      });

      setActiveTab('overview');
    } catch (error) {
      console.error('Error resubmitting assignment:', error);
      alert('Failed to resubmit assignment. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800 border-gray-200';
      case 'SUBMITTED': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'NEEDS_REVISION': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'APPROVED': return 'bg-green-100 text-green-800 border-green-200';
      case 'REJECTED': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'DRAFT': return <FileText className="h-4 w-4" />;
      case 'SUBMITTED': return <Send className="h-4 w-4" />;
      case 'UNDER_REVIEW': return <Eye className="h-4 w-4" />;
      case 'NEEDS_REVISION': return <AlertTriangle className="h-4 w-4" />;
      case 'APPROVED': return <CheckCircle className="h-4 w-4" />;
      case 'REJECTED': return <AlertTriangle className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Submission Management</h2>
          <p className="text-gray-600">Submit assignments and track feedback</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={fetchSubmissions}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Submissions List */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Submissions</CardTitle>
              <CardDescription>Your assignment submissions</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-2">
                {submissions.map((submission) => (
                  <div
                    key={submission.id}
                    className={cn(
                      "p-4 cursor-pointer border-l-4 hover:bg-gray-50 transition-colors",
                      selectedSubmission?.id === submission.id 
                        ? "bg-blue-50 border-l-blue-500" 
                        : "border-l-transparent"
                    )}
                    onClick={() => setSelectedSubmission(submission)}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-medium text-sm line-clamp-2">{submission.title}</h4>
                      <Badge className={cn("text-xs", getStatusColor(submission.status))}>
                        {submission.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-600">
                      <Calendar className="h-3 w-3" />
                      <span>Due: {format(new Date(submission.dueDate), 'MMM dd')}</span>
                    </div>
                    {submission.grade !== null && (
                      <div className="flex items-center gap-2 text-xs text-gray-600 mt-1">
                        <Award className="h-3 w-3" />
                        <span>{submission.grade}/{submission.maxGrade}</span>
                      </div>
                    )}
                  </div>
                ))}
                
                {submissions.length === 0 && (
                  <div className="p-4 text-center text-gray-600">
                    <FileText className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                    <p className="text-sm">No submissions yet</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-3">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="submit">Submit</TabsTrigger>
              <TabsTrigger value="feedback">Feedback</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              {selectedSubmission ? (
                <>
                  {/* Submission Details */}
                  <Card>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="flex items-center gap-2">
                            {getStatusIcon(selectedSubmission.status)}
                            {selectedSubmission.title}
                          </CardTitle>
                          <CardDescription>
                            Version {selectedSubmission.version} • 
                            {selectedSubmission.submittedAt 
                              ? ` Submitted ${formatDistanceToNow(new Date(selectedSubmission.submittedAt), { addSuffix: true })}`
                              : ' Draft'
                            }
                          </CardDescription>
                        </div>
                        <Badge className={getStatusColor(selectedSubmission.status)}>
                          {selectedSubmission.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <h4 className="font-medium mb-2">Description</h4>
                        <p className="text-gray-600">{selectedSubmission.description}</p>
                      </div>

                      {/* Grade Display */}
                      {selectedSubmission.grade !== null && (
                        <div>
                          <h4 className="font-medium mb-2">Grade</h4>
                          <div className="flex items-center gap-4">
                            <div className="text-2xl font-bold">
                              {selectedSubmission.grade}/{selectedSubmission.maxGrade}
                            </div>
                            <div className="flex-1">
                              <Progress 
                                value={(selectedSubmission.grade / selectedSubmission.maxGrade) * 100} 
                                className="h-2"
                              />
                            </div>
                            <div className="text-sm text-gray-600">
                              {Math.round((selectedSubmission.grade / selectedSubmission.maxGrade) * 100)}%
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Files */}
                      {selectedSubmission.files.length > 0 && (
                        <div>
                          <h4 className="font-medium mb-2">Submitted Files</h4>
                          <div className="space-y-2">
                            {selectedSubmission.files.map((file) => (
                              <div key={file.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                                <div className="flex items-center gap-3">
                                  <FileText className="h-5 w-5 text-gray-500" />
                                  <div>
                                    <p className="font-medium text-sm">{file.originalName}</p>
                                    <p className="text-xs text-gray-600">
                                      {formatFileSize(file.size)} • 
                                      Uploaded {formatDistanceToNow(new Date(file.uploadedAt), { addSuffix: true })}
                                    </p>
                                  </div>
                                </div>
                                <Button size="sm" variant="outline">
                                  <Download className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex items-center gap-3 pt-4 border-t">
                        {selectedSubmission.status === 'NEEDS_REVISION' && (
                          <Button onClick={() => setActiveTab('submit')}>
                            <Upload className="h-4 w-4 mr-2" />
                            Resubmit
                          </Button>
                        )}
                        {selectedSubmission.feedback.length > 0 && (
                          <Button variant="outline" onClick={() => setActiveTab('feedback')}>
                            <MessageSquare className="h-4 w-4 mr-2" />
                            View Feedback ({selectedSubmission.feedback.length})
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Submission Selected</h3>
                      <p className="text-gray-600">
                        Select a submission from the list or create a new one.
                      </p>
                      <Button className="mt-4" onClick={() => setActiveTab('submit')}>
                        Create New Submission
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Submit Tab */}
            <TabsContent value="submit" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>
                    {selectedSubmission?.status === 'NEEDS_REVISION' ? 'Resubmit Assignment' : 'New Submission'}
                  </CardTitle>
                  <CardDescription>
                    {selectedSubmission?.status === 'NEEDS_REVISION' 
                      ? 'Address the feedback and resubmit your work'
                      : 'Submit your assignment for review'
                    }
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Title */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Title *</label>
                    <Input
                      value={formData.title}
                      onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="Enter submission title"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Description</label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Describe your submission (optional)"
                      rows={4}
                    />
                  </div>

                  {/* File Upload */}
                  <div>
                    <label className="block text-sm font-medium mb-2">Files</label>
                    <div
                      {...getRootProps()}
                      className={cn(
                        "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
                        isDragActive ? "border-blue-500 bg-blue-50" : "border-gray-300 hover:border-gray-400"
                      )}
                    >
                      <input {...getInputProps()} />
                      <Upload className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                      {isDragActive ? (
                        <p className="text-blue-600">Drop the files here...</p>
                      ) : (
                        <div>
                          <p className="font-medium mb-1">
                            Drag & drop files here, or click to select
                          </p>
                          <p className="text-sm text-gray-600">
                            Maximum file size: 50MB per file
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Selected Files */}
                    {formData.files.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <h4 className="font-medium text-sm">Selected Files:</h4>
                        {formData.files.map((file, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-3">
                              <FileText className="h-5 w-5 text-gray-500" />
                              <div>
                                <p className="font-medium text-sm">{file.name}</p>
                                <p className="text-xs text-gray-600">{formatFileSize(file.size)}</p>
                              </div>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removeFile(index)}
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex items-center gap-3 pt-4 border-t">
                    <Button
                      onClick={() => submitAssignment(false)}
                      disabled={submitting || !formData.title.trim()}
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Submitting...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-2" />
                          Submit for Review
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => submitAssignment(true)}
                      disabled={submitting || !formData.title.trim()}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      Save as Draft
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Feedback Tab */}
            <TabsContent value="feedback" className="space-y-6">
              {selectedSubmission?.feedback.length ? (
                selectedSubmission.feedback.map((feedback) => (
                  <Card key={feedback.id}>
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-lg flex items-center gap-2">
                            <User className="h-5 w-5" />
                            {feedback.lecturer.user.firstName} {feedback.lecturer.user.lastName}
                          </CardTitle>
                          <CardDescription>
                            {formatDistanceToNow(new Date(feedback.createdAt), { addSuffix: true })}
                          </CardDescription>
                        </div>
                        {feedback.score !== null && (
                          <div className="flex items-center gap-2">
                            <Star className="h-5 w-5 text-yellow-500" />
                            <span className="font-bold">{feedback.score}/100</span>
                          </div>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="prose max-w-none">
                        <p className="whitespace-pre-wrap">{feedback.content}</p>
                      </div>
                      
                      {feedback.annotations.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <h4 className="font-medium mb-3">Annotations</h4>
                          <div className="space-y-2">
                            {feedback.annotations.map((annotation) => (
                              <div key={annotation.id} className="p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                                <p className="font-medium text-sm text-yellow-800">"{annotation.text}"</p>
                                <p className="text-sm text-yellow-700 mt-1">{annotation.comment}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Feedback Yet</h3>
                      <p className="text-gray-600">
                        {selectedSubmission 
                          ? 'Your submission is being reviewed. Feedback will appear here once available.'
                          : 'Select a submission to view feedback.'
                        }
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Total Submissions</p>
                        <p className="text-2xl font-bold">{submissions.length}</p>
                      </div>
                      <FileText className="h-8 w-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Average Grade</p>
                        <p className="text-2xl font-bold">
                          {submissions.filter(s => s.grade !== null).length > 0
                            ? Math.round(
                                submissions
                                  .filter(s => s.grade !== null)
                                  .reduce((acc, s) => acc + (s.grade! / s.maxGrade) * 100, 0) /
                                submissions.filter(s => s.grade !== null).length
                              )
                            : 0}%
                        </p>
                      </div>
                      <TrendingUp className="h-8 w-8 text-green-500" />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-600">On Time</p>
                        <p className="text-2xl font-bold">
                          {submissions.filter(s => 
                            s.submittedAt && new Date(s.submittedAt) <= new Date(s.dueDate)
                          ).length}
                        </p>
                      </div>
                      <Target className="h-8 w-8 text-purple-500" />
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Submission History</CardTitle>
                  <CardDescription>Track your submission progress over time</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {submissions.map((submission) => (
                      <div key={submission.id} className="flex items-center gap-4 p-4 border rounded-lg">
                        <div className="flex-shrink-0">
                          {getStatusIcon(submission.status)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{submission.title}</p>
                          <p className="text-sm text-gray-600">
                            {submission.submittedAt 
                              ? `Submitted ${format(new Date(submission.submittedAt), 'MMM dd, yyyy')}`
                              : 'Draft'
                            }
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className={getStatusColor(submission.status)}>
                            {submission.status.replace('_', ' ')}
                          </Badge>
                          {submission.grade !== null && (
                            <Badge variant="outline">
                              {submission.grade}/{submission.maxGrade}
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}