'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Lightbulb, 
  Clock, 
  BookOpen, 
  Search, 
  ThumbsUp, 
  ThumbsDown,
  Loader2,
  AlertCircle,
  TrendingUp,
  Target,
  Brain
} from 'lucide-react';
import { toast } from 'sonner';

interface Recommendation {
  id: string;
  type: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  confidence: number;
  reasoning?: string;
  actionable: boolean;
  estimatedImpact: number;
  resources?: any[];
  isAccepted?: boolean | null;
  createdAt: string;
}

interface RecommendationPanelProps {
  projectId?: string;
  userId: string;
}

const RECOMMENDATION_TYPES = {
  'research-direction': {
    label: 'Research Directions',
    icon: Lightbulb,
    description: 'AI-powered suggestions for research focus and methodology'
  },
  'timeline-optimization': {
    label: 'Timeline Optimization',
    icon: Clock,
    description: 'Smart scheduling and deadline management recommendations'
  },
  'learning-path': {
    label: 'Learning Path',
    icon: BookOpen,
    description: 'Personalized learning recommendations based on your progress'
  },
  'resource-suggestion': {
    label: 'Resource Suggestions',
    icon: Search,
    description: 'Relevant academic resources and tools for your project'
  }
};

export function RecommendationPanel({ projectId, userId }: RecommendationPanelProps) {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState('research-direction');

  useEffect(() => {
    fetchRecommendations();
  }, [projectId]);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (projectId) params.append('projectId', projectId);
      
      const response = await fetch(`/api/ai/recommendations?${params}`);
      if (!response.ok) throw new Error('Failed to fetch recommendations');
      
      const data = await response.json();
      setRecommendations(data.recommendations);
    } catch (error) {
      console.error('Error fetching recommendations:', error);
      toast.error('Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const generateRecommendations = async (type: string) => {
    if (!projectId && type !== 'learning-path') {
      toast.error('Project ID is required for this recommendation type');
      return;
    }

    try {
      setGenerating(type);
      const response = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          projectId: projectId || undefined
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate recommendations');
      }

      const data = await response.json();
      toast.success(`Generated ${data.recommendations.length} new recommendations`);
      
      // Refresh recommendations list
      await fetchRecommendations();
    } catch (error) {
      console.error('Error generating recommendations:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate recommendations');
    } finally {
      setGenerating(null);
    }
  };

  const handleRecommendationAction = async (recommendationId: string, action: 'accept' | 'reject') => {
    try {
      const response = await fetch(`/api/ai/recommendations/${recommendationId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });

      if (!response.ok) throw new Error('Failed to update recommendation');

      // Update local state
      setRecommendations(prev => 
        prev.map(rec => 
          rec.id === recommendationId 
            ? { ...rec, isAccepted: action === 'accept' }
            : rec
        )
      );

      toast.success(`Recommendation ${action}ed successfully`);
    } catch (error) {
      console.error('Error updating recommendation:', error);
      toast.error('Failed to update recommendation');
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

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const filteredRecommendations = recommendations.filter(rec => rec.type === activeTab);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-blue-600" />
            AI Recommendations
          </h2>
          <p className="text-gray-600 mt-1">
            Intelligent suggestions to enhance your project success
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          {Object.entries(RECOMMENDATION_TYPES).map(([key, config]) => {
            const Icon = config.icon;
            return (
              <TabsTrigger key={key} value={key} className="flex items-center gap-2">
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{config.label}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>

        {Object.entries(RECOMMENDATION_TYPES).map(([key, config]) => {
          const Icon = config.icon;
          const typeRecommendations = filteredRecommendations;
          
          return (
            <TabsContent key={key} value={key} className="space-y-4">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5 text-blue-600" />
                      <div>
                        <CardTitle>{config.label}</CardTitle>
                        <CardDescription>{config.description}</CardDescription>
                      </div>
                    </div>
                    <Button
                      onClick={() => generateRecommendations(key)}
                      disabled={generating === key}
                      className="flex items-center gap-2"
                    >
                      {generating === key ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <TrendingUp className="h-4 w-4" />
                      )}
                      Generate
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent>
                  {loading ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 className="h-6 w-6 animate-spin" />
                      <span className="ml-2">Loading recommendations...</span>
                    </div>
                  ) : typeRecommendations.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>No recommendations available yet.</p>
                      <p className="text-sm">Click "Generate" to get AI-powered suggestions.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {typeRecommendations.map((recommendation) => (
                        <Card key={recommendation.id} className="border-l-4 border-l-blue-500">
                          <CardContent className="pt-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex-1">
                                <h4 className="font-semibold text-lg mb-2">
                                  {recommendation.title}
                                </h4>
                                <div className="flex items-center gap-2 mb-2">
                                  <Badge className={getPriorityColor(recommendation.priority)}>
                                    {recommendation.priority.toUpperCase()}
                                  </Badge>
                                  <Badge variant="outline">
                                    {recommendation.category}
                                  </Badge>
                                  <span className={`text-sm font-medium ${getConfidenceColor(recommendation.confidence)}`}>
                                    {Math.round(recommendation.confidence * 100)}% confidence
                                  </span>
                                </div>
                              </div>
                              
                              {recommendation.isAccepted === null && (
                                <div className="flex gap-2 ml-4">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleRecommendationAction(recommendation.id, 'accept')}
                                    className="text-green-600 hover:text-green-700"
                                  >
                                    <ThumbsUp className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleRecommendationAction(recommendation.id, 'reject')}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <ThumbsDown className="h-4 w-4" />
                                  </Button>
                                </div>
                              )}
                              
                              {recommendation.isAccepted !== null && (
                                <Badge 
                                  variant={recommendation.isAccepted ? "default" : "secondary"}
                                  className={recommendation.isAccepted ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}
                                >
                                  {recommendation.isAccepted ? 'Accepted' : 'Rejected'}
                                </Badge>
                              )}
                            </div>
                            
                            <p className="text-gray-700 mb-3">
                              {recommendation.description}
                            </p>
                            
                            {recommendation.reasoning && (
                              <div className="bg-blue-50 p-3 rounded-lg mb-3">
                                <h5 className="font-medium text-blue-900 mb-1">AI Reasoning:</h5>
                                <p className="text-blue-800 text-sm">{recommendation.reasoning}</p>
                              </div>
                            )}
                            
                            <div className="flex items-center justify-between text-sm text-gray-500">
                              <div className="flex items-center gap-4">
                                <span className="flex items-center gap-1">
                                  <Target className="h-4 w-4" />
                                  Impact: {Math.round(recommendation.estimatedImpact * 100)}%
                                </span>
                                {recommendation.actionable && (
                                  <Badge variant="outline" className="text-green-600 border-green-200">
                                    Actionable
                                  </Badge>
                                )}
                              </div>
                              <span>
                                {new Date(recommendation.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            
                            {recommendation.resources && recommendation.resources.length > 0 && (
                              <div className="mt-3 pt-3 border-t">
                                <h5 className="font-medium mb-2">Recommended Resources:</h5>
                                <div className="space-y-1">
                                  {recommendation.resources.slice(0, 3).map((resource, index) => (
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
                                  {recommendation.resources.length > 3 && (
                                    <p className="text-sm text-gray-500">
                                      +{recommendation.resources.length - 3} more resources
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}