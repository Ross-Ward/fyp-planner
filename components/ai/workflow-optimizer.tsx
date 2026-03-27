'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { 
  Settings, 
  Zap, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Bell,
  Target,
  Loader2,
  TrendingUp,
  Shield,
  Workflow,
  Brain
} from 'lucide-react';
import { toast } from 'sonner';

interface WorkflowOptimization {
  taskPrioritization: Array<{
    taskId: string;
    currentPriority: string;
    suggestedPriority: string;
    reasoning: string;
    confidence: number;
    urgencyScore: number;
    impactScore: number;
  }>;
  deadlineAdjustments: Array<{
    taskId: string;
    currentDeadline: Date;
    suggestedDeadline: Date;
    reasoning: string;
    riskLevel: 'low' | 'medium' | 'high';
    bufferDays: number;
  }>;
  notificationOptimization: Array<{
    type: string;
    condition: string;
    timing: string;
    priority: 'low' | 'medium' | 'high';
    enabled: boolean;
    customMessage?: string;
  }>;
  interventionAlerts: Array<{
    studentId: string;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskFactors: string[];
    suggestedActions: string[];
    confidence: number;
    urgency: 'immediate' | 'within_week' | 'within_month';
    autoTrigger: boolean;
  }>;
  qualityChecks: Array<{
    type: string;
    criteria: Record<string, any>;
    autoFix: boolean;
    severity: 'warning' | 'error' | 'info';
    message: string;
  }>;
  automationSuggestions: Array<{
    type: string;
    description: string;
    trigger: string;
    action: string;
    estimatedTimeSaving: number;
    implementationComplexity: 'low' | 'medium' | 'high';
  }>;
}

interface WorkflowOptimizerProps {
  projectId: string;
}

