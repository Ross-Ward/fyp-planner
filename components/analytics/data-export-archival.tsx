'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Download,
  Archive,
  Database,
  Shield,
  Clock,
  FileText,
  HardDrive,
  Trash2,
  RefreshCw,
  Settings,
  AlertTriangle,
  CheckCircle,
  Calendar as CalendarIcon,
  Filter,
  Search,
  Upload,
  Copy,
  Eye,
  Lock,
  Unlock,
  History,
  Server
} from 'lucide-react';
import { format } from 'date-fns';

interface DataExportArchivalProps {
  userRole: 'STUDENT' | 'LECTURER' | 'ADMIN';
}

interface ExportJob {
  id: string;
  name: string;
  description: string;
  dataTypes: string[];
  format: 'json' | 'csv' | 'xml' | 'sql' | 'excel';
  dateRange: {
    start: string;
    end: string;
  };
  filters: Record<string, any>;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  completedAt?: string;
  fileSize?: number;
  downloadUrl?: string;
  expiresAt?: string;
  requestedBy: string;
}

interface ArchivalPolicy {
  id: string;
  name: string;
  description: string;
  dataTypes: string[];
  retentionPeriod: number; // in days
  archiveAfter: number; // in days
  deleteAfter?: number; // in days
  compressionLevel: 'none' | 'low' | 'medium' | 'high';
  encryptionEnabled: boolean;
  autoArchive: boolean;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
  lastRun?: string;
  nextRun?: string;
}

interface AuditTrail {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  userId: string;
  userEmail: string;
  timestamp: string;
  details: Record<string, any>;
  ipAddress: string;
  userAgent: string;
}

interface BackupJob {
  id: string;
  name: string;
  type: 'full' | 'incremental' | 'differential';
  schedule: string;
  status: 'scheduled' | 'running' | 'completed' | 'failed';
  lastRun?: string;
  nextRun?: string;
  backupSize?: number;
  duration?: number;
  retentionDays: number;
  compressionEnabled: boolean;
  encryptionEnabled: boolean;
  createdAt: string;
}

const DATA_TYPES = [
  { value: 'users', label: 'User Data', description: 'User profiles, preferences, and authentication data' },
  { value: 'projects', label: 'Project Data', description: 'Project information, tasks, and milestones' },
  { value: 'submissions', label: 'Submissions', description: 'Student submissions and associated files' },
  { value: 'feedback', label: 'Feedback Data', description: 'Lecturer feedback and grading information' },
  { value: 'communications', label: 'Communications', description: 'Messages, meetings, and notifications' },
  { value: 'analytics', label: 'Analytics Data', description: 'Usage analytics and performance metrics' },
  { value: 'files', label: 'File Storage', description: 'Uploaded files and documents' },
  { value: 'system_logs', label: 'System Logs', description: 'Application logs and audit trails' },
  { value: 'configurations', label: 'System Configuration', description: 'System settings and configurations' }
];

const EXPORT_FORMATS = [
  { value: 'json', label: 'JSON', description: 'JavaScript Object Notation - structured data' },
  { value: 'csv', label: 'CSV', description: 'Comma-separated values - tabular data' },
  { value: 'xml', label: 'XML', description: 'Extensible Markup Language - structured data' },
  { value: 'sql', label: 'SQL', description: 'SQL dump - database structure and data' },
  { value: 'excel', label: 'Excel', description: 'Microsoft Excel format - spreadsheet data' }
];

