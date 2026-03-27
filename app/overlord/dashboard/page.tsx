'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Crown, 
  Shield, 
  Users, 
  Database, 
  Activity, 
  AlertTriangle, 
  Eye, 
  Settings, 
  LogOut,
  Server,
  Lock,
  Zap,
  TrendingUp,
  FileText,
  Clock,
  Globe,
  Cpu,
  HardDrive,
  Network,
  BarChart3
} from 'lucide-react';
import { OverlordSystemMetrics } from '@/components/overlord/system-metrics';
import { OverlordUserAnalytics } from '@/components/overlord/user-analytics';
import { OverlordSecurityMonitor } from '@/components/overlord/security-monitor';
import { OverlordDatabaseManager } from '@/components/overlord/database-manager';
import { OverlordSystemLogs } from '@/components/overlord/system-logs';
import { OverlordControlPanel } from '@/components/overlord/control-panel';

interface OverlordSession {
  username: string;
  loginTime: string;
  ip: string;
  expires: string;
}

export default function OverlordDashboard() {
  const [session, setSession] = useState<OverlordSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [systemStatus, setSystemStatus] = useState({
    status: 'operational',
    uptime: '99.9%',
    activeUsers: 0,
    totalUsers: 0,
    securityAlerts: 0,
    systemLoad: 0
  });
  const router = useRouter();

  useEffect(() => {
    checkSession();
    fetchSystemStatus();
    
    // Auto-refresh system status every 30 seconds
    const interval = setInterval(fetchSystemStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const checkSession = async () => {
    try {
      const token = localStorage.getItem('overlord_session');
      const expires = localStorage.getItem('overlord_expires');
      
      if (!token || !expires) {
        router.push('/overlord');
        return;
      }

      // Check if session expired
      if (new Date(expires) < new Date()) {
        localStorage.removeItem('overlord_session');
        localStorage.removeItem('overlord_expires');
        router.push('/overlord');
        return;
      }

      const response = await fetch('/api/overlord/session', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const sessionData = await response.json();
        setSession(sessionData);
      } else {
        router.push('/overlord');
      }
    } catch (error) {
      console.error('Session check failed:', error);
      router.push('/overlord');
    } finally {
      setLoading(false);
    }
  };

  const fetchSystemStatus = async () => {
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/system-status', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const status = await response.json();
        setSystemStatus(status);
      }
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('overlord_session');
    localStorage.removeItem('overlord_expires');
    router.push('/overlord');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white">Initializing Overlord Interface...</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'operational': return 'bg-green-500';
      case 'warning': return 'bg-yellow-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {/* Header */}
      <div className="border-b border-purple-500/20 bg-black/20 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                <Crown className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  OVERLORD CONTROL PANEL
                </h1>
                <p className="text-gray-400 text-sm">Supreme System Administration</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="text-right text-sm">
                <p className="text-white font-medium">{session?.username}</p>
                <p className="text-gray-400">IP: {session?.ip}</p>
              </div>
              <Button
                onClick={handleLogout}
                variant="outline"
                size="sm"
                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Logout
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* System Status Bar */}
      <div className="border-b border-purple-500/20 bg-black/10 backdrop-blur-xl">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(systemStatus.status)} animate-pulse`} />
                <span className="text-white font-medium">System {systemStatus.status.toUpperCase()}</span>
              </div>
              <div className="text-gray-300 text-sm">
                Uptime: {systemStatus.uptime}
              </div>
              <div className="text-gray-300 text-sm">
                Load: {systemStatus.systemLoad}%
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <Badge variant="outline" className="border-green-500/50 text-green-400">
                <Users className="w-3 h-3 mr-1" />
                {systemStatus.activeUsers} Active
              </Badge>
              <Badge variant="outline" className="border-blue-500/50 text-blue-400">
                <Database className="w-3 h-3 mr-1" />
                {systemStatus.totalUsers} Total Users
              </Badge>
              {systemStatus.securityAlerts > 0 && (
                <Badge variant="outline" className="border-red-500/50 text-red-400">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  {systemStatus.securityAlerts} Alerts
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-6 bg-black/30 border-purple-500/20">
            <TabsTrigger value="overview" className="data-[state=active]:bg-purple-600">
              <BarChart3 className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="users" className="data-[state=active]:bg-purple-600">
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
            <TabsTrigger value="security" className="data-[state=active]:bg-purple-600">
              <Shield className="w-4 h-4 mr-2" />
              Security
            </TabsTrigger>
            <TabsTrigger value="database" className="data-[state=active]:bg-purple-600">
              <Database className="w-4 h-4 mr-2" />
              Database
            </TabsTrigger>
            <TabsTrigger value="logs" className="data-[state=active]:bg-purple-600">
              <FileText className="w-4 h-4 mr-2" />
              Logs
            </TabsTrigger>
            <TabsTrigger value="control" className="data-[state=active]:bg-purple-600">
              <Settings className="w-4 h-4 mr-2" />
              Control
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Quick Stats */}
              <Card className="bg-black/30 border-purple-500/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
                    <Server className="w-4 h-4 mr-2" />
                    System Health
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStatus.uptime}</div>
                  <p className="text-xs text-gray-400">Uptime</p>
                </CardContent>
              </Card>

              <Card className="bg-black/30 border-purple-500/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
                    <Activity className="w-4 h-4 mr-2" />
                    Active Sessions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStatus.activeUsers}</div>
                  <p className="text-xs text-gray-400">Current users</p>
                </CardContent>
              </Card>

              <Card className="bg-black/30 border-purple-500/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
                    <AlertTriangle className="w-4 h-4 mr-2" />
                    Security Alerts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStatus.securityAlerts}</div>
                  <p className="text-xs text-gray-400">Active alerts</p>
                </CardContent>
              </Card>

              <Card className="bg-black/30 border-purple-500/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
                    <Cpu className="w-4 h-4 mr-2" />
                    System Load
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-white">{systemStatus.systemLoad}%</div>
                  <p className="text-xs text-gray-400">CPU usage</p>
                </CardContent>
              </Card>
            </div>

            <OverlordSystemMetrics />
          </TabsContent>

          <TabsContent value="users">
            <OverlordUserAnalytics />
          </TabsContent>

          <TabsContent value="security">
            <OverlordSecurityMonitor />
          </TabsContent>

          <TabsContent value="database">
            <OverlordDatabaseManager />
          </TabsContent>

          <TabsContent value="logs">
            <OverlordSystemLogs />
          </TabsContent>

          <TabsContent value="control">
            <OverlordControlPanel />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}