'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { 
  Settings, 
  Sync, 
  TestTube, 
  Plus, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  Database,
  Users,
  BookOpen,
  Building
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface InstitutionalSystem {
  id: string;
  name: string;
  type: string;
  baseUrl: string;
  isActive: boolean;
  syncEnabled: boolean;
  syncInterval: number;
  lastSyncAt: string | null;
  createdAt: string;
  _count: {
    syncLogs: number;
  };
}

interface InstitutionalSystemsListProps {
  onCreateNew: () => void;
  onEdit: (system: InstitutionalSystem) => void;
  onSync: (systemId: string) => void;
  onTest: (systemId: string) => void;
}

export function InstitutionalSystemsList({
  onCreateNew,
  onEdit,
  onSync,
  onTest
}: InstitutionalSystemsListProps) {
  const [systems, setSystems] = useState<InstitutionalSystem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());
  const [testingIds, setTestingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchSystems();
  }, []);

  const fetchSystems = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/institutional/systems');
      
      if (!response.ok) {
        throw new Error('Failed to fetch systems');
      }
      
      const data = await response.json();
      setSystems(data.systems);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (systemId: string) => {
    setSyncingIds(prev => new Set(prev).add(systemId));
    try {
      await onSync(systemId);
      await fetchSystems(); // Refresh data
    } finally {
      setSyncingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(systemId);
        return newSet;
      });
    }
  };

  const handleTest = async (systemId: string) => {
    setTestingIds(prev => new Set(prev).add(systemId));
    try {
      await onTest(systemId);
    } finally {
      setTestingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(systemId);
        return newSet;
      });
    }
  };

  const getSystemTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'sis':
        return <Database className="h-5 w-5 text-blue-500" />;
      case 'registrar':
        return <Users className="h-5 w-5 text-green-500" />;
      case 'directory':
        return <Building className="h-5 w-5 text-purple-500" />;
      case 'library':
        return <BookOpen className="h-5 w-5 text-orange-500" />;
      default:
        return <Database className="h-5 w-5 text-gray-500" />;
    }
  };

  const getSystemTypeName = (type: string) => {
    switch (type.toLowerCase()) {
      case 'sis':
        return 'Student Information System';
      case 'registrar':
        return 'Registrar System';
      case 'directory':
        return 'Directory Service';
      case 'library':
        return 'Library System';
      default:
        return type.toUpperCase();
    }
  };

  const getStatusBadge = (system: InstitutionalSystem) => {
    if (!system.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    
    if (!system.syncEnabled) {
      return <Badge variant="outline">Sync Disabled</Badge>;
    }
    
    if (!system.lastSyncAt) {
      return <Badge variant="outline">Never Synced</Badge>;
    }
    
    const lastSync = new Date(system.lastSyncAt);
    const hoursSinceSync = (Date.now() - lastSync.getTime()) / (1000 * 60 * 60);
    const syncIntervalHours = system.syncInterval / 3600;
    
    if (hoursSinceSync > syncIntervalHours * 2) {
      return <Badge variant="destructive">Sync Overdue</Badge>;
    } else if (hoursSinceSync > syncIntervalHours) {
      return <Badge variant="secondary">Sync Due</Badge>;
    } else {
      return <Badge variant="default">Active</Badge>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-2" />
          <p className="text-red-600">{error}</p>
          <Button onClick={fetchSystems} className="mt-2">
            Retry
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Institutional Systems</h2>
          <p className="text-gray-600">
            Manage connections to institutional systems and data sources
          </p>
        </div>
        <Button onClick={onCreateNew}>
          <Plus className="h-4 w-4 mr-2" />
          Add System
        </Button>
      </div>

      {systems.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Building className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Institutional Systems</h3>
            <p className="text-gray-600 text-center mb-4">
              Connect to your institutional systems to sync student data, courses, and other information.
            </p>
            <Button onClick={onCreateNew}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First System
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {systems.map((system) => (
            <Card key={system.id} className="relative">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getSystemTypeIcon(system.type)}
                    <div>
                      <CardTitle className="text-lg">{system.name}</CardTitle>
                      <CardDescription>
                        {getSystemTypeName(system.type)}
                      </CardDescription>
                    </div>
                  </div>
                  {getStatusBadge(system)}
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="text-sm text-gray-600">
                  <p className="truncate">{system.baseUrl}</p>
                </div>

                <div className="grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold">
                      {system._count.syncLogs}
                    </div>
                    <div className="text-xs text-gray-500">Sync Logs</div>
                  </div>
                  
                  <div>
                    <div className="text-2xl font-bold">
                      {system.syncEnabled ? 
                        `${Math.round(system.syncInterval / 3600)}h` : 
                        'Off'
                      }
                    </div>
                    <div className="text-xs text-gray-500">Sync Interval</div>
                  </div>
                </div>

                {system.lastSyncAt && (
                  <div className="text-xs text-gray-500 flex items-center">
                    <Clock className="h-3 w-3 mr-1" />
                    Last synced {formatDistanceToNow(new Date(system.lastSyncAt), { addSuffix: true })}
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTest(system.id)}
                    disabled={testingIds.has(system.id)}
                    className="flex-1"
                  >
                    {testingIds.has(system.id) ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1" />
                    ) : (
                      <TestTube className="h-3 w-3 mr-1" />
                    )}
                    Test
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSync(system.id)}
                    disabled={syncingIds.has(system.id) || !system.isActive || !system.syncEnabled}
                    className="flex-1"
                  >
                    {syncingIds.has(system.id) ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1" />
                    ) : (
                      <Sync className="h-3 w-3 mr-1" />
                    )}
                    Sync
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(system)}
                  >
                    <Settings className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}