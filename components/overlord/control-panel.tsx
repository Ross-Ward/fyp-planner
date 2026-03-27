'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Settings, 
  Power, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle,
  Zap,
  Shield,
  Database,
  Server,
  Globe,
  Lock,
  Users,
  Activity,
  Trash2,
  Download,
  Upload
} from 'lucide-react';

interface SystemControl {
  id: string;
  name: string;
  description: string;
  status: 'enabled' | 'disabled' | 'maintenance';
  category: 'system' | 'security' | 'database' | 'network' | 'users';
  critical: boolean;
  value?: string | number | boolean;
  type: 'toggle' | 'action' | 'input';
}

interface SystemStatus {
  maintenanceMode: boolean;
  debugMode: boolean;
  registrationEnabled: boolean;
  systemHealth: 'healthy' | 'warning' | 'critical';
  activeConnections: number;
  systemLoad: number;
  controls: SystemControl[];
}

export function OverlordControlPanel() {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [operationLoading, setOperationLoading] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<string | null>(null);

  useEffect(() => {
    fetchSystemStatus();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchSystemStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchSystemStatus = async () => {
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/system-control', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setStatus(data);
      }
    } catch (error) {
      console.error('Failed to fetch system status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSystemControl = async (controlId: string, action: string, value?: any) => {
    setOperationLoading(controlId);
    try {
      const token = localStorage.getItem('overlord_session');
      const response = await fetch('/api/overlord/system-control', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ controlId, action, value })
      });

      if (response.ok) {
        fetchSystemStatus(); // Refresh data
        setConfirmAction(null);
      }
    } catch (error) {
      console.error('System control failed:', error);
    } finally {
      setOperationLoading(null);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'system': return <Server className="w-4 h-4" />;
      case 'security': return <Shield className="w-4 h-4" />;
      case 'database': return <Database className="w-4 h-4" />;
      case 'network': return <Globe className="w-4 h-4" />;
      case 'users': return <Users className="w-4 h-4" />;
      default: return <Settings className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'enabled':
      case 'healthy':
        return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'disabled':
        return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
      case 'maintenance':
      case 'warning':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50';
      case 'critical':
        return 'bg-red-500/20 text-red-400 border-red-500/50';
      default:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'enabled':
      case 'healthy':
        return <CheckCircle className="w-4 h-4" />;
      case 'disabled':
        return <Power className="w-4 h-4" />;
      case 'maintenance':
      case 'warning':
        return <AlertTriangle className="w-4 h-4" />;
      case 'critical':
        return <AlertTriangle className="w-4 h-4" />;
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

  if (!status) {
    return (
      <Card className="bg-black/30 border-purple-500/20">
        <CardContent className="p-6">
          <p className="text-gray-400 text-center">Failed to load system control panel</p>
        </CardContent>
      </Card>
    );
  }

  const controlsByCategory = status.controls.reduce((acc, control) => {
    if (!acc[control.category]) {
      acc[control.category] = [];
    }
    acc[control.category].push(control);
    return acc;
  }, {} as Record<string, SystemControl[]>);

  return (
    <div className="space-y-6">
      {/* System Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Activity className="w-4 h-4 mr-2" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className={getStatusColor(status.systemHealth)}>
              {getStatusIcon(status.systemHealth)}
              <span className="ml-1">{status.systemHealth}</span>
            </Badge>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Globe className="w-4 h-4 mr-2" />
              Active Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{status.activeConnections}</div>
            <p className="text-xs text-gray-400">Current sessions</p>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Zap className="w-4 h-4 mr-2" />
              System Load
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">{status.systemLoad}%</div>
            <p className="text-xs text-gray-400">CPU usage</p>
          </CardContent>
        </Card>

        <Card className="bg-black/30 border-purple-500/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-300 flex items-center">
              <Settings className="w-4 h-4 mr-2" />
              Maintenance Mode
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className={status.maintenanceMode ? getStatusColor('warning') : getStatusColor('enabled')}>
              {status.maintenanceMode ? 'Active' : 'Inactive'}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* System Alerts */}
      {status.systemHealth === 'critical' && (
        <Alert className="border-red-500/50 bg-red-500/10">
          <AlertTriangle className="h-4 w-4 text-red-400" />
          <AlertDescription className="text-red-400">
            <strong>Critical System Alert:</strong> System health is critical. Immediate attention required.
          </AlertDescription>
        </Alert>
      )}

      {status.maintenanceMode && (
        <Alert className="border-yellow-500/50 bg-yellow-500/10">
          <AlertTriangle className="h-4 w-4 text-yellow-400" />
          <AlertDescription className="text-yellow-400">
            <strong>Maintenance Mode Active:</strong> System is currently in maintenance mode. User access may be limited.
          </AlertDescription>
        </Alert>
      )}

      {/* Quick Actions */}
      <Card className="bg-black/30 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Zap className="w-5 h-5 mr-2" />
            Quick Actions
          </CardTitle>
          <CardDescription className="text-gray-400">
            Emergency system controls and critical operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Button
              onClick={() => setConfirmAction('maintenance')}
              className={`${status.maintenanceMode ? 'bg-green-600 hover:bg-green-700' : 'bg-yellow-600 hover:bg-yellow-700'} text-white`}
            >
              <Settings className="w-4 h-4 mr-2" />
              {status.maintenanceMode ? 'Exit Maintenance' : 'Enter Maintenance'}
            </Button>

            <Button
              onClick={() => setConfirmAction('restart')}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Restart System
            </Button>

            <Button
              onClick={() => setConfirmAction('emergency_shutdown')}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              <Power className="w-4 h-4 mr-2" />
              Emergency Shutdown
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* System Controls by Category */}
      {Object.entries(controlsByCategory).map(([category, controls]) => (
        <Card key={category} className="bg-black/30 border-purple-500/20">
          <CardHeader>
            <CardTitle className="text-white flex items-center capitalize">
              {getCategoryIcon(category)}
              <span className="ml-2">{category} Controls</span>
            </CardTitle>
            <CardDescription className="text-gray-400">
              Manage {category} settings and configurations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {controls.map((control) => (
                <div key={control.id} className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-purple-500/10">
                  <div className="flex items-center space-x-4 flex-1">
                    <Badge className={getStatusColor(control.status)}>
                      {getStatusIcon(control.status)}
                      <span className="ml-1">{control.status}</span>
                    </Badge>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-white font-medium">{control.name}</span>
                        {control.critical && (
                          <Badge className="bg-red-500/20 text-red-400 border-red-500/50 text-xs">
                            Critical
                          </Badge>
                        )}
                      </div>
                      <p className="text-gray-400 text-sm">{control.description}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {control.type === 'toggle' && (
                      <Switch
                        checked={control.status === 'enabled'}
                        onCheckedChange={(checked) => 
                          handleSystemControl(control.id, 'toggle', checked)
                        }
                        disabled={operationLoading === control.id}
                      />
                    )}
                    
                    {control.type === 'input' && (
                      <div className="flex items-center space-x-2">
                        <Input
                          type="text"
                          value={control.value as string || ''}
                          onChange={(e) => 
                            handleSystemControl(control.id, 'update', e.target.value)
                          }
                          className="w-32 bg-black/30 border-purple-500/30 text-white"
                          disabled={operationLoading === control.id}
                        />
                      </div>
                    )}
                    
                    {control.type === 'action' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleSystemControl(control.id, 'execute')}
                        disabled={operationLoading === control.id}
                        className="border-purple-500/50 text-purple-400 hover:bg-purple-500/10"
                      >
                        {operationLoading === control.id ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Zap className="w-3 h-3" />
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {/* System Operations */}
      <Card className="bg-black/30 border-purple-500/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center">
            <Database className="w-5 h-5 mr-2" />
            System Operations
          </CardTitle>
          <CardDescription className="text-gray-400">
            Advanced system maintenance and data operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Button
              onClick={() => handleSystemControl('system', 'backup')}
              disabled={operationLoading === 'backup'}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {operationLoading === 'backup' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              System Backup
            </Button>

            <Button
              onClick={() => handleSystemControl('system', 'restore')}
              disabled={operationLoading === 'restore'}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {operationLoading === 'restore' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Upload className="w-4 h-4 mr-2" />
              )}
              System Restore
            </Button>

            <Button
              onClick={() => handleSystemControl('system', 'cleanup')}
              disabled={operationLoading === 'cleanup'}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {operationLoading === 'cleanup' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4 mr-2" />
              )}
              System Cleanup
            </Button>

            <Button
              onClick={() => handleSystemControl('system', 'optimize')}
              disabled={operationLoading === 'optimize'}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {operationLoading === 'optimize' ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Optimize System
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <Card className="bg-black/90 border-red-500/20 max-w-md w-full">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2 text-red-400" />
                Confirm Critical Action
              </CardTitle>
              <CardDescription className="text-gray-400">
                This action will affect system operations. Are you sure?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-white">
                You are about to: <strong>{confirmAction.replace('_', ' ')}</strong>
              </p>
              <div className="flex items-center space-x-2">
                <Button
                  onClick={() => {
                    handleSystemControl('system', confirmAction);
                    setConfirmAction(null);
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white flex-1"
                >
                  Confirm
                </Button>
                <Button
                  onClick={() => setConfirmAction(null)}
                  variant="outline"
                  className="border-gray-500/50 text-gray-400 flex-1"
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}