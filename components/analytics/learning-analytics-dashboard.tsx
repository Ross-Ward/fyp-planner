'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  Clock,
  Target,
  BookOpen,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Info,
  Lightbulb,
  Brain,
  BarChart3,
  Grid3X3
} from 'lucide-react';
import { PredictiveAnalytics } from './predictive-analytics';
import { PerformanceComparison } from './performance-comparison';
import { CustomizableDashboard } from './customizable-dashboard';
import { EngagementMetrics } from './engagement-metrics';

interface LearningAnalyticsProps {
  userId?: string;
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

interface AnalyticsData {
  engagement: {
    totalEvents: number;
    eventBreakdown: Array<{ event: string; count: number }>;
    dailyActivity: Array<{ date: string; count: number }>;
  };
  timeOnTask: {
    totalMinutes: number;
    averageSessionMinutes: number;
    sessionCount: number;
  };
  progress: {
    taskCompletion: number;
    submissionRate: number;
    averageGrade: number;
    totalProjects: number;
    activeProjects: number;
  };
  performance: {
    weekly: Array<{ week: number; count: number }>;
    productivity: number;
  };
  insights: Array<{
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'error' | 'success';
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

export function LearningAnalyticsDashboard({ userId, userRole }: LearningAnalyticsProps) {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeframe, setTimeframe] = useState('30d');
  const [selectedStudent, setSelectedStudent] = useState<string>('');
  const [students, setStudents] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    fetchAnalyticsData();
    if (userRole === 'LECTURER') {
      fetchStudents();
    }
  }, [timeframe, selectedStudent]);

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        timeframe,
        ...(selectedStudent && { studentId: selectedStudent })
      });
      
      const response = await fetch(`/api/analytics/learning?${params}`);
      if (response.ok) {
        const data = await response.json();
        setAnalyticsData(data);
      }
    } catch (error) {
      console.error('Failed to fetch analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await fetch('/api/lecturer/students');
      if (response.ok) {
        const data = await response.json();
        setStudents(data.students || []);
      }
    } catch (error) {
      console.error('Failed to fetch students:', error);
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'error': return 'destructive';
      case 'warning': return 'secondary';
      case 'success': return 'default';
      default: return 'outline';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error': return <AlertTriangle className="h-4 w-4" />;
      case 'warning': return <Info className="h-4 w-4" />;
      case 'success': return <CheckCircle className="h-4 w-4" />;
      default: return <Lightbulb className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No analytics data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Learning Analytics Dashboard</h1>
          <p className="text-gray-600">Track engagement, progress, and performance metrics</p>
        </div>
        
        <div className="flex gap-2">
          {userRole === 'LECTURER' && (
            <Select value={selectedStudent} onValueChange={setSelectedStudent}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select student" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Students</SelectItem>
                {students.map(student => (
                  <SelectItem key={student.id} value={student.id}>
                    {student.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <Select value={timeframe} onValueChange={setTimeframe}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7d">7 days</SelectItem>
              <SelectItem value="30d">30 days</SelectItem>
              <SelectItem value="90d">90 days</SelectItem>
              <SelectItem value="1y">1 year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Engagement</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.engagement.totalEvents}</div>
            <p className="text-xs text-muted-foreground">
              Events in {timeframe}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Time on Task</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(analyticsData.timeOnTask.totalMinutes / 60)}h
            </div>
            <p className="text-xs text-muted-foreground">
              Avg: {Math.round(analyticsData.timeOnTask.averageSessionMinutes)}min/session
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Task Completion</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {Math.round(analyticsData.progress.taskCompletion)}%
            </div>
            <Progress value={analyticsData.progress.taskCompletion} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Productivity Score</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.performance.productivity}</div>
            <Progress value={analyticsData.performance.productivity} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Insights Section */}
      {analyticsData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5" />
              AI-Powered Insights
            </CardTitle>
            <CardDescription>
              Personalized recommendations based on your activity patterns
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {analyticsData.insights.map((insight, index) => (
                <div key={index} className="flex items-start gap-3 p-3 rounded-lg border">
                  <div className="flex-shrink-0 mt-0.5">
                    {getSeverityIcon(insight.severity)}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm">{insight.message}</p>
                    <Badge variant={getSeverityColor(insight.severity)} className="mt-1">
                      {insight.type}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Analytics Tabs */}
      <Tabs defaultValue="dashboard" className="space-y-4">
        <TabsList>
          <TabsTrigger value="dashboard">
            <Grid3X3 className="h-4 w-4 mr-2" />
            Dashboard
          </TabsTrigger>
          <TabsTrigger value="engagement">
            <TrendingUp className="h-4 w-4 mr-2" />
            Engagement
          </TabsTrigger>
          <TabsTrigger value="progress">
            <Target className="h-4 w-4 mr-2" />
            Progress
          </TabsTrigger>
          <TabsTrigger value="performance">
            <BookOpen className="h-4 w-4 mr-2" />
            Performance
          </TabsTrigger>
          <TabsTrigger value="predictive">
            <Brain className="h-4 w-4 mr-2" />
            Predictive
          </TabsTrigger>
          <TabsTrigger value="comparison">
            <BarChart3 className="h-4 w-4 mr-2" />
            Comparison
          </TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard" className="space-y-4">
          <CustomizableDashboard userId={userId} userRole={userRole} />
        </TabsContent>

        <TabsContent value="engagement" className="space-y-4">
          <EngagementMetrics userId={userId} timeframe={timeframe} />
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Project Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Task Completion</span>
                    <span>{Math.round(analyticsData.progress.taskCompletion)}%</span>
                  </div>
                  <Progress value={analyticsData.progress.taskCompletion} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Submission Rate</span>
                    <span>{Math.round(analyticsData.progress.submissionRate)}%</span>
                  </div>
                  <Progress value={analyticsData.progress.submissionRate} />
                </div>
                
                {analyticsData.progress.averageGrade > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Average Grade</span>
                      <span>{analyticsData.progress.averageGrade.toFixed(1)}</span>
                    </div>
                    <Progress value={analyticsData.progress.averageGrade} />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Project Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Projects</span>
                  <span className="text-2xl font-bold">{analyticsData.progress.totalProjects}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Active Projects</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {analyticsData.progress.activeProjects}
                  </span>
                </div>
                
                <div className="pt-2 border-t">
                  <div className="text-xs text-gray-500">
                    {analyticsData.progress.activeProjects > 0 
                      ? `${analyticsData.progress.activeProjects} project${analyticsData.progress.activeProjects > 1 ? 's' : ''} in progress`
                      : 'No active projects'
                    }
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Time Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Sessions</span>
                  <span className="text-2xl font-bold">{analyticsData.timeOnTask.sessionCount}</span>
                </div>
                
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Avg Session</span>
                  <span className="text-lg font-semibold">
                    {Math.round(analyticsData.timeOnTask.averageSessionMinutes)}min
                  </span>
                </div>
                
                <div className="pt-2 border-t">
                  <div className="text-xs text-gray-500">
                    Total: {Math.round(analyticsData.timeOnTask.totalMinutes / 60)}h {Math.round(analyticsData.timeOnTask.totalMinutes % 60)}min
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="performance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Performance Trends</CardTitle>
              <CardDescription>Weekly activity and productivity trends</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={analyticsData.performance.weekly}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="count" 
                    stroke="#8884d8" 
                    strokeWidth={2}
                    dot={{ fill: '#8884d8' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comparison" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Benchmarking</CardTitle>
              <CardDescription>Compare your performance with anonymized peer data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-gray-500">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Benchmarking data will be available once more students join the platform</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}