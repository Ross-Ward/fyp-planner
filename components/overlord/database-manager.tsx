'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Database, 
  HardDrive, 
  Activity, 
  RefreshCw, 
  Download,
  Upload,
  Trash2,
  AlertTriangle,
  CheckCircle,
  Clock,
  BarChart3,
  Zap
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface DatabaseMetrics {
  connectionStatus: 'connected' | 'disconnected' | 'error';
  totalSize: number;
  usedSize: number;
  freeSize: number;
  totalTables: number;
  totalRecords: number;
  queryPerformance: {
    avgResponseTime: number;
    slowQueries: number;
    totalQueries: number;
  };
  tableStats: {
    name: string;
    records: number;
    size: number;
    lastUpdated: string;
  }[];
  recentBackups: {
    id: string;
    timestamp: string;
    size: number;
    status: 'completed' | 'failed' | 'in_progress';
    type: 'full' | 'incremental';
  }[];
  maintenanceTasks: {
    id: string;
    name: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    lastRun: string;
    nextRun: string;
  }[];
}

const COLORS = ['#8B5CF6', '#06B6D4', '#10B981', '#F59E0B', '#EF4444'];

export function OverlordDatabaseManager() {
  const [metrics, setMetrics] = useState<DatabaseMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState<string | null>(null);

  useEffect(() => {
    fetchDatabaseMetrics();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchDatabaseMetrics, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchDatabaseMetrics = async () => {
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/database-metrics', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setMetrics(data);
      }
    } catch (error) {
      console.error('Failed to fetch database metrics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDatabaseOperation = async (operation: string, params?: any) => {
    setOperationLoading(operation);
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/database-operations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ operation, params })
      });

      if (response.ok) {
        fetchDatabaseMetrics(); // Refresh data
      }
    } catch (error) {
      console.error('Database operation failed:', error);
    } finally {
      setOperationLoading(null);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
      case 'completed':
        return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'disconnected':
      case 'failed':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      case 'in_progress':
      case 'running':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'pending':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
      case 'completed':
        return <CheckCircle className="w-4 h-4" />;
      case 'disconnected':
      case 'failed':
        return <AlertTriangle className="w-4 h-4" />;
      case 'in_progress':
      case 'running':
        return <RefreshCw className="w-4 h-4 animate-spin" />;
      case 'pending':
        return <Clock className="w-4 h-4" />;
      default:
        return <Activity className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {[...Array(3)].map((_, i) => (
          <Card key={i} className="bg-black/30 border-purple-500/20">
            <CardHeader>
              <div className="h-4 bg-gray-700 rounded animate-pulse" />
            </CardHeader>
            <CardContent>
              <div className="h-32 bg-gray-700 rounded animate-pulse" />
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
          <p className="text-gray-400 text-center">Failed to load database metrics</p>
        </CardContent>
      </Card>
    );
  }

  const usagePercentage = (metrics.usedSize / metrics.totalSize) * 100;

  return (
    <div className="space-y-6">
      {/* Database Status Alert */}
      {metrics.connectionStatus !== 'connected' && (
        <Alert className="border-red-500/50 bg-red-500/10">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-400">
            <strong>Database Connection Issue:</strong> The database is currently {metrics.connectionStatus}. 
            Some operations may be unavailable.
          </AlertDescription>
        </Alert>
      )}

      {/* Database Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Database className="w-4 h-4 mr-2" />
              Connection Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Badge className={getStatusColor(metrics.connectionStatus)}>
                {getStatusIcon(metrics.connectionStatus)}
                <span className="ml-1">{metrics.connectionStatus}</span>
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <HardDrive className="w-4 h-4 mr-2" />
              Storage Usage
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{usagePercentage.toFixed(1)}%</div>
            <p className="text-xs text-gray-400">{formatBytes(metrics.usedSize)} / {formatBytes(metrics.totalSize)}</p>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <BarChart3 className="w-4 h-4 mr-2" />
              Total Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{metrics.totalRecords.toLocaleString()}</div>
            <p className="text-xs text-gray-400">{metrics.totalTables} tables</p>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Zap className="w-4 h-4 mr-2" />
              Query Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{metrics.queryPerformance.avgResponseTime}ms</div>
            <p className="text-xs text-gray-400">{metrics.queryPerformance.slowQueries} slow queries</p>
          </CardContent>
        </Card>
      </div>

      {/* Database Operations */}
      <Card className="bg-black/30 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Database className="w-5 h-5 mr-2" />
            Database Operations
          </CardTitle>
          <CardDescription className="text-gray-400">
            Manage database backups, maintenance, and optimization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              onClick={() => handleDatabaseOperation('backup')}
              disabled={operationLoading === 'backup'}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {operationLoading === 'backup' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Create Backup
            </Button>

            <Button
              onClick={() => handleDatabaseOperation('optimize')}
              disabled={operationLoading === 'optimize'}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {operationLoading === 'optimize' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Optimize Tables
            </Button>

            <Button
              onClick={() => handleDatabaseOperation('cleanup')}
              disabled={operationLoading === 'cleanup'}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {operationLoading === 'cleanup' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              Cleanup Old Data
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table Statistics and Storage Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Table Statistics */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Table Statistics
            </CardTitle>
            <CardDescription className="text-gray-400">
              Record count and size by table
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.tableStats}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                  <XAxis 
                    dataKey="name" 
                    stroke="#9CA3AF"
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    stroke="#9CA3AF"
                    fontSize={12}
                  />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: '#1F2937',
                      border: '1px solid #374151',
                      borderRadius: '8px'
                    }}
                    formatter={(value, name) => [
                      name === 'records' ? value.toLocaleString() : formatBytes(value as number),
                      name === 'records' ? 'Records' : 'Size'
                    ]}
                  />
                  <Bar 
                    dataKey="records" 
                    fill="#8B5CF6"
                    name="records"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Storage Distribution */}
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center">
              <HardDrive className="w-5 h-5 mr-2" />
              Storage Distribution
            </CardTitle>
            <CardDescription className="text-gray-400">
              Database storage usage by table
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.tableStats.slice(0, 5)} // Top 5 tables
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, size }) => `${name}: ${formatBytes(size)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="size"
                  >
                    {metrics.tableStats.slice(0, 5).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    formatter={(value) => formatBytes(value as number)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Backups */}
      <Card className="bg-black/30 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Download className="w-5 h-5 mr-2" />
            Recent Backups
          </CardTitle>
          <CardDescription className="text-gray-400">
            Database backup history and status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics.recentBackups.map((backup) => (
              <div key={backup.id} className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-purple-500/10">
                <div className="flex items-center space-x-4">
                  <Badge className={getStatusColor(backup.status)}>
                    {getStatusIcon(backup.status)}
                    <span className="ml-1">{backup.status}</span>
                  </Badge>
                  <div>
                    <div className="text-white font-medium">
                      {backup.type === 'full' ? 'Full Backup' : 'Incremental Backup'}
                    </div>
                    <div className="text-gray-400 text-sm flex items-center space-x-4">
                      <span>{backup.timestamp}</span>
                      <span>{formatBytes(backup.size)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-blue-500/50 text-blue-400 hover:bg-blue-500/10"
                    onClick={() => handleDatabaseOperation('download_backup', { id: backup.id })}
                  >
                    <Download className="w-3 h-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                    onClick={() => handleDatabaseOperation('delete_backup', { id: backup.id })}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {metrics.recentBackups.length === 0 && (
            <div className="text-center py-8 text-gray-400">
              <Database className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No recent backups found.</p>
              <p className="text-sm">Create your first backup to get started.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Maintenance Tasks */}
      <Card className="bg-black/30 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Activity className="w-5 h-5 mr-2" />
            Maintenance Tasks
          </CardTitle>
          <CardDescription className="text-gray-400">
            Scheduled database maintenance and optimization tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {metrics.maintenanceTasks.map((task) => (
              <div key={task.id} className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-purple-500/10">
                <div className="flex items-center space-x-4">
                  <Badge className={getStatusColor(task.status)}>
                    {getStatusIcon(task.status)}
                    <span className="ml-1">{task.status}</span>
                  </Badge>
                  <div>
                    <div className="text-white font-medium">{task.name}</div>
                    <div className="text-gray-400 text-sm flex items-center space-x-4">
                      <span>Last run: {task.lastRun}</span>
                      <span>Next run: {task.nextRun}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-green-500/50 text-green-400 hover:bg-green-500/10"
                    onClick={() => handleDatabaseOperation('run_maintenance', { id: task.id })}
                    disabled={task.status === 'running'}
                  >
                    {task.status === 'running' ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                      <Zap className="w-3 h-3" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}