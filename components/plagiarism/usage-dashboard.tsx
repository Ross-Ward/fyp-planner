'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
  Activity, 
  CreditCard, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle,
  Zap,
  Crown
} from 'lucide-react';

interface UsageDashboardProps {
  className?: string;
}

export function UsageDashboard({ className }: UsageDashboardProps) {
  const [timeframe, setTimeframe] = useState<'day' | 'week' | 'month'>('month');
  const [usageData, setUsageData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadUsageData();
  }, [timeframe]);

  const loadUsageData = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/plagiarism/usage?timeframe=${timeframe}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load usage data');
      }

      setUsageData(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgradeTier = async () => {
    try {
      const response = await fetch('/api/plagiarism/usage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          serviceTier: 'PREMIUM',
        }),
      });

      if (response.ok) {
        await loadUsageData(); // Refresh data
      }
    } catch (err) {
      console.error('Failed to upgrade tier:', err);
    }
  };

  if (isLoading) {
    return (
      <div className={`space-y-6 ${className}`}>
        <Card>
          <CardContent className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-gray-200 rounded w-1/4"></div>
              <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              <div className="h-32 bg-gray-200 rounded"></div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive" className={className}>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const { usage, limits, tier } = usageData || {};

  // Prepare chart data
  const chartData = Object.entries(usage || {}).map(([service, data]: [string, any]) => ({
    service: service.replace('_', ' '),
    requests: data.requests,
    credits: data.creditsUsed,
    cost: data.totalCost,
  }));

  const pieData = Object.entries(usage || {}).map(([service, data]: [string, any]) => ({
    name: service.replace('_', ' '),
    value: data.requests,
  }));

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  const getTotalUsage = () => {
    return Object.values(usage || {}).reduce((total: number, data: any) => total + data.requests, 0);
  };

  const getTotalCredits = () => {
    return Object.values(usage || {}).reduce((total: number, data: any) => total + data.creditsUsed, 0);
  };

  const getTotalCost = () => {
    return Object.values(usage || {}).reduce((total: number, data: any) => total + data.totalCost, 0);
  };

  const getUsagePercentage = (used: number, limit: number) => {
    return limit > 0 ? Math.min((used / limit) * 100, 100) : 0;
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-yellow-600';
    return 'text-green-600';
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Service Usage Dashboard</h2>
          <p className="text-muted-foreground">
            Monitor your plagiarism detection and writing assistance usage
          </p>
        </div>
        <div className="flex items-center gap-4">
          <Select value={timeframe} onValueChange={(value: any) => setTimeframe(value)}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Last Day</SelectItem>
              <SelectItem value="week">Last Week</SelectItem>
              <SelectItem value="month">Last Month</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant={tier === 'PREMIUM' ? 'default' : 'secondary'} className="flex items-center gap-1">
            {tier === 'PREMIUM' ? <Crown className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
            {tier} Tier
          </Badge>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-500" />
              <div className="text-sm font-medium">Total Requests</div>
            </div>
            <div className="text-2xl font-bold mt-2">{getTotalUsage()}</div>
            <div className="text-xs text-muted-foreground">
              This {timeframe}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-green-500" />
              <div className="text-sm font-medium">Credits Used</div>
            </div>
            <div className="text-2xl font-bold mt-2">{getTotalCredits()}</div>
            <div className="text-xs text-muted-foreground">
              This {timeframe}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-purple-500" />
              <div className="text-sm font-medium">Total Cost</div>
            </div>
            <div className="text-2xl font-bold mt-2">
              ${getTotalCost().toFixed(2)}
            </div>
            <div className="text-xs text-muted-foreground">
              This {timeframe}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-orange-500" />
              <div className="text-sm font-medium">Services Used</div>
            </div>
            <div className="text-2xl font-bold mt-2">
              {Object.keys(usage || {}).length}
            </div>
            <div className="text-xs text-muted-foreground">
              Different services
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Usage Limits */}
      <Card>
        <CardHeader>
          <CardTitle>Usage Limits</CardTitle>
          <CardDescription>
            Track your usage against tier limits
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Plagiarism Checks</span>
                <span className="text-sm text-muted-foreground">
                  {(usage?.DIFFCHECKER?.requests || 0) + (usage?.TURNITIN?.requests || 0) + (usage?.COPYSCAPE?.requests || 0)} / {limits?.plagiarismChecks}
                </span>
              </div>
              <Progress 
                value={getUsagePercentage(
                  (usage?.DIFFCHECKER?.requests || 0) + (usage?.TURNITIN?.requests || 0) + (usage?.COPYSCAPE?.requests || 0),
                  limits?.plagiarismChecks || 1
                )}
                className="h-2"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium">Grammar Checks</span>
                <span className="text-sm text-muted-foreground">
                  {(usage?.LANGUAGETOOL?.requests || 0) + (usage?.GRAMMARLY?.requests || 0)} / {limits?.grammarChecks}
                </span>
              </div>
              <Progress 
                value={getUsagePercentage(
                  (usage?.LANGUAGETOOL?.requests || 0) + (usage?.GRAMMARLY?.requests || 0),
                  limits?.grammarChecks || 1
                )}
                className="h-2"
              />
            </div>
          </div>

          {tier === 'FREE' && (
            <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div>
                <div className="font-medium text-blue-900">Upgrade to Premium</div>
                <div className="text-sm text-blue-700">
                  Get higher limits, advanced features, and priority support
                </div>
              </div>
              <Button onClick={handleUpgradeTier} size="sm">
                <Crown className="h-4 w-4 mr-2" />
                Upgrade
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Usage by Service</CardTitle>
            <CardDescription>
              Number of requests per service
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="service" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="requests" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Service Distribution</CardTitle>
            <CardDescription>
              Breakdown of service usage
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Service Details */}
      <Card>
        <CardHeader>
          <CardTitle>Service Details</CardTitle>
          <CardDescription>
            Detailed breakdown of usage by service
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Object.entries(usage || {}).map(([service, data]: [string, any]) => (
              <div key={service} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                  <div>
                    <div className="font-medium">{service.replace('_', ' ')}</div>
                    <div className="text-sm text-muted-foreground">
                      {data.requests} requests • {data.creditsUsed} credits
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-medium">${data.totalCost.toFixed(2)}</div>
                  <div className="text-sm text-muted-foreground">Total cost</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}