export function WorkflowOptimizer({ projectId }: WorkflowOptimizerProps) {
  const [optimization, setOptimization] = useState<WorkflowOptimization | null>(null);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState({
    includePrioritization: true,
    includeDeadlineOptimization: true,
    includeNotificationOptimization: true,
    includeInterventionAnalysis: true,
    includeQualityChecks: true,
    includeAutomationSuggestions: true
  });

  const optimizeWorkflow = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/ai/workflow/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          options
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to optimize workflow');
      }

      const result = await response.json();
      setOptimization(result);
      toast.success('Workflow optimization completed');
    } catch (error) {
      console.error('Error optimizing workflow:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to optimize workflow');
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk.toLowerCase()) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getComplexityColor = (complexity: string) => {
    switch (complexity.toLowerCase()) {
      case 'high': return 'text-red-600';
      case 'medium': return 'text-yellow-600';
      case 'low': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <Workflow className="h-5 w-5 text-purple-600" />
            Workflow Optimizer
          </h3>
          <p className="text-gray-600 text-sm mt-1">
            AI-powered workflow analysis and optimization recommendations
          </p>
        </div>
        <Button
          onClick={optimizeWorkflow}
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Brain className="h-4 w-4" />
          )}
          Optimize Workflow
        </Button>
      </div>

      {/* Optimization Options */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Optimization Options
          </CardTitle>
          <CardDescription>
            Select which aspects of your workflow to optimize
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Object.entries(options).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <h4 className="font-medium text-sm">
                    {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </h4>
                  <p className="text-xs text-gray-500">
                    {getOptionDescription(key)}
                  </p>
                </div>
                <Switch
                  checked={value}
                  onCheckedChange={(checked) => 
                    setOptions(prev => ({ ...prev, [key]: checked }))
                  }
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {optimization && (
        <Tabs defaultValue="prioritization" className="w-full">
          <TabsList className="grid w-full grid-cols-6">
            <TabsTrigger value="prioritization">Priorities</TabsTrigger>
            <TabsTrigger value="deadlines">Deadlines</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="interventions">Interventions</TabsTrigger>
            <TabsTrigger value="quality">Quality</TabsTrigger>
            <TabsTrigger value="automation">Automation</TabsTrigger>
          </TabsList>

          <TabsContent value="prioritization" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-blue-600" />
                  Task Prioritization ({optimization.taskPrioritization.length})
                </CardTitle>
                <CardDescription>
                  AI-recommended priority adjustments for optimal workflow
                </CardDescription>
              </CardHeader>
              <CardContent>
                {optimization.taskPrioritization.length > 0 ? (
                  <div className="space-y-4">
                    {optimization.taskPrioritization.map((priority, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Badge className={getPriorityColor(priority.currentPriority)}>
                              Current: {priority.currentPriority}
                            </Badge>
                            <span className="text-gray-400">→</span>
                            <Badge className={getPriorityColor(priority.suggestedPriority)}>
                              Suggested: {priority.suggestedPriority}
                            </Badge>
                          </div>
                          <div className="text-sm text-gray-500">
                            Confidence: {Math.round(priority.confidence * 100)}%
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-700 mb-3">{priority.reasoning}</p>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium">Urgency Score:</span>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-red-600 h-2 rounded-full" 
                                  style={{ width: `${priority.urgencyScore * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-xs">{Math.round(priority.urgencyScore * 100)}%</span>
                            </div>
                          </div>
                          <div>
                            <span className="font-medium">Impact Score:</span>
                            <div className="flex items-center gap-2 mt-1">
                              <div className="w-full bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-blue-600 h-2 rounded-full" 
                                  style={{ width: `${priority.impactScore * 100}%` }}
                                ></div>
                              </div>
                              <span className="text-xs">{Math.round(priority.impactScore * 100)}%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No priority adjustments recommended</p>
                    <p className="text-sm">Your current task priorities appear optimal.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="deadlines" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-orange-600" />
                  Deadline Adjustments ({optimization.deadlineAdjustments.length})
                </CardTitle>
                <CardDescription>
                  Recommended deadline modifications for better project flow
                </CardDescription>
              </CardHeader>
              <CardContent>
                {optimization.deadlineAdjustments.length > 0 ? (
                  <div className="space-y-4">
                    {optimization.deadlineAdjustments.map((adjustment, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline">
                              Current: {new Date(adjustment.currentDeadline).toLocaleDateString()}
                            </Badge>
                            <span className="text-gray-400">→</span>
                            <Badge variant="outline">
                              Suggested: {new Date(adjustment.suggestedDeadline).toLocaleDateString()}
                            </Badge>
                          </div>
                          <Badge className={getRiskColor(adjustment.riskLevel)}>
                            {adjustment.riskLevel.toUpperCase()} RISK
                          </Badge>
                        </div>
                        
                        <p className="text-sm text-gray-700 mb-2">{adjustment.reasoning}</p>
                        
                        <div className="text-sm text-gray-500">
                          Buffer days added: {adjustment.bufferDays}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No deadline adjustments needed</p>
                    <p className="text-sm">Your current deadlines appear realistic.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-blue-600" />
                  Notification Rules ({optimization.notificationOptimization.length})
                </CardTitle>
                <CardDescription>
                  Optimized notification settings for better communication
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {optimization.notificationOptimization.map((rule, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline">{rule.type.replace('_', ' ')}</Badge>
                          <Badge className={getPriorityColor(rule.priority)}>
                            {rule.priority.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-600">{rule.condition} - {rule.timing}</p>
                        {rule.customMessage && (
                          <p className="text-xs text-gray-500 mt-1 italic">
                            "{rule.customMessage}"
                          </p>
                        )}
                      </div>
                      <Switch checked={rule.enabled} disabled />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="interventions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Intervention Alerts ({optimization.interventionAlerts.length})
                </CardTitle>
                <CardDescription>
                  Early warning system for at-risk students
                </CardDescription>
              </CardHeader>
              <CardContent>
                {optimization.interventionAlerts.length > 0 ? (
                  <div className="space-y-4">
                    {optimization.interventionAlerts.map((alert, index) => (
                      <div key={index} className="p-4 border rounded-lg border-l-4 border-l-red-500">
                        <div className="flex items-center justify-between mb-3">
                          <Badge className={getRiskColor(alert.riskLevel)}>
                            {alert.riskLevel.toUpperCase()} RISK
                          </Badge>
                          <div className="text-sm text-gray-500">
                            Confidence: {Math.round(alert.confidence * 100)}%
                          </div>
                        </div>
                        
                        <div className="mb-3">
                          <h4 className="font-medium text-sm mb-2">Risk Factors:</h4>
                          <ul className="text-sm text-gray-700 list-disc list-inside">
                            {alert.riskFactors.map((factor, idx) => (
                              <li key={idx}>{factor}</li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className="mb-3">
                          <h4 className="font-medium text-sm mb-2">Suggested Actions:</h4>
                          <ul className="text-sm text-gray-700 list-disc list-inside">
                            {alert.suggestedActions.map((action, idx) => (
                              <li key={idx}>{action}</li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className="flex items-center justify-between text-sm">
                          <Badge variant="outline">
                            Urgency: {alert.urgency.replace('_', ' ')}
                          </Badge>
                          {alert.autoTrigger && (
                            <Badge variant="outline" className="text-blue-600">
                              Auto-trigger enabled
                            </Badge>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-400" />
                    <p>No intervention alerts</p>
                    <p className="text-sm">All students appear to be on track.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="quality" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-green-600" />
                  Quality Checks ({optimization.qualityChecks.length})
                </CardTitle>
                <CardDescription>
                  Automated quality assurance rules for submissions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {optimization.qualityChecks.map((check, index) => (
                    <div key={index} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{check.type.replace('_', ' ')}</Badge>
                          <Badge className={
                            check.severity === 'error' ? 'bg-red-100 text-red-800' :
                            check.severity === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-blue-100 text-blue-800'
                          }>
                            {check.severity.toUpperCase()}
                          </Badge>
                        </div>
                        {check.autoFix && (
                          <Badge variant="outline" className="text-green-600">
                            Auto-fix available
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{check.message}</p>
                      <div className="text-xs text-gray-500 mt-2">
                        Criteria: {JSON.stringify(check.criteria)}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="automation" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-purple-600" />
                  Automation Suggestions ({optimization.automationSuggestions.length})
                </CardTitle>
                <CardDescription>
                  Workflow automation opportunities to save time
                </CardDescription>
              </CardHeader>
              <CardContent>
                {optimization.automationSuggestions.length > 0 ? (
                  <div className="space-y-4">
                    {optimization.automationSuggestions.map((suggestion, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-3">
                          <Badge variant="outline">{suggestion.type.replace('_', ' ')}</Badge>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-gray-500">
                              Saves {suggestion.estimatedTimeSaving} min
                            </span>
                            <Badge className={`${getComplexityColor(suggestion.implementationComplexity)} border-current`}>
                              {suggestion.implementationComplexity} complexity
                            </Badge>
                          </div>
                        </div>
                        
                        <h4 className="font-medium mb-2">{suggestion.description}</h4>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="font-medium">Trigger:</span>
                            <p className="text-gray-600">{suggestion.trigger}</p>
                          </div>
                          <div>
                            <span className="font-medium">Action:</span>
                            <p className="text-gray-600">{suggestion.action}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Zap className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No automation opportunities found</p>
                    <p className="text-sm">Your workflow appears well-optimized.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {!optimization && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <Workflow className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold mb-2">Workflow Optimization</h3>
            <p className="text-gray-600 mb-4">
              Click "Optimize Workflow" to analyze your project and receive AI-powered recommendations.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function getOptionDescription(key: string): string {
  const descriptions: Record<string, string> = {
    includePrioritization: 'Analyze and optimize task priorities',
    includeDeadlineOptimization: 'Suggest deadline adjustments',
    includeNotificationOptimization: 'Optimize notification settings',
    includeInterventionAnalysis: 'Identify at-risk students',
    includeQualityChecks: 'Generate quality assurance rules',
    includeAutomationSuggestions: 'Find automation opportunities'
  };
  return descriptions[key] || '';
}