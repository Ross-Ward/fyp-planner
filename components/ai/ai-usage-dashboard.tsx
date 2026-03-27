'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, 
  Zap, 
  DollarSign, 
  TrendingUp, 
  Clock, 
  BarChart3,
  Loader2,
  AlertTriangle,
  CheckCircle,
  Crown
} from 'lucide-react';
import { toast } from 'sonner';

interface UsageStats {
  totalTokens: number;
  totalCost: number;
  totalRequests: number;
  dailyUsage: Array<{
    date: string;
    tokensUsed: number;
    cost: number;
    requestCount: number;
    modelId: string;
  }>;
  averageTokensPerRequest: number;
  averageCostPerRequest: number;
}

interface AIModel {
  id: string;
  name: string;
  provider: string;
  tier: 'free' | 'paid';
  capabilities: Array<{
    type: string;
    quality: string;
    speed: string;
  }>;
  costPerToken?: number;
  maxTokens: number;
  description: string;
}

interface AIUsageDashboardProps {
  userId: string;
}

const USAGE_LIMITS = {
  free: {
    dailyTokens: 10000,
    monthlyTokens: 100000,
    dailyCost: 0,
    monthlyCost: 0
  },
  paid: {
    dailyTokens: 100000,
    monthlyTokens: 1000000,
    dailyCost: 10,
    monthlyCost: 100
  }
};

