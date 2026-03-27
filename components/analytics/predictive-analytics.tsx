'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  ReferenceLine
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Target,
  Brain,
  Calendar,
  Clock,
  Award,
  Lightbulb
} from 'lucide-react';

interface PredictiveAnalyticsProps {
  userId?: string;
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
  timeframe?: string;
}

interface PredictiveData {
  riskAssessment: {
    overallRisk: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    riskScore: number;
    riskFactors: Array<{
      factor: string;
      impact: number;
      description: string;
      severity: 'low' | 'medium' | 'high';
    }>;
  };
  performancePrediction: {
    predictedGrade: number;
    confidence: number;
    trendDirection: 'improving' | 'declining' | 'stable';
    projectedCompletion: string;
    milestoneRisks: Array<{
      milestone: string;
      riskLevel: number;
      dueDate: string;
      predictedDelay: number;
    }>;
  };
  interventionRecommendations: Array<{
    type: 'immediate' | 'short_term' | 'long_term';
    priority: 'high' | 'medium' | 'low';
    title: string;
    description: string;
    expectedImpact: number;
    timeToImplement: string;
    resources: string[];
  }>;
  engagementForecast: {
    nextWeekPrediction: number;
    nextMonthPrediction: number;
    seasonalTrends: Array<{
      period: string;
      predictedEngagement: number;
      confidence: number;
    }>;
    optimalSchedule: Array<{
      dayOfWeek: string;
      hour: number;
      predictedProductivity: number;
    }>;
  };
  learningPathOptimization: {
    currentPath: string[];
    suggestedPath: string[];
    efficiencyGain: number;
    timeToCompletion: {
      current: number;
      optimized: number;
      savings: number;
    };
    skillGaps: Array<{
      skill: string;
      currentLevel: number;
      requiredLevel: number;
      priority: number;
    }>;
  };
}

