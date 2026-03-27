'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BookOpen, 
  Target, 
  Clock, 
  CheckCircle, 
  PlayCircle,
  Loader2,
  TrendingUp,
  Award,
  Brain,
  ExternalLink,
  Star
} from 'lucide-react';
import { toast } from 'sonner';

interface LearningResource {
  type: 'article' | 'book' | 'tool' | 'dataset' | 'course';
  title: string;
  url?: string;
  description: string;
  relevanceScore: number;
  estimatedTime?: string;
  difficulty?: 'beginner' | 'intermediate' | 'advanced';
}

interface LearningPathItem {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  estimatedImpact: number;
  resources: LearningResource[];
  prerequisites?: string[];
  estimatedTime?: string;
  completed?: boolean;
}

interface LearningPath {
  recommendations: LearningPathItem[];
  confidence: number;
  reasoning: string;
  skillGaps: string[];
  totalEstimatedTime: string;
}

interface LearningPathProps {
  userId: string;
  projectId?: string;
}

export function LearningPath({ userId, projectId }: LearningPathProps) {
  const [learningPath, setLearningPath] = useState<LearningPath | null>(null);
  const [loading, setLoading] = useState(false);
  const [completedItems, setCompletedItems] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    // Load completed items from localStorage
    const saved = localStorage.getItem(`learning-path-progress-${userId}`);
    if (saved) {
      setCompletedItems(new Set(JSON.parse(saved)));
    }
  }, [userId]);

  const generateLearningPath = async () => {
    try {
      setLoading(true);
      
      const response = await fetch('/api/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'learning-path',
          projectId,
          context: {
            includeSkillGaps: true,
            focusAreas: ['research', 'writing', 'analysis', 'presentation']
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate learning path');
      }

      const data = await response.json();
      
      // Process the response to extract learning path structure
      const processedPath: LearningPath = {
        recommendations: data.recommendations.map((rec: any) => ({
          ...rec,
          resources: rec.resources || [],
          completed: completedItems.has(rec.id)
        })),
        confidence: data.confidence,
        reasoning: data.reasoning,
        skillGaps: data.skillGaps || [],
        totalEstimatedTime: calculateTotalTime(data.recommendations)
      };
      
      setLearningPath(processedPath);
      toast.success('Learning path generated successfully');
    } catch (error) {
      console.error('Error generating learning path:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to generate learning path');
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalTime = (items: LearningPathItem[]): string => {
    // Simple estimation based on number of items and complexity
    const totalHours = items.length * 2; // Assume 2 hours per item on average
    if (totalHours < 24) {
      return `${totalHours} hours`;
    } else {
      const days = Math.ceil(totalHours / 8); // 8 hours per day
      return `${days} days`;
    }
  };

  const toggleItemCompletion = (itemId: string) => {
    const newCompleted = new Set(completedItems);
    if (newCompleted.has(itemId)) {
      newCompleted.delete(itemId);
    } else {
      newCompleted.add(itemId);
    }
    
    setCompletedItems(newCompleted);
    localStorage.setItem(`learning-path-progress-${userId}`, JSON.stringify([...newCompleted]));
    
    // Update the learning path items
    if (learningPath) {
      setLearningPath({
        ...learningPath,
        recommendations: learningPath.recommendations.map(item => ({
          ...item,
          completed: newCompleted.has(item.id)
        }))
      });
    }
    
    toast.success(newCompleted.has(itemId) ? 'Item marked as completed' : 'Item marked as incomplete');
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-800 border-red-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getDifficultyColor = (difficulty?: string) => {
    switch (difficulty) {
      case 'advanced': return 'text-red-600';
      case 'intermediate': return 'text-yellow-600';
      case 'beginner': return 'text-green-600';
      default: return 'text-gray-600';
    }
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case 'course': return BookOpen;
      case 'article': return ExternalLink;
      case 'book': return BookOpen;
      case 'tool': return Target;
      case 'dataset': return Brain;
      default: return ExternalLink;
    }
  };

  const completionRate = learningPath 
    ? (completedItems.size / learningPath.recommendations.length) * 100 
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xl font-semibold flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-green-600" />
            Personalized Learning Path
          </h3>
          <p className="text-gray-600 text-sm mt-1">
            AI-curated learning journey tailored to your project and skill gaps
          </p>
        </div>
        <Button
          onClick={generateLearningPath}
          disabled={loading}
          className="flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Brain className="h-4 w-4" />
          )}
          Generate Path
        </Button>
      </div>

      {learningPath && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Progress</CardTitle>
              <TrendingUp className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{completionRate.toFixed(0)}%</div>
              <Progress value={completionRate} className="h-2 mt-2" />
              <p className="text-xs text-gray-500 mt-1">
                {completedItems.size} of {learningPath.recommendations.length} completed
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Time</CardTitle>
              <Clock className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{learningPath.totalEstimatedTime}</div>
              <p className="text-xs text-gray-500 mt-1">Estimated completion time</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Skill Gaps</CardTitle>
              <Target className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{learningPath.skillGaps.length}</div>
              <p className="text-xs text-gray-500 mt-1">Areas to improve</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">AI Confidence</CardTitle>
              <Award className="h-4 w-4 text-yellow-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{Math.round(learningPath.confidence * 100)}%</div>
              <p className="text-xs text-gray-500 mt-1">Recommendation accuracy</p>
            </CardContent>
          </Card>
        </div>
      )}

      {learningPath && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Learning Path</TabsTrigger>
            <TabsTrigger value="skills">Skill Gaps</TabsTrigger>
            <TabsTrigger value="resources">All Resources</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            {learningPath.reasoning && (
              <Card className="bg-blue-50 border-blue-200">
                <CardHeader>
                  <CardTitle className="text-blue-900 flex items-center gap-2">
                    <Brain className="h-5 w-5" />
                    AI Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-blue-800">{learningPath.reasoning}</p>
                </CardContent>
              </Card>
            )}

            <div className="space-y-4">
              {learningPath.recommendations.map((item, index) => (
                <Card 
                  key={item.id} 
                  className={`border-l-4 ${item.completed ? 'border-l-green-500 bg-green-50' : 'border-l-blue-500'}`}
                >
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-blue-600 font-semibold text-sm">
                          {index + 1}
                        </div>
                        <div className="flex-1">
                          <h4 className={`font-semibold mb-2 ${item.completed ? 'line-through text-gray-500' : ''}`}>
                            {item.title}
                          </h4>
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={getPriorityColor(item.priority)}>
                              {item.priority.toUpperCase()}
                            </Badge>
                            <Badge variant="outline">{item.category}</Badge>
                            {item.estimatedTime && (
                              <Badge variant="outline" className="text-purple-600">
                                <Clock className="h-3 w-3 mr-1" />
                                {item.estimatedTime}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      <Button
                        size="sm"
                        variant={item.completed ? "secondary" : "default"}
                        onClick={() => toggleItemCompletion(item.id)}
                        className="ml-4"
                      >
                        {item.completed ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <PlayCircle className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    
                    <p className={`text-gray-700 text-sm mb-3 ${item.completed ? 'line-through text-gray-500' : ''}`}>
                      {item.description}
                    </p>
                    
                    {item.prerequisites && item.prerequisites.length > 0 && (
                      <div className="mb-3">
                        <h5 className="font-medium text-sm mb-1">Prerequisites:</h5>
                        <div className="flex flex-wrap gap-1">
                          {item.prerequisites.map((prereq, idx) => (
                            <Badge key={idx} variant="outline" className="text-xs">
                              {prereq}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {item.resources.length > 0 && (
                      <div className="mt-3 pt-3 border-t">
                        <h5 className="font-medium text-sm mb-2">Learning Resources:</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {item.resources.slice(0, 4).map((resource, idx) => {
                            const Icon = getResourceIcon(resource.type);
                            return (
                              <div key={idx} className="flex items-center gap-2 p-2 bg-gray-50 rounded text-sm">
                                <Icon className="h-4 w-4 text-gray-600" />
                                <div className="flex-1 min-w-0">
                                  {resource.url ? (
                                    <a 
                                      href={resource.url} 
                                      target="_blank" 
                                      rel="noopener noreferrer"
                                      className="text-blue-600 hover:underline truncate block"
                                    >
                                      {resource.title}
                                    </a>
                                  ) : (
                                    <span className="truncate block">{resource.title}</span>
                                  )}
                                  <div className="flex items-center gap-2 text-xs text-gray-500">
                                    <span>{resource.type}</span>
                                    {resource.difficulty && (
                                      <span className={getDifficultyColor(resource.difficulty)}>
                                        {resource.difficulty}
                                      </span>
                                    )}
                                    <div className="flex items-center gap-1">
                                      <Star className="h-3 w-3 text-yellow-500" />
                                      <span>{(resource.relevanceScore * 100).toFixed(0)}%</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        {item.resources.length > 4 && (
                          <p className="text-sm text-gray-500 mt-2">
                            +{item.resources.length - 4} more resources available
                          </p>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="skills" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Identified Skill Gaps</CardTitle>
                <CardDescription>
                  Areas where additional learning could improve your project outcomes
                </CardDescription>
              </CardHeader>
              <CardContent>
                {learningPath.skillGaps.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {learningPath.skillGaps.map((skill, index) => (
                      <div key={index} className="p-4 border rounded-lg">
                        <h4 className="font-medium capitalize mb-2">{skill}</h4>
                        <p className="text-sm text-gray-600">
                          Recommended learning items: {
                            learningPath.recommendations.filter(item => 
                              item.category.toLowerCase().includes(skill.toLowerCase()) ||
                              item.title.toLowerCase().includes(skill.toLowerCase())
                            ).length
                          }
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Target className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No specific skill gaps identified.</p>
                    <p className="text-sm">Your current skill level appears well-matched to your project requirements.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="resources" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>All Learning Resources</CardTitle>
                <CardDescription>
                  Complete collection of recommended learning materials
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {learningPath.recommendations.flatMap(item => item.resources).map((resource, index) => {
                    const Icon = getResourceIcon(resource.type);
                    return (
                      <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                        <Icon className="h-5 w-5 text-gray-600 mt-1" />
                        <div className="flex-1">
                          <h4 className="font-medium">
                            {resource.url ? (
                              <a 
                                href={resource.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-blue-600 hover:underline"
                              >
                                {resource.title}
                              </a>
                            ) : (
                              resource.title
                            )}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">{resource.description}</p>
                          <div className="flex items-center gap-3 mt-2 text-xs">
                            <Badge variant="outline">{resource.type}</Badge>
                            {resource.difficulty && (
                              <span className={getDifficultyColor(resource.difficulty)}>
                                {resource.difficulty}
                              </span>
                            )}
                            {resource.estimatedTime && (
                              <span className="text-gray-500">{resource.estimatedTime}</span>
                            )}
                            <div className="flex items-center gap-1">
                              <Star className="h-3 w-3 text-yellow-500" />
                              <span>{(resource.relevanceScore * 100).toFixed(0)}% relevant</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      {!learningPath && !loading && (
        <Card>
          <CardContent className="text-center py-12">
            <BookOpen className="h-16 w-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-lg font-semibold mb-2">No Learning Path Generated</h3>
            <p className="text-gray-600 mb-4">
              Click "Generate Path" to create a personalized learning journey based on your project and current skills.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}