export function AIUsageDashboard({ userId }: AIUsageDashboardProps) {
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [availableModels, setAvailableModels] = useState<AIModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [userTier, setUserTier] = useState<'free' | 'paid'>('free');
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const [usageResponse, modelsResponse] = await Promise.all([
        fetch('/api/ai/usage'),
        fetch('/api/ai/models')
      ]);

      if (!usageResponse.ok || !modelsResponse.ok) {
        throw new Error('Failed to fetch AI data');
      }

      const [usageData, modelsData] = await Promise.all([
        usageResponse.json(),
        modelsResponse.json()
      ]);

      setUsageStats(usageData);
      setAvailableModels(modelsData.models);
    } catch (error) {
      console.error('Error fetching AI data:', error);
      toast.error('Failed to load AI usage data');
    } finally {
      setLoading(false);
    }
  };

  const upgradeTier = async (tier: 'free' | 'paid') => {
    try {
      setUpgrading(true);
      
      const response = await fetch('/api/ai/usage', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier })
      });

      if (!response.ok) throw new Error('Failed to upgrade tier');

      setUserTier(tier);
      toast.success(`Successfully upgraded to ${tier} tier`);
      
      // Refresh data
      await fetchData();
    } catch (error) {
      console.error('Error upgrading tier:', error);
      toast.error('Failed to upgrade tier');
    } finally {
      setUpgrading(false);
    }
  };

  const calculateUsagePercentage = (used: number, limit: number) => {
    return Math.min((used / limit) * 100, 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 70) return 'text-yellow-600';
    return 'text-green-600';
  };

  const limits = USAGE_LIMITS[userTier];
  const dailyTokensUsed = usageStats?.dailyUsage
    .filter(usage => new Date(usage.date).toDateString() === new Date().toDateString())
    .reduce((sum, usage) => sum + usage.tokensUsed, 0) || 0;
  
  const monthlyTokensUsed = usageStats?.totalTokens || 0;
  const dailyCostUsed = usageStats?.dailyUsage
    .filter(usage => new Date(usage.date).toDateString() === new Date().toDateString())
    .reduce((sum, usage) => sum + usage.cost, 0) || 0;
  
  const monthlyCostUsed = usageStats?.totalCost || 0;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin" />
        <span className="ml-2">Loading AI usage data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            AI Usage Dashboard
          </h2>
          <p className="text-gray-600 mt-1">
            Monitor your AI service usage and manage your subscription
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Badge 
            variant={userTier === 'paid' ? 'default' : 'secondary'}
            className={userTier === 'paid' ? 'bg-purple-100 text-purple-800' : ''}
          >
            {userTier === 'paid' && <Crown className="h-3 w-3 mr-1" />}
            {userTier.toUpperCase()} TIER
          </Badge>
          
          {userTier === 'free' && (
            <Button
              onClick={() => upgradeTier('paid')}
              disabled={upgrading}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {upgrading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Crown className="h-4 w-4 mr-2" />
              )}
              Upgrade to Paid
            </Button>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="models">Available Models</TabsTrigger>
          <TabsTrigger value="analytics">Usage Analytics</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Daily Tokens</CardTitle>
                <Zap className="h-4 w-4 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{dailyTokensUsed.toLocaleString()}</div>
                <div className="text-xs text-gray-500 mb-2">
                  of {limits.dailyTokens.toLocaleString()} limit
                </div>
                <Progress 
                  value={calculateUsagePercentage(dailyTokensUsed, limits.dailyTokens)} 
                  className="h-2"
                />
                <p className={`text-xs mt-1 ${getUsageColor(calculateUsagePercentage(dailyTokensUsed, limits.dailyTokens))}`}>
                  {Math.round(calculateUsagePercentage(dailyTokensUsed, limits.dailyTokens))}% used
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Monthly Tokens</CardTitle>
                <BarChart3 className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{monthlyTokensUsed.toLocaleString()}</div>
                <div className="text-xs text-gray-500 mb-2">
                  of {limits.monthlyTokens.toLocaleString()} limit
                </div>
                <Progress 
                  value={calculateUsagePercentage(monthlyTokensUsed, limits.monthlyTokens)} 
                  className="h-2"
                />
                <p className={`text-xs mt-1 ${getUsageColor(calculateUsagePercentage(monthlyTokensUsed, limits.monthlyTokens))}`}>
                  {Math.round(calculateUsagePercentage(monthlyTokensUsed, limits.monthlyTokens))}% used
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Daily Cost</CardTitle>
                <DollarSign className="h-4 w-4 text-yellow-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${dailyCostUsed.toFixed(2)}</div>
                <div className="text-xs text-gray-500 mb-2">
                  of ${limits.dailyCost} limit
                </div>
                <Progress 
                  value={limits.dailyCost > 0 ? calculateUsagePercentage(dailyCostUsed, limits.dailyCost) : 0} 
                  className="h-2"
                />
                <p className={`text-xs mt-1 ${limits.dailyCost > 0 ? getUsageColor(calculateUsagePercentage(dailyCostUsed, limits.dailyCost)) : 'text-green-600'}`}>
                  {limits.dailyCost > 0 ? Math.round(calculateUsagePercentage(dailyCostUsed, limits.dailyCost)) : 0}% used
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageStats?.totalRequests || 0}</div>
                <p className="text-xs text-gray-500">
                  Avg {usageStats?.averageTokensPerRequest.toFixed(0) || 0} tokens/request
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Usage Warnings */}
          <div className="space-y-2">
            {calculateUsagePercentage(dailyTokensUsed, limits.dailyTokens) >= 90 && (
              <Card className="border-red-200 bg-red-50">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-red-800">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">Daily token limit almost reached</span>
                  </div>
                  <p className="text-sm text-red-700 mt-1">
                    Consider upgrading to paid tier for higher limits.
                  </p>
                </CardContent>
              </Card>
            )}

            {userTier === 'free' && monthlyTokensUsed > 50000 && (
              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2 text-blue-800">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">Heavy AI usage detected</span>
                  </div>
                  <p className="text-sm text-blue-700 mt-1">
                    Upgrade to paid tier for premium models and higher limits.
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="models" className="space-y-4">
          <div className="grid gap-4">
            {availableModels.map((model) => (
              <Card key={model.id} className={`${model.tier === 'paid' ? 'border-purple-200' : 'border-gray-200'}`}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        {model.name}
                        {model.tier === 'paid' && <Crown className="h-4 w-4 text-purple-600" />}
                      </CardTitle>
                      <CardDescription>{model.description}</CardDescription>
                    </div>
                    <div className="text-right">
                      <Badge variant={model.tier === 'paid' ? 'default' : 'secondary'}>
                        {model.tier.toUpperCase()}
                      </Badge>
                      <p className="text-sm text-gray-500 mt-1">
                        {model.provider}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="font-medium">Max Tokens:</span>
                      <p className="text-gray-600">{model.maxTokens.toLocaleString()}</p>
                    </div>
                    {model.costPerToken && (
                      <div>
                        <span className="font-medium">Cost per Token:</span>
                        <p className="text-gray-600">${model.costPerToken.toFixed(6)}</p>
                      </div>
                    )}
                    <div>
                      <span className="font-medium">Capabilities:</span>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {model.capabilities.slice(0, 2).map((cap, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {cap.type}
                          </Badge>
                        ))}
                        {model.capabilities.length > 2 && (
                          <Badge variant="outline" className="text-xs">
                            +{model.capabilities.length - 2}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Usage Trends</CardTitle>
              <CardDescription>Your AI usage over the past 30 days</CardDescription>
            </CardHeader>
            <CardContent>
              {usageStats?.dailyUsage && usageStats.dailyUsage.length > 0 ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className="text-2xl font-bold text-blue-600">
                        {usageStats.averageTokensPerRequest.toFixed(0)}
                      </div>
                      <div className="text-blue-800">Avg Tokens/Request</div>
                    </div>
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        ${usageStats.averageCostPerRequest.toFixed(4)}
                      </div>
                      <div className="text-green-800">Avg Cost/Request</div>
                    </div>
                    <div className="text-center p-4 bg-purple-50 rounded-lg">
                      <div className="text-2xl font-bold text-purple-600">
                        {usageStats.dailyUsage.length}
                      </div>
                      <div className="text-purple-800">Active Days</div>
                    </div>
                  </div>
                  
                  <div className="mt-6">
                    <h4 className="font-medium mb-3">Recent Usage</h4>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {usageStats.dailyUsage.slice(-10).reverse().map((usage, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <div>
                            <span className="font-medium">
                              {new Date(usage.date).toLocaleDateString()}
                            </span>
                            <span className="text-sm text-gray-500 ml-2">
                              {usage.modelId}
                            </span>
                          </div>
                          <div className="text-right text-sm">
                            <div>{usage.tokensUsed.toLocaleString()} tokens</div>
                            <div className="text-gray-500">${usage.cost.toFixed(4)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Clock className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <p>No usage data available yet.</p>
                  <p className="text-sm">Start using AI features to see analytics here.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}