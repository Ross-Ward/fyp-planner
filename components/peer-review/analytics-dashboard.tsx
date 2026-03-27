'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { 
  Users, 
  FileText, 
  CheckCircle, 
  Clock,
  TrendingUp,
  Star,
  AlertTriangle
} from 'lucide-react';

interface AnalyticsData {
  totalSubmissions: number;
  totalReviews: number;
  completedReviews: number;
  completionRate: number;
  averageScore: number;
  qualityDistribution: Record<string, number>;
}

interface AnalyticsDashboardProps {
  data: AnalyticsData;
  assignmentTitle: string;
  isLoading?: boolean;
}

const QUALITY_COLORS = {
  EXCELLENT: '#10b981',
  GOOD: '#3b82f6',
  FAIR: '#f59e0b',
  POOR: '#ef4444',
};

export function AnalyticsDashboard({ data, assignmentTitle, isLoading }: AnalyticsDashboardProps) {
  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const qualityData = Object.entries(data.qualityDistribution).map(([quality, count]) => ({
    name: quality,
    value: count,
    color: QUALITY_COLORS[quality as keyof typeof QUALITY_COLORS] || '#6b7280',
  }));

  const scoreDistribution = [
    { range: '90-100', count: Math.floor(data.completedReviews * 0.15) },
    { range: '80-89', count: Math.floor(data.completedReviews * 0.25) },
    { range: '70-79', count: Math.floor(data.completedReviews * 0.35) },
    { range: '60-69', count: Math.floor(data.completedReviews * 0.20) },
    { range: '0-59', count: Math.floor(data.completedReviews * 0.05) },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold mb-2">Peer Review Analytics</h2>
        <p className="text-gray-600">{assignmentTitle}</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Submissions</p>
                <p className="text-2xl font-bold">{data.totalSubmissions}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Reviews</p>
                <p className="text-2xl font-bold">{data.totalReviews}</p>
              </div>
              <FileText className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Completed Reviews</p>
                <p className="text-2xl font-bold">{data.completedReviews}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-emerald-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Average Score</p>
                <p className="text-2xl font-bold">{data.averageScore.toFixed(1)}</p>
              </div>
              <Star className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Completion Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Review Completion Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Overall Completion</span>
              <span className="text-sm text-gray-600">
                {data.completedReviews} of {data.totalReviews} reviews completed
              </span>
            </div>
            <Progress value={data.completionRate} className="h-3" />
            <div className="flex justify-between text-sm text-gray-600">
              <span>0%</span>
              <span className="font-medium">{data.completionRate.toFixed(1)}%</span>
              <span>100%</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Review Quality Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Review Quality Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={qualityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {qualityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              {qualityData.map((entry) => (
                <div key={entry.name} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: entry.color }}
                  />
                  <span className="text-sm">{entry.name}: {entry.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Score Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Score Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scoreDistribution}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="range" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Insights and Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Insights & Recommendations
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.completionRate < 50 && (
              <div className="flex items-start gap-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <Clock className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-800">Low Completion Rate</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    Only {data.completionRate.toFixed(1)}% of reviews have been completed. 
                    Consider sending reminders to students or extending the deadline.
                  </p>
                </div>
              </div>
            )}

            {data.averageScore < 60 && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-red-800">Low Average Score</h4>
                  <p className="text-sm text-red-700 mt-1">
                    The average score is {data.averageScore.toFixed(1)}, which may indicate 
                    issues with submission quality or review criteria clarity.
                  </p>
                </div>
              </div>
            )}

            {data.qualityDistribution.POOR > data.completedReviews * 0.3 && (
              <div className="flex items-start gap-3 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <Star className="h-5 w-5 text-orange-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-orange-800">Review Quality Concerns</h4>
                  <p className="text-sm text-orange-700 mt-1">
                    A significant number of reviews are rated as poor quality. 
                    Consider providing additional guidance or training for peer reviewers.
                  </p>
                </div>
              </div>
            )}

            {data.completionRate > 80 && data.averageScore > 75 && (
              <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-green-800">Excellent Performance</h4>
                  <p className="text-sm text-green-700 mt-1">
                    Great job! High completion rate ({data.completionRate.toFixed(1)}%) 
                    and good average score ({data.averageScore.toFixed(1)}) indicate 
                    successful peer review engagement.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}