export function PredictiveAnalytics({ userId, userRole, timeframe = '30d' }: PredictiveAnalyticsProps) {
  const [predictiveData, setPredictiveData] = useState<PredictiveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedView, setSelectedView] = useState<'risk' | 'performance' | 'intervention' | 'optimization'>('risk');

  useEffect(() => {
    fetchPredictiveData();
  }, [userId, timeframe]);

  const fetchPredictiveData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        timeframe,
        ...(userId && { studentId: userId })
      });
      
      const response = await fetch(`/api/analytics/predictive?${params}`);
      if (response.ok) {
        const data = await response.json();
        setPredictiveData(data);
      }
    } catch (error) {
      console.error('Failed to fetch predictive analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'LOW': return 'text-green-600 bg-green-50 border-green-200';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'HIGH': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'CRITICAL': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return <AlertTriangle className="h-4 w-4 text-red-500" />;
      case 'medium': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'low': return <Target className="h-4 w-4 text-blue-500" />;
      default: return <Lightbulb className="h-4 w-4 text-gray-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!predictiveData) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No predictive analytics data available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6" />
            Predictive Analytics
          </h2>
          <p className="text-gray-600">AI-powered insights and early intervention recommendations</p>
        </div>
        
        <div className="flex gap-2">
          <Button
            variant={selectedView === 'risk' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedView('risk')}
          >
            Risk Assessment
          </Button>
          <Button
            variant={selectedView === 'performance' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedView('performance')}
          >
            Performance
          </Button>
          <Button
            variant={selectedView === 'intervention' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedView('intervention')}
          >
            Interventions
          </Button>
          <Button
            variant={selectedView === 'optimization' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedView('optimization')}
          >
            Optimization
          </Button>
        </div>
      </div>

      {/* Risk Assessment View */}
      {selectedView === 'risk' && (
        <div className="space-y-6">
          {/* Overall Risk Card */}
          <Card className={`border-2 ${getRiskColor(predictiveData.riskAssessment.overallRisk)}`}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Overall Risk Assessment
              </CardTitle>
              <CardDescription>
                Current risk level based on multiple performance indicators
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="text-3xl font-bold">
                    {predictiveData.riskAssessment.overallRisk}
                  </div>
                  <div className="text-sm text-gray-600">
                    Risk Score: {predictiveData.riskAssessment.riskScore}/100
                  </div>
                </div>
                <div className="text-right">
                  <Progress 
                    value={predictiveData.riskAssessment.riskScore} 
                    className="w-32"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Risk Factors */}
          <Card>
            <CardHeader>
              <CardTitle>Risk Factors Analysis</CardTitle>
              <CardDescription>
                Detailed breakdown of factors contributing to current risk level
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictiveData.riskAssessment.riskFactors.map((factor, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h4 className="font-medium">{factor.factor}</h4>
                        <p className="text-sm text-gray-600">{factor.description}</p>
                      </div>
                      <Badge variant={
                        factor.severity === 'high' ? 'destructive' :
                        factor.severity === 'medium' ? 'secondary' : 'outline'
                      }>
                        {factor.severity}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>Impact Level</span>
                        <span>{factor.impact}%</span>
                      </div>
                      <Progress value={factor.impact} />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Performance Prediction View */}
      {selectedView === 'performance' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Predicted Grade
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-blue-600">
                  {predictiveData.performancePrediction.predictedGrade.toFixed(1)}%
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <Progress value={predictiveData.performancePrediction.confidence} className="flex-1" />
                  <span className="text-sm text-gray-600">
                    {predictiveData.performancePrediction.confidence}% confidence
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Performance Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2">
                  {predictiveData.performancePrediction.trendDirection === 'improving' && (
                    <TrendingUp className="h-6 w-6 text-green-500" />
                  )}
                  {predictiveData.performancePrediction.trendDirection === 'declining' && (
                    <TrendingDown className="h-6 w-6 text-red-500" />
                  )}
                  {predictiveData.performancePrediction.trendDirection === 'stable' && (
                    <div className="h-6 w-6 bg-gray-300 rounded-full" />
                  )}
                  <span className="text-lg font-semibold capitalize">
                    {predictiveData.performancePrediction.trendDirection}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Projected Completion
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-lg font-semibold">
                  {new Date(predictiveData.performancePrediction.projectedCompletion).toLocaleDateString()}
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  Based on current progress rate
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Milestone Risk Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Milestone Risk Analysis</CardTitle>
              <CardDescription>
                Predicted risks for upcoming project milestones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictiveData.performancePrediction.milestoneRisks.map((milestone, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{milestone.milestone}</h4>
                      <Badge variant={
                        milestone.riskLevel > 70 ? 'destructive' :
                        milestone.riskLevel > 40 ? 'secondary' : 'outline'
                      }>
                        {milestone.riskLevel}% risk
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Due Date:</span>
                        <div>{new Date(milestone.dueDate).toLocaleDateString()}</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Predicted Delay:</span>
                        <div>{milestone.predictedDelay} days</div>
                      </div>
                    </div>
                    <Progress value={milestone.riskLevel} className="mt-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Intervention Recommendations View */}
      {selectedView === 'intervention' && (
        <div className="space-y-6">
          {['immediate', 'short_term', 'long_term'].map(type => {
            const interventions = predictiveData.interventionRecommendations.filter(i => i.type === type);
            if (interventions.length === 0) return null;

            return (
              <Card key={type}>
                <CardHeader>
                  <CardTitle className="capitalize">
                    {type.replace('_', ' ')} Interventions
                  </CardTitle>
                  <CardDescription>
                    {type === 'immediate' && 'Actions needed within 24-48 hours'}
                    {type === 'short_term' && 'Actions needed within 1-2 weeks'}
                    {type === 'long_term' && 'Strategic actions for sustained improvement'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {interventions.map((intervention, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            {getPriorityIcon(intervention.priority)}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="font-medium">{intervention.title}</h4>
                              <Badge variant={
                                intervention.priority === 'high' ? 'destructive' :
                                intervention.priority === 'medium' ? 'secondary' : 'outline'
                              }>
                                {intervention.priority} priority
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">
                              {intervention.description}
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                              <div>
                                <span className="text-gray-600">Expected Impact:</span>
                                <div className="font-medium">{intervention.expectedImpact}%</div>
                              </div>
                              <div>
                                <span className="text-gray-600">Time to Implement:</span>
                                <div className="font-medium">{intervention.timeToImplement}</div>
                              </div>
                              <div>
                                <span className="text-gray-600">Resources Needed:</span>
                                <div className="font-medium">{intervention.resources.join(', ')}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Learning Path Optimization View */}
      {selectedView === 'optimization' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Time Optimization */}
            <Card>
              <CardHeader>
                <CardTitle>Time to Completion Optimization</CardTitle>
                <CardDescription>
                  Potential time savings with optimized learning path
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-gray-600">
                        {predictiveData.learningPathOptimization.timeToCompletion.current}
                      </div>
                      <div className="text-sm text-gray-500">Current Path (weeks)</div>
                    </div>
                    <div className="text-center p-4 border rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {predictiveData.learningPathOptimization.timeToCompletion.optimized}
                      </div>
                      <div className="text-sm text-gray-500">Optimized Path (weeks)</div>
                    </div>
                  </div>
                  <div className="text-center p-4 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-xl font-bold text-green-700">
                      {predictiveData.learningPathOptimization.timeToCompletion.savings} weeks saved
                    </div>
                    <div className="text-sm text-green-600">
                      {predictiveData.learningPathOptimization.efficiencyGain}% efficiency gain
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Engagement Forecast */}
            <Card>
              <CardHeader>
                <CardTitle>Engagement Forecast</CardTitle>
                <CardDescription>
                  Predicted engagement levels and optimal schedule
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center p-3 border rounded-lg">
                      <div className="text-lg font-bold">
                        {predictiveData.engagementForecast.nextWeekPrediction}%
                      </div>
                      <div className="text-xs text-gray-500">Next Week</div>
                    </div>
                    <div className="text-center p-3 border rounded-lg">
                      <div className="text-lg font-bold">
                        {predictiveData.engagementForecast.nextMonthPrediction}%
                      </div>
                      <div className="text-xs text-gray-500">Next Month</div>
                    </div>
                  </div>
                  
                  <div>
                    <h5 className="font-medium mb-2">Optimal Study Schedule</h5>
                    <div className="space-y-2">
                      {predictiveData.engagementForecast.optimalSchedule
                        .sort((a, b) => b.predictedProductivity - a.predictedProductivity)
                        .slice(0, 3)
                        .map((slot, index) => (
                        <div key={index} className="flex justify-between items-center text-sm">
                          <span>{slot.dayOfWeek} at {slot.hour}:00</span>
                          <Badge variant="outline">
                            {slot.predictedProductivity}% productivity
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Skill Gap Analysis */}
          <Card>
            <CardHeader>
              <CardTitle>Skill Gap Analysis</CardTitle>
              <CardDescription>
                Areas requiring focused attention for optimal progress
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {predictiveData.learningPathOptimization.skillGaps.map((skill, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{skill.skill}</h4>
                      <Badge variant={
                        skill.priority > 80 ? 'destructive' :
                        skill.priority > 60 ? 'secondary' : 'outline'
                      }>
                        Priority: {skill.priority}%
                      </Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm mb-2">
                      <div>
                        <span className="text-gray-600">Current Level:</span>
                        <div className="font-medium">{skill.currentLevel}/10</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Required Level:</span>
                        <div className="font-medium">{skill.requiredLevel}/10</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Gap:</span>
                        <div className="font-medium text-red-600">
                          {skill.requiredLevel - skill.currentLevel} levels
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Progress value={(skill.currentLevel / skill.requiredLevel) * 100} />
                      <div className="text-xs text-gray-500">
                        {Math.round((skill.currentLevel / skill.requiredLevel) * 100)}% of required level
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}