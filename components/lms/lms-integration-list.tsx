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
  Users,
  BookOpen,
  FileText
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface LMSIntegration {
  id: string;
  name: string;
  type: string;
  baseUrl: string;
  isActive: boolean;
  lastSyncAt: string | null;
  createdAt: string;
  _count: {
    courses: number;
    users: number;
    assignments: number;
  };
}

interface LMSIntegrationListProps {
  onCreateNew: () => void;
  onEdit: (integration: LMSIntegration) => void;
  onSync: (integrationId: string) => void;
  onTest: (integrationId: string) => void;
}

export function LMSIntegrationList({
  onCreateNew,
  onEdit,
  onSync,
  onTest
}: LMSIntegrationListProps) {
  const [integrations, setIntegrations] = useState<LMSIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncingIds, setSyncingIds] = useState<Set<string>>(new Set());
  const [testingIds, setTestingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchIntegrations();
  }, []);

  const fetchIntegrations = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/lms/integrations');
      
      if (!response.ok) {
        throw new Error('Failed to fetch integrations');
      }
      
      const data = await response.json();
      setIntegrations(data.integrations);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async (integrationId: string) => {
    setSyncingIds(prev => new Set(prev).add(integrationId));
    try {
      await onSync(integrationId);
      await fetchIntegrations(); // Refresh data
    } finally {
      setSyncingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(integrationId);
        return newSet;
      });
    }
  };

  const handleTest = async (integrationId: string) => {
    setTestingIds(prev => new Set(prev).add(integrationId));
    try {
      await onTest(integrationId);
    } finally {
      setTestingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(integrationId);
        return newSet;
      });
    }
  };

  const getLMSTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'canvas':
        return '🎨';
      case 'moodle':
        return '🎓';
      case 'blackboard':
        return '⚫';
      case 'brightspace':
        return '💡';
      default:
        return '📚';
    }
  };

  const getStatusBadge = (integration: LMSIntegration) => {
    if (!integration.isActive) {
      return <Badge variant="secondary">Inactive</Badge>;
    }
    
    if (!integration.lastSyncAt) {
      return <Badge variant="outline">Never Synced</Badge>;
    }
    
    const lastSync = new Date(integration.lastSyncAt);
    const hoursSinceSync = (Date.now() - lastSync.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceSync > 24) {
      return <Badge variant="destructive">Sync Overdue</Badge>;
    } else if (hoursSinceSync > 12) {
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
          <Button onClick={fetchIntegrations} className="mt-2">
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
          <h2 className="text-2xl font-bold">LMS Integrations</h2>
          <p className="text-gray-600">
            Manage connections to Learning Management Systems
          </p>
        </div>
        <Button onClick={onCreateNew}>
          <Plus className="h-4 w-4 mr-2" />
          Add Integration
        </Button>
      </div>

      {integrations.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <BookOpen className="h-12 w-12 text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No LMS Integrations</h3>
            <p className="text-gray-600 text-center mb-4">
              Connect to your Learning Management System to sync courses, users, and assignments.
            </p>
            <Button onClick={onCreateNew}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Integration
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {integrations.map((integration) => (
            <Card key={integration.id} className="relative">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <span className="text-2xl">
                      {getLMSTypeIcon(integration.type)}
                    </span>
                    <div>
                      <CardTitle className="text-lg">{integration.name}</CardTitle>
                      <CardDescription className="capitalize">
                        {integration.type}
                      </CardDescription>
                    </div>
                  </div>
                  {getStatusBadge(integration)}
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                <div className="text-sm text-gray-600">
                  <p className="truncate">{integration.baseUrl}</p>
                </div>

                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="flex items-center justify-center mb-1">
                      <BookOpen className="h-4 w-4 text-blue-500" />
                    </div>
                    <div className="text-2xl font-bold">
                      {integration._count.courses}
                    </div>
                    <div className="text-xs text-gray-500">Courses</div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-center mb-1">
                      <Users className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="text-2xl font-bold">
                      {integration._count.users}
                    </div>
                    <div className="text-xs text-gray-500">Users</div>
                  </div>
                  
                  <div>
                    <div className="flex items-center justify-center mb-1">
                      <FileText className="h-4 w-4 text-purple-500" />
                    </div>
                    <div className="text-2xl font-bold">
                      {integration._count.assignments}
                    </div>
                    <div className="text-xs text-gray-500">Assignments</div>
                  </div>
                </div>

                {integration.lastSyncAt && (
                  <div className="text-xs text-gray-500 flex items-center">
                    <Clock className="h-3 w-3 mr-1" />
                    Last synced {formatDistanceToNow(new Date(integration.lastSyncAt), { addSuffix: true })}
                  </div>
                )}

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleTest(integration.id)}
                    disabled={testingIds.has(integration.id)}
                    className="flex-1"
                  >
                    {testingIds.has(integration.id) ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1" />
                    ) : (
                      <TestTube className="h-3 w-3 mr-1" />
                    )}
                    Test
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleSync(integration.id)}
                    disabled={syncingIds.has(integration.id) || !integration.isActive}
                    className="flex-1"
                  >
                    {syncingIds.has(integration.id) ? (
                      <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-current mr-1" />
                    ) : (
                      <Sync className="h-3 w-3 mr-1" />
                    )}
                    Sync
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(integration)}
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