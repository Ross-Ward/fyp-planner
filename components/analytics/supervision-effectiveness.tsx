'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import {
  Users,
  TrendingUp,
  Clock,
  MessageSquare,
  Calendar,
  Award,
  Target,
  BookOpen,
  Brain,
  AlertTriangle,
  CheckCircle,
  Star,
  BarChart3
} from 'lucide-react';

interface SupervisionEffectivenessProps {
  lecturerId?: string;
}

interface SupervisionData {
  overview: {
    totalStudents: number;
    activeSupervisions: number;
    averageSupervisionLoad: number;
    supervisionCapacity: number;
    effectivenessScore: number;
    improvementTrend: 'improving' | 'declining' | 'stable';
  };
  workloadAnalysis: {
    currentLoad: number;
    optimalLoad: number;
    loadDistribution: Array<{
      category: string;
      hours: number;
      percentage: number;
    }>;
    timeAllocation: Array<{
      activity: string;
      hoursPerWeek: number;
      efficiency: number;
    }>;
    burnoutRisk: {
      level: 'low' | 'medium' | 'high' | 'critical';
      score: number;
      factors: string[];
    };
  };
  studentOutcomes: {
    correlationAnalysis: Array<{
      supervisionMetric: string;
      outcomeMetric: string;
      correlation: number;
      significance: number;
    }>;
    outcomeDistribution: Array<{
      outcome: string;
      count: number;
      percentage: number;
      benchmarkComparison: number;
    }>;
    progressTracking: Array<{
      studentId: string;
      studentName: string;
      initialScore: number;
      currentScore: number;
      improvement: number;
      supervisionHours: number;
    }>;
  };
  feedbackEffectiveness: {
    feedbackMetrics: {
      averageResponseTime: number;
      feedbackFrequency: number;
      feedbackQuality: number;
      studentSatisfaction: number;
    };
    feedbackImpact: Array<{
      feedbackType: string;
      impactScore: number;
      usageFrequency: number;
      studentResponse: number;
    }>;
    improvementTracking: Array<{
      week: number;
      feedbackGiven: number;
      studentImprovement: number;
      responseTime: number;
    }>;
  };
  supervisionQuality: {
    qualityMetrics: {
      meetingFrequency: number;
      meetingDuration: number;
      preparationTime: number;
      followUpRate: number;
    };
    studentEngagement: Array<{
      studentId: string;
      engagementScore: number;
      meetingAttendance: number;
      responseRate: number;
      initiativeLevel: number;
    }>;
    supervisionStyles: Array<{
      style: string;
      usage: number;
      effectiveness: number;
      studentPreference: number;
    }>;
  };
  peerComparison: {
    benchmarkMetrics: Array<{
      metric: string;
      yourScore: number;
      departmentAverage: number;
      topQuartile: number;
      ranking: number;
    }>;
    bestPractices: Array<{
      practice: string;
      description: string;
      adoptionRate: number;
      effectivenessRating: number;
      yourAdoption: boolean;
    }>;
  };
  recommendations: Array<{
    category: 'workload' | 'feedback' | 'quality' | 'outcomes';
    priority: 'high' | 'medium' | 'low';
    title: string;
    description: string;
    expectedImpact: number;
    timeToImplement: string;
    resources: string[];
    evidence: string;
  }>;
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'];

export function SupervisionEffectiveness({ lecturerId }: SupervisionEffectivenessProps) {
  const [supervisionData, setSupervisionData] = useState<SupervisionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedTimeframe, setSelectedTimeframe] = useState('semester');
  const [selectedView, setSelectedView] = useState('overview');

  useEffect(() => {
    fetchSupervisionData();
  }, [lecturerId, selectedTimeframe]);

