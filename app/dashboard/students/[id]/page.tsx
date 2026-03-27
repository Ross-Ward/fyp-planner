'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LecturerLayout } from '@/components/layouts/lecturer-layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  ArrowLeft,
  User,
  BookOpen,
  Calendar,
  FileText,
  MessageSquare,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  Clock,
  Award,
  Target
} from 'lucide-react';

interface StudentDetail {
  id: string;
  student: {
    id: string;
    name: string;
    email: string;
    avatar?: string;
    studentNumber: string;
    program: string;
    year: string;
    department: string;
    enrollmentDate: string;
    gpa: number | null;
  };
  project: {
    title: string;
    description: string;
    status: string;
    progress: number;
    startDate: string;
    endDate: string;
  };
  metrics: {
    tasks: {
      total: number;
      completed: number;
      inProgress: number;
      todo: number;
      overdue: number;
      highPriority: number;
    };
    submissions: {
      total: number;
      pending: number;
      approved: number;
      needsRevision: number;
      averageGrade: number | null;
      gradedSubmissions: number;
    };
    meetings: {
      total: number;
      completed: number;
      scheduled: number;
      cancelled: number;
    };
  };
  comparison: {
    cohort: {
      averageProgress: number;
      averageTaskCompletion: number;
      averageGrade: number;
    };
    studentRanking: {
      progressRank: number;
      totalStudents: number;
    };
  };
}

export default function StudentDetailPage({ params }: { params: { id: string } }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth/signin');
    } else if (session?.user?.role !== 'LECTURER') {
      router.push('/dashboard');
    } else {
      fetchStudentDetail();
    }
  }, [status, session, router, params.id]);

  const fetchStudentDetail = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/lecturer/students/${params.id}`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch student details');
      }
      
      const data = await response.json();
      setStudent(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
      case 'PLANNING': return 'bg-yellow-100 text-yellow-800';
      case 'REVIEW': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (status === 'loading' || loading) {
    return (
      <LecturerLayout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </LecturerLayout>
    );
  }

  if (!session || session.user.role !== 'LECTURER') {
    return null;
  }

  if (error) {
    return (
      <LecturerLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Student</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchStudentDetail}>Try Again</Button>
          </div>
        </div>
      </LecturerLayout>
    );
  }

  if (!student) return null;

  return (
    <LecturerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{student.student.name}</h1>
            <p className="text-muted-foreground">
              {student.student.studentNumber} • {student.student.program} • Year {student.student.year}
            </p>
          </div>
        </div>

        {/* Student Overview */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Student Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Email</p>
                  <p className="font-medium">{student.student.email}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Department</p>
                  <p className="font-medium">{student.student.department}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Enrollment Date</p>
                  <p className="font-medium">
                    {new Date(student.student.enrollmentDate).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">GPA</p>
                  <p className="font-medium">
                    {student.student.gpa ? student.student.gpa.toFixed(2) : 'N/A'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5" />
                Project Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">{student.project.title}</h3>
                  <Badge className={getStatusColor(student.project.status)}>
                    {student.project.status.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground mb-4">
                  {student.project.description}
                </p>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Progress</span>
                    <span className="font-medium">{Math.round(student.project.progress)}%</span>
                  </div>
                  <Progress value={student.project.progress} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Metrics Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tasks</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{student.metrics.tasks.completed}/{student.metrics.tasks.total}</div>
              <p className="text-xs text-muted-foreground">
                {student.metrics.tasks.overdue > 0 && (
                  <span className="text-red-600">{student.metrics.tasks.overdue} overdue</span>
                )}
                {student.metrics.tasks.highPriority > 0 && (
                  <span className="text-orange-600 ml-2">{student.metrics.tasks.highPriority} high priority</span>
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Submissions</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{student.metrics.submissions.total}</div>
              <p className="text-xs text-muted-foreground">
                {student.metrics.submissions.pending > 0 && (
                  <span className="text-blue-600">{student.metrics.submissions.pending} pending</span>
                )}
                {student.metrics.submissions.averageGrade && (
                  <span className="ml-2">Avg: {student.metrics.submissions.averageGrade.toFixed(1)}%</span>
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Meetings</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{student.metrics.meetings.completed}</div>
              <p className="text-xs text-muted-foreground">
                {student.metrics.meetings.scheduled > 0 && (
                  <span className="text-green-600">{student.metrics.meetings.scheduled} scheduled</span>
                )}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ranking</CardTitle>
              <Award className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                #{student.comparison.studentRanking.progressRank}
              </div>
              <p className="text-xs text-muted-foreground">
                of {student.comparison.studentRanking.totalStudents} students
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Performance Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Performance Comparison
            </CardTitle>
            <CardDescription>
              How this student compares to their cohort
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Progress vs Cohort Average</span>
                  <span className="font-medium">
                    {Math.round(student.project.progress)}% vs {Math.round(student.comparison.cohort.averageProgress)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <Progress value={student.project.progress} className="h-2" />
                  <Progress value={student.comparison.cohort.averageProgress} className="h-2 opacity-50" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Task Completion Rate</span>
                  <span className="font-medium">
                    {Math.round((student.metrics.tasks.completed / student.metrics.tasks.total) * 100)}% vs {Math.round(student.comparison.cohort.averageTaskCompletion * 100)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <Progress value={(student.metrics.tasks.completed / student.metrics.tasks.total) * 100} className="h-2" />
                  <Progress value={student.comparison.cohort.averageTaskCompletion * 100} className="h-2 opacity-50" />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span>Average Grade</span>
                  <span className="font-medium">
                    {student.metrics.submissions.averageGrade ? 
                      `${student.metrics.submissions.averageGrade.toFixed(1)}%` : 'N/A'
                    } vs {student.comparison.cohort.averageGrade.toFixed(1)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <Progress value={student.metrics.submissions.averageGrade || 0} className="h-2" />
                  <Progress value={student.comparison.cohort.averageGrade} className="h-2 opacity-50" />
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common supervision tasks for this student
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Button className="h-16 flex-col space-y-2">
                <MessageSquare className="h-5 w-5" />
                <span>Send Message</span>
              </Button>
              <Button variant="outline" className="h-16 flex-col space-y-2">
                <Calendar className="h-5 w-5" />
                <span>Schedule Meeting</span>
              </Button>
              <Button variant="outline" className="h-16 flex-col space-y-2">
                <FileText className="h-5 w-5" />
                <span>Review Submissions</span>
              </Button>
              <Button variant="outline" className="h-16 flex-col space-y-2">
                <Target className="h-5 w-5" />
                <span>Assign Task</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </LecturerLayout>
  );
}