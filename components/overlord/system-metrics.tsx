'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { 
  Cpu, 
  HardDrive, 
  Activity, 
  Server, 
  Network, 
  Clock,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface SystemMetrics {
  cpu: {
    usage: number;
    cores: number;
    model: string;
  };
  memory: {
    total: number;
    free: number;
    usage: number;
  };
  system: {
    platform: string;
    arch: string;
    uptime: number;
    hostname: string;
  };
}

interface MetricHistory {
  timestamp: string;
  cpu: number;
  memory: number;
  network: number;
}

export function OverlordSystemMetrics() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [history, setHistory] = useState<MetricHistory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMetrics();
    
    // Update metrics every 5 seconds
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchMetrics = async () => {
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/system-status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMetrics(data.systemMetrics);
        
        // Add to history (keep last 20 points)
        const newPoint: MetricHistory = {
          timestamp: new Date().toLocaleTimeString(),
          cpu: data.systemMetrics.cpu.usage,
          memory: data.systemMetrics.memory.usage,
          network: Math.random() * 100 // Mock network usage
        };
        
        setHistory(prev => [...prev.slice(-19), newPoint]);
      }
    } catch (error) {
      console.error('Failed to fetch system metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatUptime = (seconds: number) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  };

  const getUsageColor = (usage: number) => {
    if (usage < 50) return 'text-green-400';
    if (usage < 80) return 'text-yellow-400';
    return 'text-red-400';
  };

  const getUsageBadgeColor = (usage: number) => {
    if (usage < 50) return 'bg-green-500/20 text-green-400 border-green-500/50';
    if (usage < 80) return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
    return 'bg-red-500/20 text-red-400 border-red-500/50';
  };

  const getTrendIcon = (current: number, previous: number) => {
    if (current > previous + 5) return <TrendingUp className="w-3 h-3 text-red-400" />;
    if (current < previous - 5) return <TrendingDown className="w-3 h-3 text-green-400" />;
    return <Minus className="w-3 h-3 text-gray-400" />;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="bg-black/30 border-purple-500/20">
            <CardHeader>
              <div className="h-4 bg-gray-700 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-8 bg-gray-700 rounded animate-pulse" />
                <div className="h-2 bg-gray-700 rounded animate-pulse" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!metrics) {
    return (
      <Card className="bg-black/30 border-purple-500/20">
        <CardContent className="p-6">
          <p className="text-gray-400 text-center">Failed to load system metrics</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Real-time Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* CPU Usage */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center justify-between">
              <div className="flex items-center">
                <Cpu className="w-4 h-4 mr-2" />
                CPU Usage
              </div>
              {history.length > 1 && getTrendIcon(
                metrics.cpu.usage, 
                history[history.length - 2]?.cpu || 0
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getUsageColor(metrics.cpu.usage)}`}>
                  {metrics.cpu.usage}%
                </span>
                <Badge className={getUsageBadgeColor(metrics.cpu.usage)}>
                  {metrics.cpu.cores} cores
                </Badge>
              </div>
              <Progress value={metrics.cpu.usage} className="h-2" />
              <p className="text-xs text-gray-400 truncate">{metrics.cpu.model}</p>
            </div>
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center justify-between">
              <div className="flex items-center">
                <HardDrive className="w-4 h-4 mr-2" />
                Memory Usage
              </div>
              {history.length > 1 && getTrendIcon(
                metrics.memory.usage, 
                history[history.length - 2]?.memory || 0
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-2xl font-bold ${getUsageColor(metrics.memory.usage)}`}>
                  {metrics.memory.usage}%
                </span>
                <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/50">
                  {metrics.memory.total}GB
                </Badge>
              </div>
              <Progress value={metrics.memory.usage} className="h-2" />
              <p className="text-xs text-gray-400">
                {metrics.memory.free}GB free of {metrics.memory.total}GB
              </p>
            </div>
          </CardContent>
        </Card>

        {/* System Info */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Server className="w-4 h-4 mr-2" />
              System Info
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold text-white">
                  {metrics.system.platform}
                </span>
                <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50">
                  {metrics.system.arch}
                </Badge>
              </div>
              <p className="text-xs text-gray-400 truncate">
                Host: {metrics.system.hostname}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Uptime */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Clock className="w-4 h-4 mr-2" />
              System Uptime
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="text-2xl font-bold text-white">
                {formatUptime(metrics.system.uptime)}
              </div>
              <Badge className="bg-green-500/20 text-green-400 border-green-500/50">
                <Activity className="w-3 h-3 mr-1" />
                Online
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU & Memory Chart */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Activity className="w-5 h-5 mr-2" />
              Performance History
            </CardTitle>
            <CardDescription className="text-gray-400">
              Real-time CPU and Memory usage over time
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    dataKey="timestamp" 
                    stroke="#9CA3AF"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="#9CA3AF"
                    fontSize={12}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="cpu" 
                    stroke="#8B5CF6" 
                    strokeWidth={2}
                    name="CPU %"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="memory" 
                    stroke="#06B6D4" 
                    strokeWidth={2}
                    name="Memory %"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Network Activity */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <Network className="w-5 h-5 mr-2" />
              Network Activity
            </CardTitle>
            <CardDescription className="text-gray-400">
              Network throughput and connection status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    dataKey="timestamp" 
                    stroke="#9CA3AF"
                    fontSize={12}
                  />
                  <YAxis 
                    stroke="#9CA3AF"
                    fontSize={12}
                    domain={[0, 100]}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="network"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.3}
                    name="Network %"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}