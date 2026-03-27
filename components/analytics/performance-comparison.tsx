'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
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
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ScatterChart,
  Scatter,
  ReferenceLine
} from 'recharts';
import {
  Users,
  TrendingUp,
  Award,
  Target,
  BarChart3,
  PieChart,
  Activity,
  Clock
} from 'lucide-react';

interface PerformanceComparisonProps {
  userId?: string;
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

interface ComparisonData {
  userPerformance: {
    overallScore: number;
    rank: number;
    percentile: number;
    totalStudents: number;
    metrics: {
      taskCompletion: number;
      submissionQuality: number;
      engagement: number;
      timeManagement: number;
      collaboration: number;
    };
  };
  cohortAnalysis: {
    averageScores: {
      taskCompletion: number;
      submissionQuality: number;
      engagement: number;
      timeManagement: number;
      collaboration: number;
    };
    distribution: Array<{
      scoreRange: string;
      count: number;
      percentage: number;
    }>;
    topPerformers: Array<{
      anonymousId: string;
      score: number;
      strengths: string[];
    }>;
  };
  benchmarkComparison: {
    categories: Array<{
      category: string;
      userScore: number;
      cohortAverage: number;
      topQuartile: number;
      improvement: number;
    }>;
    timeSeriesComparison: Array<{
      week: number;
      userScore: number;
      cohortAverage: number;
      userTrend: 'up' | 'down' | 'stable';
    }>;
  };
  peerInsights: {
    similarStudents: Array<{
      anonymousId: string;
      similarityScore: number;
      commonStrengths: string[];
      learningPatterns: string[];
    }>;
    successPatterns: Array<{
      pattern: string;
      description: string;
      adoptionRate: number;
      successRate: number;
    }>;
  };
  recommendations: Array<{
    type: 'strength' | 'improvement' | 'strategy';
    title: string;
    description: string;
    basedOn: string;
    priority: 'high' | 'medium' | 'low';
  }>;
}

export function PerformanceComparison({ userId, userRole }: PerformanceComparisonProps) {
  const [comparisonData, setComparisonData] = useState<ComparisonData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedMetric, setSelectedMetric] = useState<string>('overall');
  const [comparisonType, setComparisonType] = useState<'cohort' | 'historical' | 'peer'>('cohort');

  useEffect(() => {
    fetchComparisonData();
  }, [userId]);

