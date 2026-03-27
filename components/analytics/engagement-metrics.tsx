'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  HeatMap
} from 'recharts';
import {
  Activity,
  Clock,
  Target,
  TrendingUp,
  Calendar,
  Zap,
  Focus,
  Award
} from 'lucide-react';

interface EngagementMetricsProps {
  userId?: string;
  timeframe?: string;
}

interface EngagementData {
  overview: {
    totalEvents: number;
    uniqueSessions: number;
    averageSessionDuration: number;
    engagementScore: number;
    timeframe: {
      start: string;
      end: string;
    };
  };
  sessions: {
    uniqueSessions: number;
    totalDuration: number;
    averageDuration: number;
    longestSession: number;
    shortestSession: number;
    sessionsPerDay: Array<{ date: string; count: number }>;
    sessionDistribution: {
      short: { count: number; percentage: number };
      medium: { count: number; percentage: number };
      long: { count: number; percentage: number };
    };
  };
  activity: {
    hourly: Array<{ hour: number; count: number }>;
    daily: Array<{ day: string; count: number }>;
    calendar: Array<{ date: string; count: number }>;
    peaks: {
      hour: number;
      day: string;
    };
  };
  features: {
    features: Array<{ feature: string; count: number; percentage: number }>;
    mostUsed: string;
    leastUsed: string;
    diversity: number;
  };
  timeOnTask: {
    totalMinutes: number;
    averageTaskMinutes: number;
    taskBreakdown: Array<{ taskId: string; timeMinutes: number; eventCount: number }>;
    focusScore: number;
  };
  productivity: {
    tasksCompleted: number;
    submissions: number;
    meetingsAttended: number;
    tasksPerDay: number;
    submissionsPerWeek: number;
    productivityScore: number;
  };
  insights: Array<{
    type: string;
    message: string;
    severity: 'info' | 'warning' | 'error' | 'success';
    recommendation?: string;
  }>;
}