export function DataExportArchival({ userRole }: DataExportArchivalProps) {
  const [exportJobs, setExportJobs] = useState<ExportJob[]>([]);
  const [archivalPolicies, setArchivalPolicies] = useState<ArchivalPolicy[]>([]);
  const [auditTrail, setAuditTrail] = useState<AuditTrail[]>([]);
  const [backupJobs, setBackupJobs] = useState<BackupJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState('export');
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [showPolicyDialog, setShowPolicyDialog] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [exportsRes, policiesRes, auditRes, backupsRes] = await Promise.all([
        fetch('/api/analytics/data-export/jobs'),
        fetch('/api/analytics/data-export/policies'),
        fetch('/api/analytics/data-export/audit'),
        fetch('/api/analytics/data-export/backups')
      ]);

      if (exportsRes.ok) {
        const data = await exportsRes.json();
        setExportJobs(data.jobs);
      }

      if (policiesRes.ok) {
        const data = await policiesRes.json();
        setArchivalPolicies(data.policies);
      }

      if (auditRes.ok) {
        const data = await auditRes.json();
        setAuditTrail(data.auditTrail);
      }

      if (backupsRes.ok) {
        const data = await backupsRes.json();
        setBackupJobs(data.backups);
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const createExportJob = async (jobData: Partial<ExportJob>) => {
    try {
      const response = await fetch('/api/analytics/data-export/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(jobData)
      });

      if (response.ok) {
        const result = await response.json();
        setExportJobs(prev => [result.job, ...prev]);
        setShowExportDialog(false);
      }
    } catch (error) {
      console.error('Failed to create export job:', error);
    }
  };

  const createArchivalPolicy = async (policyData: Partial<ArchivalPolicy>) => {
    try {
      const response = await fetch('/api/analytics/data-export/policies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(policyData)
      });

      if (response.ok) {
        const result = await response.json();
        setArchivalPolicies(prev => [result.policy, ...prev]);
        setShowPolicyDialog(false);
      }
    } catch (error) {
      console.error('Failed to create archival policy:', error);
    }
  };

  const downloadExport = async (jobId: string) => {
    try {
      const response = await fetch(`/api/analytics/data-export/jobs/${jobId}/download`);
      
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `export-${jobId}.zip`;
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (error) {
      console.error('Failed to download export:', error);
    }
  };

  const runBackup = async (backupId: string) => {
    try {
      const response = await fetch(`/api/analytics/data-export/backups/${backupId}/run`, {
        method: 'POST'
      });

      if (response.ok) {
        fetchData(); // Refresh data
      }
    } catch (error) {
      console.error('Failed to run backup:', error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50';
      case 'processing': case 'running': return 'text-blue-600 bg-blue-50';
      case 'failed': return 'text-red-600 bg-red-50';
      case 'pending': case 'scheduled': return 'text-yellow-600 bg-yellow-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Database className="h-6 w-6" />
            Data Export & Archival System
          </h2>
          <p className="text-gray-600">Manage data exports, archival policies, and system backups</p>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={() => setShowExportDialog(true)}>
            <Download className="h-4 w-4 mr-2" />
            New Export
          </Button>
          {userRole === 'ADMIN' && (
            <Button variant="outline" onClick={() => setShowPolicyDialog(true)}>
              <Archive className="h-4 w-4 mr-2" />
              New Policy
            </Button>
          )}
        </div>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="export">Data Export</TabsTrigger>
          <TabsTrigger value="archival">Archival Policies</TabsTrigger>
          <TabsTrigger value="backups">System Backups</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="export" className="space-y-4">
          {/* Export Jobs Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Exports</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{exportJobs.length}</div>
                <p className="text-xs text-gray-600">All time</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {exportJobs.filter(job => job.status === 'processing').length}
                </div>
                <p className="text-xs text-gray-600">Currently processing</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {exportJobs.filter(job => 
                    job.status === 'completed' && 
                    job.completedAt && 
                    new Date(job.completedAt).toDateString() === new Date().toDateString()
                  ).length}
                </div>
                <p className="text-xs text-gray-600">Successful exports</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Size</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatFileSize(
                    exportJobs
                      .filter(job => job.fileSize)
                      .reduce((sum, job) => sum + (job.fileSize || 0), 0)
                  )}
                </div>
                <p className="text-xs text-gray-600">Exported data</p>
              </CardContent>
            </Card>
          </div>

          {/* Export Jobs List */}
          <Card>
            <CardHeader>
              <CardTitle>Export Jobs</CardTitle>
              <CardDescription>
                Recent data export jobs and their status
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {exportJobs.map(job => (
                  <div key={job.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium">{job.name}</h4>
                        <p className="text-sm text-gray-600">{job.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>Format: {job.format.toUpperCase()}</span>
                          <span>Types: {job.dataTypes.join(', ')}</span>
                          <span>Created: {format(new Date(job.createdAt), 'MMM dd, yyyy HH:mm')}</span>
                        </div>
                      </div>
                      <Badge className={getStatusColor(job.status)}>
                        {job.status}
                      </Badge>
                    </div>

                    {job.status === 'processing' && (
                      <div className="mb-3">
                        <div className="flex justify-between text-sm mb-1">
                          <span>Progress</span>
                          <span>{job.progress}%</span>
                        </div>
                        <Progress value={job.progress} />
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        {job.fileSize && (
                          <span className="flex items-center gap-1">
                            <HardDrive className="h-4 w-4" />
                            {formatFileSize(job.fileSize)}
                          </span>
                        )}
                        {job.expiresAt && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            Expires: {format(new Date(job.expiresAt), 'MMM dd, yyyy')}
                          </span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {job.status === 'completed' && job.downloadUrl && (
                          <Button size="sm" onClick={() => downloadExport(job.id)}>
                            <Download className="h-3 w-3 mr-1" />
                            Download
                          </Button>
                        )}
                        <Button size="sm" variant="outline">
                          <Eye className="h-3 w-3 mr-1" />
                          Details
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="archival" className="space-y-4">
          {/* Archival Policies Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Active Policies</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {archivalPolicies.filter(p => p.status === 'active').length}
                </div>
                <p className="text-xs text-gray-600">Currently active</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Auto Archive</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {archivalPolicies.filter(p => p.autoArchive).length}
                </div>
                <p className="text-xs text-gray-600">Automated policies</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Encrypted</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {archivalPolicies.filter(p => p.encryptionEnabled).length}
                </div>
                <p className="text-xs text-gray-600">With encryption</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Avg Retention</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {Math.round(
                    archivalPolicies.reduce((sum, p) => sum + p.retentionPeriod, 0) / 
                    Math.max(1, archivalPolicies.length)
                  )}
                </div>
                <p className="text-xs text-gray-600">Days retention</p>
              </CardContent>
            </Card>
          </div>

          {/* Archival Policies List */}
          <Card>
            <CardHeader>
              <CardTitle>Archival Policies</CardTitle>
              <CardDescription>
                Data retention and archival policies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {archivalPolicies.map(policy => (
                  <div key={policy.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium flex items-center gap-2">
                          {policy.name}
                          {policy.encryptionEnabled && <Lock className="h-4 w-4 text-green-600" />}
                          {policy.autoArchive && <RefreshCw className="h-4 w-4 text-blue-600" />}
                        </h4>
                        <p className="text-sm text-gray-600">{policy.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>Types: {policy.dataTypes.join(', ')}</span>
                          <span>Retention: {policy.retentionPeriod} days</span>
                          <span>Archive after: {policy.archiveAfter} days</span>
                        </div>
                      </div>
                      <Badge variant={policy.status === 'active' ? 'default' : 'secondary'}>
                        {policy.status}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        <span>Compression: {policy.compressionLevel}</span>
                        {policy.lastRun && (
                          <span>Last run: {format(new Date(policy.lastRun), 'MMM dd, yyyy')}</span>
                        )}
                        {policy.nextRun && (
                          <span>Next run: {format(new Date(policy.nextRun), 'MMM dd, yyyy')}</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button size="sm" variant="outline">
                          <Settings className="h-3 w-3 mr-1" />
                          Configure
                        </Button>
                        <Button size="sm" variant="outline">
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Run Now
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="backups" className="space-y-4">
          {/* Backup Overview */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Backup Jobs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{backupJobs.length}</div>
                <p className="text-xs text-gray-600">Configured backups</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Last Backup</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {backupJobs.filter(b => b.lastRun).length > 0 ? '✓' : '✗'}
                </div>
                <p className="text-xs text-gray-600">
                  {backupJobs.filter(b => b.lastRun).length > 0 ? 'Recent backup' : 'No recent backup'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Total Size</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {formatFileSize(
                    backupJobs
                      .filter(b => b.backupSize)
                      .reduce((sum, b) => sum + (b.backupSize || 0), 0)
                  )}
                </div>
                <p className="text-xs text-gray-600">Backup storage</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {Math.round(
                    (backupJobs.filter(b => b.status === 'completed').length / 
                     Math.max(1, backupJobs.length)) * 100
                  )}%
                </div>
                <p className="text-xs text-gray-600">Successful backups</p>
              </CardContent>
            </Card>
          </div>

          {/* Backup Jobs List */}
          <Card>
            <CardHeader>
              <CardTitle>Backup Jobs</CardTitle>
              <CardDescription>
                System backup jobs and schedules
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {backupJobs.map(backup => (
                  <div key={backup.id} className="border rounded-lg p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h4 className="font-medium flex items-center gap-2">
                          {backup.name}
                          {backup.encryptionEnabled && <Lock className="h-4 w-4 text-green-600" />}
                          {backup.compressionEnabled && <Archive className="h-4 w-4 text-blue-600" />}
                        </h4>
                        <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                          <span>Type: {backup.type}</span>
                          <span>Schedule: {backup.schedule}</span>
                          <span>Retention: {backup.retentionDays} days</span>
                        </div>
                      </div>
                      <Badge className={getStatusColor(backup.status)}>
                        {backup.status}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-sm text-gray-600">
                        {backup.backupSize && (
                          <span className="flex items-center gap-1">
                            <HardDrive className="h-4 w-4" />
                            {formatFileSize(backup.backupSize)}
                          </span>
                        )}
                        {backup.lastRun && (
                          <span>Last: {format(new Date(backup.lastRun), 'MMM dd, HH:mm')}</span>
                        )}
                        {backup.nextRun && (
                          <span>Next: {format(new Date(backup.nextRun), 'MMM dd, HH:mm')}</span>
                        )}
                        {backup.duration && (
                          <span>Duration: {Math.round(backup.duration / 60)}min</span>
                        )}
                      </div>

                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => runBackup(backup.id)}>
                          <RefreshCw className="h-3 w-3 mr-1" />
                          Run Now
                        </Button>
                        <Button size="sm" variant="outline">
                          <Settings className="h-3 w-3 mr-1" />
                          Configure
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          {/* Audit Trail */}
          <Card>
            <CardHeader>
              <CardTitle>Audit Trail</CardTitle>
              <CardDescription>
                Complete audit log of data access and modifications
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {auditTrail.map(entry => (
                  <div key={entry.id} className="border rounded-lg p-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline">{entry.action}</Badge>
                          <span className="text-sm font-medium">{entry.entityType}</span>
                          <span className="text-xs text-gray-500">ID: {entry.entityId}</span>
                        </div>
                        <div className="text-sm text-gray-600">
                          <span>User: {entry.userEmail}</span>
                          <span className="mx-2">•</span>
                          <span>IP: {entry.ipAddress}</span>
                          <span className="mx-2">•</span>
                          <span>{format(new Date(entry.timestamp), 'MMM dd, yyyy HH:mm:ss')}</span>
                        </div>
                        {Object.keys(entry.details).length > 0 && (
                          <div className="mt-2 text-xs">
                            <details className="cursor-pointer">
                              <summary className="text-blue-600 hover:text-blue-800">
                                View Details
                              </summary>
                              <pre className="mt-1 p-2 bg-gray-50 rounded text-xs overflow-x-auto">
                                {JSON.stringify(entry.details, null, 2)}
                              </pre>
                            </details>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="compliance" className="space-y-4">
          {/* Compliance Dashboard */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">GDPR Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Data Retention Policies</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Right to Erasure</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Data Portability</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Audit Logging</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">FERPA Compliance</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Student Record Protection</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Access Controls</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Disclosure Logging</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Data Minimization</span>
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Security Standards</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Data Encryption</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Access Monitoring</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Backup Verification</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Incident Response</span>
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Compliance Reports */}
          <Card>
            <CardHeader>
              <CardTitle>Compliance Reports</CardTitle>
              <CardDescription>
                Generate compliance reports for regulatory requirements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Button variant="outline" className="h-20 flex-col">
                  <FileText className="h-6 w-6 mb-2" />
                  <span>GDPR Data Processing Report</span>
                </Button>
                <Button variant="outline" className="h-20 flex-col">
                  <Shield className="h-6 w-6 mb-2" />
                  <span>FERPA Compliance Report</span>
                </Button>
                <Button variant="outline" className="h-20 flex-col">
                  <History className="h-6 w-6 mb-2" />
                  <span>Data Retention Report</span>
                </Button>
                <Button variant="outline" className="h-20 flex-col">
                  <Server className="h-6 w-6 mb-2" />
                  <span>Security Audit Report</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Export Job Dialog */}
      <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Data Export Job</DialogTitle>
            <DialogDescription>
              Configure a new data export job with specific parameters
            </DialogDescription>
          </DialogHeader>
          <ExportJobForm 
            onSubmit={createExportJob}
            onCancel={() => setShowExportDialog(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Archival Policy Dialog */}
      <Dialog open={showPolicyDialog} onOpenChange={setShowPolicyDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Archival Policy</DialogTitle>
            <DialogDescription>
              Define a new data retention and archival policy
            </DialogDescription>
          </DialogHeader>
          <ArchivalPolicyForm 
            onSubmit={createArchivalPolicy}
            onCancel={() => setShowPolicyDialog(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Export Job Form Component
function ExportJobForm({ onSubmit, onCancel }: {
  onSubmit: (data: Partial<ExportJob>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    dataTypes: [] as string[],
    format: 'json' as const,
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0]
    }
  });

  const handleSubmit = () => {
    onSubmit({
      ...formData,
      dateRange: {
        start: new Date(formData.dateRange.start).toISOString(),
        end: new Date(formData.dateRange.end).toISOString()
      }
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Job Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          placeholder="Enter job name"
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          placeholder="Describe the export job"
          rows={3}
        />
      </div>

      <div>
        <Label>Data Types</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {DATA_TYPES.map(type => (
            <div key={type.value} className="flex items-center space-x-2">
              <Checkbox
                id={type.value}
                checked={formData.dataTypes.includes(type.value)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setFormData(prev => ({
                      ...prev,
                      dataTypes: [...prev.dataTypes, type.value]
                    }));
                  } else {
                    setFormData(prev => ({
                      ...prev,
                      dataTypes: prev.dataTypes.filter(t => t !== type.value)
                    }));
                  }
                }}
              />
              <Label htmlFor={type.value} className="text-sm">{type.label}</Label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label>Export Format</Label>
        <Select 
          value={formData.format} 
          onValueChange={(value: any) => setFormData(prev => ({ ...prev, format: value }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {EXPORT_FORMATS.map(format => (
              <SelectItem key={format.value} value={format.value}>
                {format.label} - {format.description}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="startDate">Start Date</Label>
          <Input
            id="startDate"
            type="date"
            value={formData.dateRange.start}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              dateRange: { ...prev.dateRange, start: e.target.value }
            }))}
          />
        </div>
        <div>
          <Label htmlFor="endDate">End Date</Label>
          <Input
            id="endDate"
            type="date"
            value={formData.dateRange.end}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              dateRange: { ...prev.dateRange, end: e.target.value }
            }))}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!formData.name || formData.dataTypes.length === 0}>
          Create Export Job
        </Button>
      </div>
    </div>
  );
}

// Archival Policy Form Component
function ArchivalPolicyForm({ onSubmit, onCancel }: {
  onSubmit: (data: Partial<ArchivalPolicy>) => void;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    dataTypes: [] as string[],
    retentionPeriod: 365,
    archiveAfter: 90,
    deleteAfter: 2555, // 7 years
    compressionLevel: 'medium' as const,
    encryptionEnabled: true,
    autoArchive: true
  });

  const handleSubmit = () => {
    onSubmit(formData);
  };

  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Policy Name</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
          placeholder="Enter policy name"
        />
      </div>

      <div>
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
          placeholder="Describe the archival policy"
          rows={3}
        />
      </div>

      <div>
        <Label>Data Types</Label>
        <div className="grid grid-cols-2 gap-2 mt-2">
          {DATA_TYPES.map(type => (
            <div key={type.value} className="flex items-center space-x-2">
              <Checkbox
                id={type.value}
                checked={formData.dataTypes.includes(type.value)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setFormData(prev => ({
                      ...prev,
                      dataTypes: [...prev.dataTypes, type.value]
                    }));
                  } else {
                    setFormData(prev => ({
                      ...prev,
                      dataTypes: prev.dataTypes.filter(t => t !== type.value)
                    }));
                  }
                }}
              />
              <Label htmlFor={type.value} className="text-sm">{type.label}</Label>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="retentionPeriod">Retention Period (days)</Label>
          <Input
            id="retentionPeriod"
            type="number"
            value={formData.retentionPeriod}
            onChange={(e) => setFormData(prev => ({ ...prev, retentionPeriod: parseInt(e.target.value) }))}
          />
        </div>
        <div>
          <Label htmlFor="archiveAfter">Archive After (days)</Label>
          <Input
            id="archiveAfter"
            type="number"
            value={formData.archiveAfter}
            onChange={(e) => setFormData(prev => ({ ...prev, archiveAfter: parseInt(e.target.value) }))}
          />
        </div>
        <div>
          <Label htmlFor="deleteAfter">Delete After (days)</Label>
          <Input
            id="deleteAfter"
            type="number"
            value={formData.deleteAfter}
            onChange={(e) => setFormData(prev => ({ ...prev, deleteAfter: parseInt(e.target.value) }))}
          />
        </div>
      </div>

      <div>
        <Label>Compression Level</Label>
        <Select 
          value={formData.compressionLevel} 
          onValueChange={(value: any) => setFormData(prev => ({ ...prev, compressionLevel: value }))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">None</SelectItem>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <Checkbox
            id="encryptionEnabled"
            checked={formData.encryptionEnabled}
            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, encryptionEnabled: !!checked }))}
          />
          <Label htmlFor="encryptionEnabled">Enable encryption</Label>
        </div>

        <div className="flex items-center space-x-2">
          <Checkbox
            id="autoArchive"
            checked={formData.autoArchive}
            onCheckedChange={(checked) => setFormData(prev => ({ ...prev, autoArchive: !!checked }))}
          />
          <Label htmlFor="autoArchive">Enable automatic archival</Label>
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={handleSubmit} disabled={!formData.name || formData.dataTypes.length === 0}>
          Create Policy
        </Button>
      </div>
    </div>
  );
}