  const fetchSupervisionData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        timeframe: selectedTimeframe,
        ...(lecturerId && { lecturerId })
      });
      
      const response = await fetch(`/api/analytics/supervision-effectiveness?${params}`);
      if (response.ok) {
        const data = await response.json();
        setSupervisionData(data);
      }
    } catch (error) {
      console.error('Failed to fetch supervision effectiveness data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getEffectivenessColor = (score: number) => {
    if (score >= 85) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 70) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 55) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getBurnoutRiskColor = (level: string) => {
    switch (level) {
      case 'low': return 'text-green-600 bg-green-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'critical': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'improving': return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'declining': return <TrendingUp className="h-4 w-4 text-red-500 rotate-180" />;
      default: return <div className="h-4 w-4 bg-gray-300 rounded-full" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!supervisionData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No supervision effectiveness data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Users className="h-6 w-6" />
            Supervision Effectiveness Analytics
          </h2>
          <p className="text-gray-600">Analyze and optimize your supervision approach</p>
        </div>
        
        <div className="flex gap-2">
          <Select value={selectedTimeframe} onValueChange={setSelectedTimeframe}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="month">This Month</SelectItem>
              <SelectItem value="semester">This Semester</SelectItem>
              <SelectItem value="year">This Year</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className={`border-2 ${getEffectivenessColor(supervisionData.overview.effectivenessScore)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Award className="h-4 w-4" />
              Effectiveness Score
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{supervisionData.overview.effectivenessScore}</div>
            <div className="flex items-center gap-2 mt-2">
              {getTrendIcon(supervisionData.overview.improvementTrend)}
              <span className="text-xs capitalize">{supervisionData.overview.improvementTrend}</span>
            </div>
            <Progress value={supervisionData.overview.effectivenessScore} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Users className="h-4 w-4" />
              Active Supervisions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{supervisionData.overview.activeSupervisions}</div>
            <p className="text-xs text-gray-600">
              of {supervisionData.overview.totalStudents} total students
            </p>
            <Progress 
              value={(supervisionData.overview.activeSupervisions / supervisionData.overview.totalStudents) * 100} 
              className="mt-2" 
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Target className="h-4 w-4" />
              Supervision Load
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{supervisionData.overview.averageSupervisionLoad}%</div>
            <p className="text-xs text-gray-600">
              of {supervisionData.overview.supervisionCapacity} capacity
            </p>
            <Progress value={supervisionData.overview.averageSupervisionLoad} className="mt-2" />
          </CardContent>
        </Card>

        <Card className={`border ${getBurnoutRiskColor(supervisionData.workloadAnalysis.burnoutRisk.level)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              Burnout Risk
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold capitalize">
              {supervisionData.workloadAnalysis.burnoutRisk.level}
            </div>
            <p className="text-xs text-gray-600">
              Risk Score: {supervisionData.workloadAnalysis.burnoutRisk.score}
            </p>
            <Progress value={supervisionData.workloadAnalysis.burnoutRisk.score} className="mt-2" />
          </CardContent>
        </Card>
      </div>

      {/* Detailed Analytics Tabs */}
      <Tabs value={selectedView} onValueChange={setSelectedView} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="workload">Workload</TabsTrigger>
          <TabsTrigger value="outcomes">Outcomes</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="quality">Quality</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Supervision Effectiveness Radar */}
            <Card>
              <CardHeader>
                <CardTitle>Supervision Effectiveness Profile</CardTitle>
                <CardDescription>
                  Your performance across key supervision dimensions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RadarChart data={[
                    { metric: 'Student Outcomes', score: 85 },
                    { metric: 'Feedback Quality', score: supervisionData.feedbackEffectiveness.feedbackMetrics.feedbackQuality },
                    { metric: 'Meeting Effectiveness', score: supervisionData.supervisionQuality.qualityMetrics.meetingFrequency * 10 },
                    { metric: 'Workload Management', score: 100 - supervisionData.workloadAnalysis.burnoutRisk.score },
                    { metric: 'Student Engagement', score: 78 },
                    { metric: 'Response Time', score: Math.max(0, 100 - supervisionData.feedbackEffectiveness.feedbackMetrics.averageResponseTime) }
                  ]}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="metric" />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} />
                    <Radar 
                      name="Your Performance" 
                      dataKey="score" 
                      stroke="#8884d8" 
                      fill="#8884d8" 
                      fillOpacity={0.3} 
                    />
                    <Tooltip />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Peer Comparison */}
            <Card>
              <CardHeader>
                <CardTitle>Department Benchmarking</CardTitle>
                <CardDescription>
                  How you compare to department colleagues
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {supervisionData.peerComparison.benchmarkMetrics.map((metric, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{metric.metric}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm">#{metric.ranking}</span>
                          <Badge variant={metric.yourScore > metric.departmentAverage ? 'default' : 'secondary'}>
                            {metric.yourScore > metric.departmentAverage ? 'Above Avg' : 'Below Avg'}
                          </Badge>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-600">
                          <span>You: {metric.yourScore}</span>
                          <span>Dept Avg: {metric.departmentAverage}</span>
                          <span>Top 25%: {metric.topQuartile}</span>
                        </div>
                        <Progress value={(metric.yourScore / metric.topQuartile) * 100} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="workload" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Workload Distribution */}
            <Card>
              <CardHeader>
                <CardTitle>Time Allocation</CardTitle>
                <CardDescription>
                  How you spend your supervision time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={supervisionData.workloadAnalysis.loadDistribution}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="percentage"
                      label={({ category, percentage }) => `${category}: ${percentage}%`}
                    >
                      {supervisionData.workloadAnalysis.loadDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Activity Efficiency */}
            <Card>
              <CardHeader>
                <CardTitle>Activity Efficiency Analysis</CardTitle>
                <CardDescription>
                  Time spent vs effectiveness for different activities
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {supervisionData.workloadAnalysis.timeAllocation.map((activity, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{activity.activity}</span>
                        <div className="text-right">
                          <div className="text-sm font-semibold">{activity.hoursPerWeek}h/week</div>
                          <div className="text-xs text-gray-600">{activity.efficiency}% efficient</div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <div className="text-xs text-gray-500">Time Investment</div>
                          <Progress value={(activity.hoursPerWeek / 20) * 100} />
                        </div>
                        <div>
                          <div className="text-xs text-gray-500">Efficiency</div>
                          <Progress value={activity.efficiency} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Burnout Risk Factors */}
          <Card>
            <CardHeader>
              <CardTitle>Burnout Risk Analysis</CardTitle>
              <CardDescription>
                Factors contributing to your current burnout risk level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className={`p-4 rounded-lg border-2 ${getBurnoutRiskColor(supervisionData.workloadAnalysis.burnoutRisk.level)}`}>
                  <div className="text-center">
                    <div className="text-2xl font-bold capitalize">
                      {supervisionData.workloadAnalysis.burnoutRisk.level} Risk
                    </div>
                    <div className="text-sm">
                      Score: {supervisionData.workloadAnalysis.burnoutRisk.score}/100
                    </div>
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Contributing Factors:</h4>
                  <ul className="space-y-1">
                    {supervisionData.workloadAnalysis.burnoutRisk.factors.map((factor, index) => (
                      <li key={index} className="text-sm flex items-center gap-2">
                        <AlertTriangle className="h-3 w-3 text-orange-500" />
                        {factor}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="outcomes" className="space-y-4">
          {/* Student Progress Tracking */}
          <Card>
            <CardHeader>
              <CardTitle>Student Progress Under Your Supervision</CardTitle>
              <CardDescription>
                Individual student improvement and supervision correlation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <ScatterChart data={supervisionData.studentOutcomes.progressTracking}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="supervisionHours" 
                    name="Supervision Hours"
                    label={{ value: 'Supervision Hours', position: 'insideBottom', offset: -5 }}
                  />
                  <YAxis 
                    dataKey="improvement" 
                    name="Improvement"
                    label={{ value: 'Improvement Score', angle: -90, position: 'insideLeft' }}
                  />
                  <Tooltip 
                    cursor={{ strokeDasharray: '3 3' }}
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-white p-3 border rounded shadow">
                            <p className="font-medium">{data.studentName}</p>
                            <p>Supervision Hours: {data.supervisionHours}</p>
                            <p>Improvement: {data.improvement}%</p>
                            <p>Initial Score: {data.initialScore}</p>
                            <p>Current Score: {data.currentScore}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Scatter dataKey="improvement" fill="#8884d8" />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Outcome Distribution */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Student Outcome Distribution</CardTitle>
                <CardDescription>
                  Distribution of student outcomes under your supervision
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={supervisionData.studentOutcomes.outcomeDistribution}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="outcome" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="percentage" fill="#8884d8" />
                    <Bar dataKey="benchmarkComparison" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Correlation Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Supervision-Outcome Correlations</CardTitle>
                <CardDescription>
                  Which supervision practices correlate with better outcomes
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {supervisionData.studentOutcomes.correlationAnalysis.map((correlation, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{correlation.supervisionMetric}</span>
                        <Badge variant={correlation.correlation > 0.5 ? 'default' : 'secondary'}>
                          r = {correlation.correlation.toFixed(2)}
                        </Badge>
                      </div>
                      <div className="space-y-1">
                        <div className="text-xs text-gray-600">
                          Impact on {correlation.outcomeMetric}
                        </div>
                        <Progress value={Math.abs(correlation.correlation) * 100} />
                        <div className="text-xs text-gray-500">
                          Significance: {(correlation.significance * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback" className="space-y-4">
          {/* Feedback Metrics Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Response Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.feedbackEffectiveness.feedbackMetrics.averageResponseTime}h
                </div>
                <p className="text-xs text-gray-600">Average response time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Feedback Frequency</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.feedbackEffectiveness.feedbackMetrics.feedbackFrequency}
                </div>
                <p className="text-xs text-gray-600">Per week average</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Quality Score</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.feedbackEffectiveness.feedbackMetrics.feedbackQuality}
                </div>
                <Progress value={supervisionData.feedbackEffectiveness.feedbackMetrics.feedbackQuality} className="mt-2" />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Student Satisfaction</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.feedbackEffectiveness.feedbackMetrics.studentSatisfaction}%
                </div>
                <Progress value={supervisionData.feedbackEffectiveness.feedbackMetrics.studentSatisfaction} className="mt-2" />
              </CardContent>
            </Card>
          </div>

          {/* Feedback Impact Analysis */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Feedback Type Effectiveness</CardTitle>
                <CardDescription>
                  Impact of different feedback approaches
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {supervisionData.feedbackEffectiveness.feedbackImpact.map((feedback, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm font-medium">{feedback.feedbackType}</span>
                        <Badge variant="outline">
                          Impact: {feedback.impactScore}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <div className="text-gray-500">Usage</div>
                          <Progress value={feedback.usageFrequency} />
                        </div>
                        <div>
                          <div className="text-gray-500">Impact</div>
                          <Progress value={feedback.impactScore} />
                        </div>
                        <div>
                          <div className="text-gray-500">Response</div>
                          <Progress value={feedback.studentResponse} />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Feedback Improvement Trends</CardTitle>
                <CardDescription>
                  Weekly feedback effectiveness over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={supervisionData.feedbackEffectiveness.improvementTracking}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="week" />
                    <YAxis />
                    <Tooltip />
                    <Line 
                      type="monotone" 
                      dataKey="studentImprovement" 
                      stroke="#8884d8" 
                      name="Student Improvement"
                    />
                    <Line 
                      type="monotone" 
                      dataKey="responseTime" 
                      stroke="#82ca9d" 
                      name="Response Time"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="quality" className="space-y-4">
          {/* Quality Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Meeting Frequency</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.supervisionQuality.qualityMetrics.meetingFrequency}
                </div>
                <p className="text-xs text-gray-600">Per month average</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.supervisionQuality.qualityMetrics.meetingDuration}min
                </div>
                <p className="text-xs text-gray-600">Per meeting</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Preparation Time</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.supervisionQuality.qualityMetrics.preparationTime}min
                </div>
                <p className="text-xs text-gray-600">Per meeting prep</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Follow-up Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {supervisionData.supervisionQuality.qualityMetrics.followUpRate}%
                </div>
                <Progress value={supervisionData.supervisionQuality.qualityMetrics.followUpRate} className="mt-2" />
              </CardContent>
            </Card>
          </div>

          {/* Student Engagement Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Individual Student Engagement</CardTitle>
              <CardDescription>
                Engagement levels of students under your supervision
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {supervisionData.supervisionQuality.studentEngagement.map((student, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="font-medium">Student {student.studentId.slice(-6)}</h4>
                      <Badge variant={student.engagementScore > 75 ? 'default' : 'secondary'}>
                        {student.engagementScore} Engagement Score
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Meeting Attendance</div>
                        <Progress value={student.meetingAttendance} />
                        <div className="text-xs text-gray-600 mt-1">{student.meetingAttendance}%</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Response Rate</div>
                        <Progress value={student.responseRate} />
                        <div className="text-xs text-gray-600 mt-1">{student.responseRate}%</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-500 mb-1">Initiative Level</div>
                        <Progress value={student.initiativeLevel} />
                        <div className="text-xs text-gray-600 mt-1">{student.initiativeLevel}%</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Supervision Styles */}
          <Card>
            <CardHeader>
              <CardTitle>Supervision Style Analysis</CardTitle>
              <CardDescription>
                Effectiveness of different supervision approaches you use
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {supervisionData.supervisionQuality.supervisionStyles.map((style, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{style.style}</span>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {style.effectiveness}% effective
                        </Badge>
                        <Badge variant={style.studentPreference > 70 ? 'default' : 'secondary'}>
                          {style.studentPreference}% preferred
                        </Badge>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <div className="text-xs text-gray-500">Usage</div>
                        <Progress value={style.usage} />
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Effectiveness</div>
                        <Progress value={style.effectiveness} />
                      </div>
                      <div>
                        <div className="text-xs text-gray-500">Student Preference</div>
                        <Progress value={style.studentPreference} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Personalized Recommendations</CardTitle>
          <CardDescription>
            Evidence-based suggestions to improve your supervision effectiveness
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {supervisionData.recommendations.map((rec, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {rec.category === 'workload' && <Clock className="h-4 w-4 text-blue-500" />}
                    {rec.category === 'feedback' && <MessageSquare className="h-4 w-4 text-green-500" />}
                    {rec.category === 'quality' && <Star className="h-4 w-4 text-yellow-500" />}
                    {rec.category === 'outcomes' && <Target className="h-4 w-4 text-purple-500" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{rec.title}</h4>
                      <div className="flex items-center gap-2">
                        <Badge variant={
                          rec.priority === 'high' ? 'destructive' :
                          rec.priority === 'medium' ? 'secondary' : 'outline'
                        }>
                          {rec.priority} priority
                        </Badge>
                        <Badge variant="outline">
                          {rec.expectedImpact}% impact
                        </Badge>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mb-3">{rec.description}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-500">Time to Implement:</span>
                        <div className="font-medium">{rec.timeToImplement}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Resources Needed:</span>
                        <div className="font-medium">{rec.resources.join(', ')}</div>
                      </div>
                      <div>
                        <span className="text-gray-500">Evidence:</span>
                        <div className="font-medium">{rec.evidence}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}