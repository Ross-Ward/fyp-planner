'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  BookOpen, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  Calendar,
  FileText,
  TrendingUp,
  BarChart3,
  MessageSquare
} from 'lucide-react';

interface LecturerDashboardData {
  lecturer: {
    id: string;
    name: string;
    title: string;
    department: string;
    maxStudents: number;
  };
  analytics: {
    totalStudents: number;
    activeProjects: number;
    completedProjects: number;
    pendingSubmissions: number;
    overdueTasks: number;
    supervisionCapacity: number;
  };
  studentProgress: Array<{
    id: string;
    title: string;
    student: {
      id: string;
      name: string;
      email: string;
      avatar?: string;
    };
    status: string;
    progress: number;
    totalTasks: number;
    completedTasks: number;
    pendingSubmissions: number;
    lastActivity: string;
  }>;
  upcomingMeetings: Array<{
    id: string;
    title: string;
    scheduledAt: string;
    duration: number;
  }>;
  recentSubmissions: Array<{
    id: string;
    title: string;
    student: string;
    project: string;
    submittedAt: string;
    status: string;
    hasFeedback: boolean;
  }>;
  pendingActions: {
    submissions: number;
    overdueTasks: number;
    upcomingMeetings: number;
  };
}

export function LecturerDashboard() {
  const [data, setData] = useState<LecturerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/lecturer/dashboard');
      
      if (!response.ok) {
        throw new Error('Failed to fetch dashboard data');
      }
      
      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 bg-gray-200 rounded w-20 animate-pulse"></div>
                <div className="h-4 w-4 bg-gray-200 rounded animate-pulse"></div>
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-gray-200 rounded w-16 animate-pulse mb-2"></div>
                <div className="h-3 bg-gray-200 rounded w-24 animate-pulse"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Error Loading Dashboard</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={fetchDashboardData}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'IN_PROGRESS': return 'bg-blue-100 text-blue-800';
      case 'PLANNING': return 'bg-yellow-100 text-yellow-800';
      case 'REVIEW': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getSubmissionStatusColor = (status: string) => {
    switch (status) {
      case 'SUBMITTED': return 'bg-blue-100 text-blue-800';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800';
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'NEEDS_REVISION': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-6">
        <h1 className="text-2xl font-bold mb-2">
          Welcome back, {data.lecturer.title} {data.lecturer.name}!
        </h1>
        <p className="text-blue-100">
          {data.lecturer.department} • Supervising {data.analytics.totalStudents} of {data.lecturer.maxStudents} students
        </p>
      </div>

      {/* Analytics Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Students</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.analytics.totalStudents}</div>
            <p className="text-xs text-muted-foreground">
              {data.analytics.supervisionCapacity}% capacity
            </p>
            <Progress value={data.analytics.supervisionCapacity} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.analytics.activeProjects}</div>
            <p className="text-xs text-muted-foreground">
              {data.analytics.completedProjects} completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.analytics.pendingSubmissions}</div>
            <p className="text-xs text-muted-foreground">
              Submissions awaiting feedback
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{data.analytics.overdueTasks}</div>
            <p className="text-xs text-muted-foreground">
              Require attention
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Student Progress Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Student Progress Overview
            </CardTitle>
            <CardDescription>
              Track your students' project progress and identify those needing attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.studentProgress.slice(0, 5).map((student) => (
                <div key={student.id} className="flex items-center space-x-4">
                  <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-blue-600">
                      {student.student.name.split(' ').map(n => n[0]).join('')}
                    </span>
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium leading-none">
                        {student.student.name}
                      </p>
                      <Badge className={getStatusColor(student.status)}>
                        {student.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {student.title}
                    </p>
                    <div className="flex items-center space-x-2">
                      <Progress value={student.progress} className="flex-1" />
                      <span className="text-xs text-muted-foreground">
                        {Math.round(student.progress)}%
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                      <span>{student.completedTasks}/{student.totalTasks} tasks</span>
                      {student.pendingSubmissions > 0 && (
                        <span className="text-blue-600">
                          {student.pendingSubmissions} pending
                        </span>
                      )}
                      <span>
                        Updated recently
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            {data.studentProgress.length > 5 && (
              <Button variant="outline" className="w-full mt-4">
                View All Students ({data.studentProgress.length})
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Pending Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Pending Actions
            </CardTitle>
            <CardDescription>
              Items requiring your immediate attention
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {data.pendingActions.submissions > 0 && (
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <FileText className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="font-medium">Review Submissions</p>
                      <p className="text-sm text-muted-foreground">
                        {data.pendingActions.submissions} submissions awaiting feedback
                      </p>
                    </div>
                  </div>
                  <Button size="sm">Review</Button>
                </div>
              )}

              {data.pendingActions.overdueTasks > 0 && (
                <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    <div>
                      <p className="font-medium">Overdue Tasks</p>
                      <p className="text-sm text-muted-foreground">
                        {data.pendingActions.overdueTasks} tasks past due date
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline">Check</Button>
                </div>
              )}

              {data.pendingActions.upcomingMeetings > 0 && (
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <Calendar className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium">Upcoming Meetings</p>
                      <p className="text-sm text-muted-foreground">
                        {data.pendingActions.upcomingMeetings} meetings scheduled
                      </p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline">View</Button>
                </div>
              )}

              {data.pendingActions.submissions === 0 && 
               data.pendingActions.overdueTasks === 0 && 
               data.pendingActions.upcomingMeetings === 0 && (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <p className="text-muted-foreground">All caught up! No pending actions.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Submissions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Recent Submissions
          </CardTitle>
          <CardDescription>
            Latest submissions from your students
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.recentSubmissions.length > 0 ? (
              data.recentSubmissions.map((submission) => (
                <div key={submission.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <p className="font-medium">{submission.title}</p>
                      <Badge className={getSubmissionStatusColor(submission.status)}>
                        {submission.status.replace('_', ' ')}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {submission.student} • {submission.project}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Submitted recently
                    </p>
                  </div>
                  <div className="flex items-center space-x-2">
                    {submission.hasFeedback ? (
                      <Badge variant="outline" className="text-green-600">
                        <MessageSquare className="h-3 w-3 mr-1" />
                        Reviewed
                      </Badge>
                    ) : (
                      <Button size="sm">Review</Button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-muted-foreground">No recent submissions</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Frequently used supervision tools
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Button className="h-20 flex-col space-y-2" onClick={() => window.location.href = '/dashboard/students'}>
              <Users className="h-6 w-6" />
              <span>Manage Students</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <FileText className="h-6 w-6" />
              <span>Grade Submissions</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <Calendar className="h-6 w-6" />
              <span>Schedule Meeting</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col space-y-2">
              <BarChart3 className="h-6 w-6" />
              <span>View Analytics</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}