export function EngagementMetrics({ userId, timeframe = '30d' }: EngagementMetricsProps) {
  const [engagementData, setEngagementData] = useState<EngagementData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEngagementData();
  }, [userId, timeframe]);

  const fetchEngagementData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        timeframe,
        ...(userId && { studentId: userId })
      });
      
      const response = await fetch(`/api/analytics/engagement?${params}`);
      if (response.ok) {
        const data = await response.json();
        setEngagementData(data);
      }
    } catch (error) {
      console.error('Failed to fetch engagement data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEngagementLevel = (score: number) => {
    if (score >= 80) return { level: 'Excellent', color: 'bg-green-500', textColor: 'text-green-700' };
    if (score >= 60) return { level: 'Good', color: 'bg-blue-500', textColor: 'text-blue-700' };
    if (score >= 40) return { level: 'Moderate', color: 'bg-yellow-500', textColor: 'text-yellow-700' };
    return { level: 'Low', color: 'bg-red-500', textColor: 'text-red-700' };
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getHourLabel = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour < 12) return `${hour} AM`;
    if (hour === 12) return '12 PM';
    return `${hour - 12} PM`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!engagementData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No engagement data available</p>
      </div>
    );
  }

  const engagementLevel = getEngagementLevel(engagementData.overview.engagementScore);

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Engagement Score</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{engagementData.overview.engagementScore}</div>
            <div className="flex items-center gap-2 mt-2">
              <div className={`w-2 h-2 rounded-full ${engagementLevel.color}`}></div>
              <span className={`text-xs ${engagementLevel.textColor}`}>
                {engagementLevel.level}
              </span>
            </div>
            <Progress value={engagementData.overview.engagementScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Sessions</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{engagementData.overview.uniqueSessions}</div>
            <p className="text-xs text-muted-foreground">
              Avg: {formatDuration(engagementData.overview.averageSessionDuration)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Focus Score</CardTitle>
            <Focus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{Math.round(engagementData.timeOnTask.focusScore)}</div>
            <Progress value={engagementData.timeOnTask.focusScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Productivity</CardTitle>
            <Zap className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{engagementData.productivity.productivityScore}</div>
            <p className="text-xs text-muted-foreground">
              {engagementData.productivity.tasksCompleted} tasks completed
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      {engagementData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Engagement Insights</CardTitle>
            <CardDescription>Personalized recommendations to improve your engagement</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {engagementData.insights.map((insight, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Badge variant={insight.severity === 'success' ? 'default' : 'secondary'}>
                      {insight.type}
                    </Badge>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{insight.message}</p>
                      {insight.recommendation && (
                        <p className="text-xs text-gray-600 mt-1">{insight.recommendation}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Detailed Analytics */}
      <Tabs defaultValue="patterns" className="space-y-4">
        <TabsList>
          <TabsTrigger value="patterns">Activity Patterns</TabsTrigger>
          <TabsTrigger value="sessions">Session Analysis</TabsTrigger>
          <TabsTrigger value="features">Feature Usage</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
        </TabsList>

        <TabsContent value="patterns" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Hourly Activity Pattern</CardTitle>
                <CardDescription>
                  Peak activity: {getHourLabel(engagementData.activity.peaks.hour)}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={engagementData.activity.hourly}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="hour" 
                      tickFormatter={getHourLabel}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(hour) => getHourLabel(hour as number)}
                    />
                    <Bar dataKey="count" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Daily Activity Pattern</CardTitle>
                <CardDescription>
                  Most active day: {engagementData.activity.peaks.day}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={engagementData.activity.daily}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="day" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Activity Calendar</CardTitle>
              <CardDescription>Daily activity over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={engagementData.activity.calendar}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Session Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Sessions</span>
                  <span className="font-semibold">{engagementData.sessions.uniqueSessions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Time</span>
                  <span className="font-semibold">{formatDuration(engagementData.sessions.totalDuration)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Average Session</span>
                  <span className="font-semibold">{formatDuration(engagementData.sessions.averageDuration)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Longest Session</span>
                  <span className="font-semibold">{formatDuration(engagementData.sessions.longestSession)}</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Session Distribution</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Short (&lt;10min)</span>
                    <span>{engagementData.sessions.sessionDistribution.short.count}</span>
                  </div>
                  <Progress value={engagementData.sessions.sessionDistribution.short.percentage} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Medium (10-30min)</span>
                    <span>{engagementData.sessions.sessionDistribution.medium.count}</span>
                  </div>
                  <Progress value={engagementData.sessions.sessionDistribution.medium.percentage} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Long (&gt;30min)</span>
                    <span>{engagementData.sessions.sessionDistribution.long.count}</span>
                  </div>
                  <Progress value={engagementData.sessions.sessionDistribution.long.percentage} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Sessions Per Day</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={engagementData.sessions.sessionsPerDay}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="count" stroke="#8884d8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="features" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Feature Usage</CardTitle>
                <CardDescription>
                  Most used: {engagementData.features.mostUsed}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {engagementData.features.features.slice(0, 8).map((feature, index) => (
                    <div key={index} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{feature.feature}</span>
                        <span>{feature.count} ({feature.percentage.toFixed(1)}%)</span>
                      </div>
                      <Progress value={feature.percentage} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Usage Diversity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">
                    {engagementData.features.diversity}
                  </div>
                  <p className="text-sm text-gray-600">Different features used</p>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Feature Diversity</span>
                    <span>{Math.round((engagementData.features.diversity / 15) * 100)}%</span>
                  </div>
                  <Progress value={(engagementData.features.diversity / 15) * 100} />
                  <p className="text-xs text-gray-500">
                    Using {engagementData.features.diversity} out of 15+ available features
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>Task Performance</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{engagementData.productivity.tasksCompleted}</div>
                  <p className="text-sm text-gray-600">Tasks completed</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-blue-600">
                    {engagementData.productivity.tasksPerDay.toFixed(1)}
                  </div>
                  <p className="text-xs text-gray-500">Tasks per day</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Submission Activity</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{engagementData.productivity.submissions}</div>
                  <p className="text-sm text-gray-600">Submissions made</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-green-600">
                    {engagementData.productivity.submissionsPerWeek.toFixed(1)}
                  </div>
                  <p className="text-xs text-gray-500">Submissions per week</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Meeting Engagement</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{engagementData.productivity.meetingsAttended}</div>
                  <p className="text-sm text-gray-600">Meetings attended</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-semibold text-purple-600">
                    {engagementData.productivity.productivityScore}
                  </div>
                  <p className="text-xs text-gray-500">Overall productivity score</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Time on Task Breakdown</CardTitle>
              <CardDescription>Time spent on different tasks</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {engagementData.timeOnTask.taskBreakdown.slice(0, 5).map((task, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded">
                    <div>
                      <span className="text-sm font-medium">Task {task.taskId.slice(-8)}</span>
                      <p className="text-xs text-gray-500">{task.eventCount} events</p>
                    </div>
                    <div className="text-right">
                      <span className="text-sm font-semibold">{formatDuration(task.timeMinutes)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}