  const fetchComparisonData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        ...(userId && { studentId: userId })
      });
      
      const response = await fetch(`/api/analytics/comparison?${params}`);
      if (response.ok) {
        const data = await response.json();
        setComparisonData(data);
      }
    } catch (error) {
      console.error('Failed to fetch comparison data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPerformanceColor = (percentile: number) => {
    if (percentile >= 90) return 'text-green-600 bg-green-50';
    if (percentile >= 75) return 'text-blue-600 bg-blue-50';
    if (percentile >= 50) return 'text-yellow-600 bg-yellow-50';
    if (percentile >= 25) return 'text-orange-600 bg-orange-50';
    return 'text-red-600 bg-red-50';
  };

  const getPerformanceLevel = (percentile: number) => {
    if (percentile >= 90) return 'Excellent';
    if (percentile >= 75) return 'Above Average';
    if (percentile >= 50) return 'Average';
    if (percentile >= 25) return 'Below Average';
    return 'Needs Improvement';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!comparisonData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No comparison data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <BarChart3 className="h-6 w-6" />
            Performance Benchmarking
          </h2>
          <p className="text-gray-600">Compare your performance with anonymized peer data</p>
        </div>
        
        <div className="flex gap-2">
          <Select value={comparisonType} onValueChange={(value: any) => setComparisonType(value)}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="cohort">Cohort Analysis</SelectItem>
              <SelectItem value="historical">Historical Trends</SelectItem>
              <SelectItem value="peer">Peer Insights</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className={`border-2 ${getPerformanceColor(comparisonData.userPerformance.percentile)}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Ranking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              #{comparisonData.userPerformance.rank}
            </div>
            <p className="text-xs text-gray-600">
              out of {comparisonData.userPerformance.totalStudents} students
            </p>
            <Badge variant="outline" className="mt-2">
              {getPerformanceLevel(comparisonData.userPerformance.percentile)}
            </Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Percentile</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {comparisonData.userPerformance.percentile}th
            </div>
            <Progress value={comparisonData.userPerformance.percentile} className="mt-2" />
            <p className="text-xs text-gray-600 mt-1">
              Better than {comparisonData.userPerformance.percentile}% of peers
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Overall Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {comparisonData.userPerformance.overallScore}
            </div>
            <Progress value={comparisonData.userPerformance.overallScore} className="mt-2" />
            <p className="text-xs text-gray-600 mt-1">
              Performance index
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Cohort Size</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold flex items-center gap-2">
              <Users className="h-6 w-6 text-gray-400" />
              {comparisonData.userPerformance.totalStudents}
            </div>
            <p className="text-xs text-gray-600 mt-1">
              Students in comparison
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Comparison Views */}
      {comparisonType === 'cohort' && (
        <div className="space-y-6">
          {/* Performance Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>Performance Profile Comparison</CardTitle>
              <CardDescription>
                Your performance across different dimensions vs cohort average
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={[
                      {
                        metric: 'Task Completion',
                        user: comparisonData.userPerformance.metrics.taskCompletion,
                        cohort: comparisonData.cohortAnalysis.averageScores.taskCompletion
                      },
                      {
                        metric: 'Submission Quality',
                        user: comparisonData.userPerformance.metrics.submissionQuality,
                        cohort: comparisonData.cohortAnalysis.averageScores.submissionQuality
                      },
                      {
                        metric: 'Engagement',
                        user: comparisonData.userPerformance.metrics.engagement,
                        cohort: comparisonData.cohortAnalysis.averageScores.engagement
                      },
                      {
                        metric: 'Time Management',
                        user: comparisonData.userPerformance.metrics.timeManagement,
                        cohort: comparisonData.cohortAnalysis.averageScores.timeManagement
                      },
                      {
                        metric: 'Collaboration',
                        user: comparisonData.userPerformance.metrics.collaboration,
                        cohort: comparisonData.cohortAnalysis.averageScores.collaboration
                      }
                    ]}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="metric" />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} />
                      <Radar name="Your Performance" dataKey="user" stroke="#8884d8" fill="#8884d8" fillOpacity={0.3} />
                      <Radar name="Cohort Average" dataKey="cohort" stroke="#82ca9d" fill="#82ca9d" fillOpacity={0.1} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="space-y-4">
                  {comparisonData.benchmarkComparison.categories.map((category, index) => (
                    <div key={index} className="border rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium">{category.category}</h4>
                        <Badge variant={category.improvement > 0 ? 'default' : 'secondary'}>
                          {category.improvement > 0 ? '+' : ''}{category.improvement}%
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Your Score: {category.userScore}</span>
                          <span>Cohort Avg: {category.cohortAverage}</span>
                        </div>
                        <Progress value={(category.userScore / category.topQuartile) * 100} />
                        <div className="text-xs text-gray-500">
                          Top 25%: {category.topQuartile}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Score Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Cohort Score Distribution</CardTitle>
              <CardDescription>
                Where you stand in the overall performance distribution
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={comparisonData.cohortAnalysis.distribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="scoreRange" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#8884d8" />
                  <ReferenceLine 
                    x={`${Math.floor(comparisonData.userPerformance.overallScore / 10) * 10}-${Math.floor(comparisonData.userPerformance.overallScore / 10) * 10 + 9}`}
                    stroke="red" 
                    strokeDasharray="5 5"
                    label="Your Score"
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {comparisonType === 'historical' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Performance Trends Over Time</CardTitle>
              <CardDescription>
                Your progress compared to cohort average over time
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={comparisonData.benchmarkComparison.timeSeriesComparison}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="userScore" 
                    stroke="#8884d8" 
                    strokeWidth={3}
                    name="Your Performance"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cohortAverage" 
                    stroke="#82ca9d" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Cohort Average"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {comparisonData.benchmarkComparison.timeSeriesComparison.slice(-3).map((week, index) => (
              <Card key={index}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Week {week.week}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-lg font-bold">{week.userScore}</div>
                      <div className="text-xs text-gray-500">vs {week.cohortAverage} avg</div>
                    </div>
                    <div className="flex items-center">
                      {week.userTrend === 'up' && <TrendingUp className="h-5 w-5 text-green-500" />}
                      {week.userTrend === 'down' && <TrendingUp className="h-5 w-5 text-red-500 rotate-180" />}
                      {week.userTrend === 'stable' && <div className="h-5 w-5 bg-gray-300 rounded-full" />}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {comparisonType === 'peer' && (
        <div className="space-y-6">
          {/* Similar Students */}
          <Card>
            <CardHeader>
              <CardTitle>Students with Similar Patterns</CardTitle>
              <CardDescription>
                Anonymized profiles of students with similar learning patterns
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {comparisonData.peerInsights.similarStudents.map((student, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-medium">Student {student.anonymousId}</h4>
                        <p className="text-sm text-gray-600">
                          {student.similarityScore}% similarity match
                        </p>
                      </div>
                      <Progress value={student.similarityScore} className="w-24" />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h5 className="text-sm font-medium mb-2">Common Strengths</h5>
                        <div className="flex flex-wrap gap-1">
                          {student.commonStrengths.map((strength, i) => (
                            <Badge key={i} variant="outline" className="text-xs">
                              {strength}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <h5 className="text-sm font-medium mb-2">Learning Patterns</h5>
                        <div className="flex flex-wrap gap-1">
                          {student.learningPatterns.map((pattern, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                              {pattern}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Success Patterns */}
          <Card>
            <CardHeader>
              <CardTitle>Successful Learning Patterns</CardTitle>
              <CardDescription>
                Patterns observed in high-performing students
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {comparisonData.peerInsights.successPatterns.map((pattern, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium">{pattern.pattern}</h4>
                      <div className="text-right">
                        <div className="text-sm font-medium text-green-600">
                          {pattern.successRate}% success rate
                        </div>
                        <div className="text-xs text-gray-500">
                          {pattern.adoptionRate}% adoption
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600">{pattern.description}</p>
                    <div className="mt-2">
                      <Progress value={pattern.successRate} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Personalized Recommendations</CardTitle>
          <CardDescription>
            Based on your performance comparison with peers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {comparisonData.recommendations.map((rec, index) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-1">
                    {rec.type === 'strength' && <Award className="h-4 w-4 text-green-500" />}
                    {rec.type === 'improvement' && <Target className="h-4 w-4 text-orange-500" />}
                    {rec.type === 'strategy' && <Activity className="h-4 w-4 text-blue-500" />}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{rec.title}</h4>
                      <Badge variant={
                        rec.priority === 'high' ? 'destructive' :
                        rec.priority === 'medium' ? 'secondary' : 'outline'
                      }>
                        {rec.priority} priority
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">{rec.description}</p>
                    <p className="text-xs text-gray-500">Based on: {rec.basedOn}</p>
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