import { Suspense } from 'react';
import { getServerSession } from 'next-auth';
import { redirect } from 'next/navigation';
import { authOptions } from '@/lib/auth';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RecommendationPanel } from '@/components/ai/recommendation-panel';
import { AIUsageDashboard } from '@/components/ai/ai-usage-dashboard';
import { LearningPath } from '@/components/ai/learning-path';
import { WritingAssistant } from '@/components/ai/writing-assistant';
import { WorkflowOptimizer } from '@/components/ai/workflow-optimizer';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Brain, 
  Lightbulb, 
  BookOpen, 
  BarChart3,
  Loader2,
  Sparkles
} from 'lucide-react';

async function getActiveProject(userId: string) {
  // This would typically fetch the user's active project
  // For now, we'll return null and handle it in the components
  return null;
}

export default async function AIPage() {
  const session = await getServerSession(authOptions);
  
  if (!session?.user?.id) {
    redirect('/auth/signin');
  }

  const activeProject = await getActiveProject(session.user.id);

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Brain className="h-8 w-8 text-purple-600" />
            AI Assistant
          </h1>
          <p className="text-gray-600 mt-2">
            Leverage artificial intelligence to enhance your academic project success
          </p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-100 to-blue-100 rounded-lg">
          <Sparkles className="h-5 w-5 text-purple-600" />
          <span className="text-sm font-medium text-purple-800">
            AI-Powered Features
          </span>
        </div>
      </div>

      <Tabs defaultValue="recommendations" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="recommendations" className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            <span className="hidden sm:inline">Recommendations</span>
          </TabsTrigger>
          <TabsTrigger value="learning" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            <span className="hidden sm:inline">Learning</span>
          </TabsTrigger>
          <TabsTrigger value="writing" className="flex items-center gap-2">
            <Sparkles className="h-4 w-4" />
            <span className="hidden sm:inline">Writing</span>
          </TabsTrigger>
          <TabsTrigger value="workflow" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Workflow</span>
          </TabsTrigger>
          <TabsTrigger value="usage" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            <span className="hidden sm:inline">Usage</span>
          </TabsTrigger>
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <Brain className="h-4 w-4" />
            <span className="hidden sm:inline">Overview</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="recommendations" className="space-y-6">
          <Suspense fallback={<AILoadingFallback />}>
            <RecommendationPanel 
              projectId={activeProject?.id} 
              userId={session.user.id} 
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="learning" className="space-y-6">
          <Suspense fallback={<AILoadingFallback />}>
            <LearningPath 
              userId={session.user.id}
              projectId={activeProject?.id}
            />
          </Suspense>
        </TabsContent>

        <TabsContent value="writing" className="space-y-6">
          <Suspense fallback={<AILoadingFallback />}>
            <WritingAssistant />
          </Suspense>
        </TabsContent>

        <TabsContent value="workflow" className="space-y-6">
          <Suspense fallback={<AILoadingFallback />}>
            {activeProject?.id ? (
              <WorkflowOptimizer projectId={activeProject.id} />
            ) : (
              <div className="text-center py-12">
                <p className="text-gray-600">Please select a project to optimize workflow</p>
              </div>
            )}
          </Suspense>
        </TabsContent>

        <TabsContent value="usage" className="space-y-6">
          <Suspense fallback={<AILoadingFallback />}>
            <AIUsageDashboard userId={session.user.id} />
          </Suspense>
        </TabsContent>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <Card className="border-blue-200 bg-gradient-to-br from-blue-50 to-blue-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-blue-800">
                  <Lightbulb className="h-5 w-5" />
                  Smart Recommendations
                </CardTitle>
                <CardDescription className="text-blue-700">
                  AI-powered suggestions for your academic journey
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-blue-800">
                  <li>• Research direction guidance</li>
                  <li>• Timeline optimization</li>
                  <li>• Resource suggestions</li>
                  <li>• Methodology recommendations</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-green-200 bg-gradient-to-br from-green-50 to-green-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-800">
                  <BookOpen className="h-5 w-5" />
                  Personalized Learning
                </CardTitle>
                <CardDescription className="text-green-700">
                  Tailored learning paths based on your needs
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-green-800">
                  <li>• Skill gap analysis</li>
                  <li>• Curated learning resources</li>
                  <li>• Progress tracking</li>
                  <li>• Adaptive recommendations</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-purple-100">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-purple-800">
                  <Brain className="h-5 w-5" />
                  Intelligent Analysis
                </CardTitle>
                <CardDescription className="text-purple-700">
                  Advanced AI models for deep insights
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-purple-800">
                  <li>• Content analysis</li>
                  <li>• Performance prediction</li>
                  <li>• Risk assessment</li>
                  <li>• Quality evaluation</li>
                </ul>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>AI Service Tiers</CardTitle>
              <CardDescription>
                Choose the right AI tier for your academic needs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 border rounded-lg">
                  <h3 className="text-lg font-semibold mb-2">Free Tier</h3>
                  <p className="text-gray-600 mb-4">
                    Complete academic functionality with free AI models
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      Hugging Face Transformers
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      Local Ollama models
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      10,000 tokens/day
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      Basic recommendations
                    </li>
                  </ul>
                </div>

                <div className="p-6 border rounded-lg border-purple-200 bg-purple-50">
                  <h3 className="text-lg font-semibold mb-2 text-purple-800">Paid Tier</h3>
                  <p className="text-gray-700 mb-4">
                    Premium AI models for enhanced performance
                  </p>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      OpenAI GPT-4 & GPT-3.5
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      Advanced analysis models
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      100,000 tokens/day
                    </li>
                    <li className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                      Premium recommendations
                    </li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Getting Started with AI Features</CardTitle>
              <CardDescription>
                Quick guide to leveraging AI in your academic projects
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3">For Students</h4>
                  <ol className="space-y-2 text-sm list-decimal list-inside">
                    <li>Generate research direction recommendations</li>
                    <li>Create a personalized learning path</li>
                    <li>Get timeline optimization suggestions</li>
                    <li>Discover relevant academic resources</li>
                    <li>Track your AI usage and progress</li>
                  </ol>
                </div>
                <div>
                  <h4 className="font-semibold mb-3">For Lecturers</h4>
                  <ol className="space-y-2 text-sm list-decimal list-inside">
                    <li>Analyze student project proposals</li>
                    <li>Generate feedback suggestions</li>
                    <li>Identify at-risk students early</li>
                    <li>Optimize supervision workflows</li>
                    <li>Access AI-powered analytics</li>
                  </ol>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function AILoadingFallback() {
  return (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-purple-600" />
        <p className="text-gray-600">Loading AI features...</p>
      </div>
    </div>
  );
}