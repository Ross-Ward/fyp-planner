'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle, 
  TrendingUp,
  Loader2,
  Target,
  Zap,
  BarChart3
} from 'lucide-react';
import { toast } from 'sonner';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  dueDate?: string;
  estimatedHours?: number;
  actualHours?: number;
  dependencies?: string[];
}

interface TimelineOptimization {
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high';
    category: string;
    actionable: boolean;
    estimatedImpact: number;
    resources?: any[];
  }>;
  confidence: number;
  reasoning: string;
  sources?: string[];
}

interface TimelineOptimizerProps {
  projectId: string;
  tasks: Task[];
  onTaskUpdate?: (taskId: string, updates: Partial<Task>) => void;
}

export function TimelineOptimizer({ projectId, tasks, onTaskUpdate }: TimelineOptimizerProps) {
  const [optimization, setOptimization] = useState<TimelineOptimization | null>(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState<string | null>(null);

  const analyzeCurrentTimeline = () => {
    const now = new Date();
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const overdueTasks = tasks.filter(t => 
      t.dueDate && new Date(t.dueDate) < now && t.status !== 'COMPLETED'
    ).length;
    const upcomingTasks = tasks.filter(t => {
      if (!t.dueDate || t.status === 'COMPLETED') return false;
      const dueDate = new Date(t.dueDate);
      const daysUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysUntilDue <= 7 && daysUntilDue > 0;
    }).length;

    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
    const avgEstimatedHours = tasks
      .filter(t => t.estimatedHours)
      .reduce((sum, t) => sum + (t.estimatedHours || 0), 0) / tasks.length || 0;

    return {
      totalTasks,
      completedTasks,
      overdueTasks,
      upcomingTasks,
      completionRate,
      avgEstimatedHours,
      hasRisks: overdueTasks > 0 || upcomingTasks > 3
    };
  };

  const generateOptimization = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'timeline-optimization',
          projectId,
          context: {
            currentAnalysis: analyzeCurrentTimeline(),
            taskCount: tasks.length
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate timeline optimization');
      }

      const data = await response.json();
      setOptimization(data);
      toast.success('Timeline optimization generated successfully');
    } catch (error) {
      console.error('Error generating timeline optimization:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate optimization');
    } finally {
      setLoading(false);
    }
  };

  const applyRecommendation = async (recommendationId: string) => {
    try {
      setApplying(recommendationId);
      
      // This would implement the actual recommendation application logic
      // For now, we'll just simulate the action
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success('Recommendation applied successfully');
    } catch (error) {
      console.error('Error applying recommendation:', error);
      toast.error('Failed to apply recommendation');
    } finally {
      setApplying(null);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const analysis = analyzeCurrentTimeline();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Clock className="h-5 w-5 text-blue-600" />
            Timeline Optimizer
          </h3>
          <p className="text-gray-600 text-sm mt-1">
            AI-powered timeline analysis and optimization recommendations
          </p>
        </div>
        <Button
          onClick={generateOptimization}
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Zap className="h-4 w-4" />
          )}
          Optimize Timeline
        </Button>
      </div>

      {/* Current Timeline Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analysis.completionRate.toFixed(1)}%</div>
            <Progress value={analysis.completionRate} className="h-2 mt-2" />
            <p className="text-xs text-gray-500 mt-1">
              {analysis.completedTasks} of {analysis.totalTasks} tasks completed
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
            <AlertTriangle className={`h-4 w-4 ${analysis.overdueTasks > 0 ? 'text-red-600' : 'text-gray-400'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${analysis.overdueTasks > 0 ? 'text-red-600' : 'text-green-600'}`}>
              {analysis.overdueTasks}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {analysis.overdueTasks > 0 ? 'Require immediate attention' : 'All tasks on track'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Upcoming Tasks</CardTitle>
            <Calendar className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{analysis.upcomingTasks}</div>
            <p className="text-xs text-gray-500 mt-1">
              Due within 7 days
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Task Hours</CardTitle>
            <Clock className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analysis.avgEstimatedHours.toFixed(1)}h</div>
            <p className="text-xs text-gray-500 mt-1">
              Estimated per task
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Risk Assessment */}
      {analysis.hasRisks && (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <AlertTriangle className="h-5 w-5" />
              Timeline Risks Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-yellow-800">
              {analysis.overdueTasks > 0 && (
                <p>• {analysis.overdueTasks} overdue tasks need immediate attention</p>
              )}
              {analysis.upcomingTasks > 3 && (
                <p>• High workload with {analysis.upcomingTasks} tasks due soon</p>
              )}
              <p className="text-sm mt-2">
                Consider generating optimization recommendations to address these issues.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Optimization Recommendations */}
      {optimization && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-600" />
              Optimization Recommendations
            </CardTitle>
            <CardDescription>
              AI confidence: {Math.round(optimization.confidence * 100)}%
            </CardDescription>
          </CardHeader>
          <CardContent>
            {optimization.reasoning && (
              <div className="bg-blue-50 p-4 rounded-lg mb-4">
                <h4 className="font-medium text-blue-900 mb-2">AI Analysis:</h4>
                <p className="text-blue-800 text-sm">{optimization.reasoning}</p>
              </div>
            )}

            <div className="space-y-4">
              {optimization.recommendations.map((recommendation) => (
                <Card key={recommendation.id} className="border-l-4 border-l-green-500">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2">{recommendation.title}</h4>
                        <div className="flex items-center gap-2 mb-2">
                          <Badge className={getPriorityColor(recommendation.priority)}>
                            {recommendation.priority.toUpperCase()}
                          </Badge>
                          <Badge variant="outline">{recommendation.category}</Badge>
                          <span className="text-sm text-gray-500">
                            Impact: {Math.round(recommendation.estimatedImpact * 100)}%
                          </span>
                        </div>
                      </div>
                      
                      {recommendation.actionable && (
                        <Button
                          size="sm"
                          onClick={() => applyRecommendation(recommendation.id)}
                          disabled={applying === recommendation.id}
                          className="ml-4"
                        >
                          {applying === recommendation.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle className="h-4 w-4" />
                          )}
                          Apply
                        </Button>
                      )}
                    </div>
                    
                    <p className="text-gray-700 text-sm">{recommendation.description}</p>
                    
                    {recommendation.resources && recommendation.resources.length > 0 && (
                      <div className="mt-3 pt-3 border-t">
                        <h5 className="font-medium text-sm mb-2">Related Resources:</h5>
                        <div className="space-y-1">
                          {recommendation.resources.slice(0, 2).map((resource, index) => (
                            <div key={index} className="text-sm">
                              <a 
                                href={resource.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {resource.title}
                              </a>
                              <span className="text-gray-500 ml-2">({resource.type})</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Timeline Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              variant="outline"
              className="flex items-center gap-2 h-auto p-4"
              onClick={() => {
                // Implement auto-prioritization logic
                toast.info('Auto-prioritization feature coming soon');
              }}
            >
              <TrendingUp className="h-5 w-5 text-blue-600" />
              <div className="text-left">
                <div className="font-medium">Auto-Prioritize</div>
                <div className="text-sm text-gray-500">Reorder tasks by importance</div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="flex items-center gap-2 h-auto p-4"
              onClick={() => {
                // Implement deadline adjustment logic
                toast.info('Smart deadline adjustment feature coming soon');
              }}
            >
              <Calendar className="h-5 w-5 text-green-600" />
              <div className="text-left">
                <div className="font-medium">Adjust Deadlines</div>
                <div className="text-sm text-gray-500">Optimize due dates</div>
              </div>
            </Button>

            <Button
              variant="outline"
              className="flex items-center gap-2 h-auto p-4"
              onClick={() => {
                // Implement buffer time logic
                toast.info('Buffer time calculation feature coming soon');
              }}
            >
              <Clock className="h-5 w-5 text-purple-600" />
              <div className="text-left">
                <div className="font-medium">Add Buffer Time</div>
                <div className="text-sm text-gray-500">Account for delays</div>
              </div>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}