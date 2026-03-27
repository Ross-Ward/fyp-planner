'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Download, 
  Upload, 
  RefreshCw, 
  Database, 
  FileDown,
  FileUp,
  Cloud,
  HardDrive,
  CheckCircle,
  AlertCircle,
  Clock,
  Zap
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface BackupOptions {
  includeAnnotations: boolean;
  includeCollections: boolean;
  format: 'json' | 'zip';
}

interface RestoreOptions {
  mergeStrategy: 'replace' | 'merge' | 'skip_duplicates';
}

interface SyncStatus {
  lastSync?: string;
  isOnline: boolean;
  hasChanges: boolean;
  isSyncing: boolean;
}

interface ReferenceBackupProps {
  projectId: string;
}

export function ReferenceBackup({ projectId }: ReferenceBackupProps) {
  const [isBackupDialogOpen, setIsBackupDialogOpen] = useState(false);
  const [isRestoreDialogOpen, setIsRestoreDialogOpen] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [restoreProgress, setRestoreProgress] = useState(0);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    isOnline: navigator.onLine,
    hasChanges: false,
    isSyncing: false,
  });

  const [backupOptions, setBackupOptions] = useState<BackupOptions>({
    includeAnnotations: true,
    includeCollections: true,
    format: 'json',
  });

  const [restoreOptions, setRestoreOptions] = useState<RestoreOptions>({
    mergeStrategy: 'skip_duplicates',
  });

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Check online status
  useState(() => {
    const handleOnline = () => setSyncStatus(prev => ({ ...prev, isOnline: true }));
    const handleOffline = () => setSyncStatus(prev => ({ ...prev, isOnline: false }));

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  });

  const handleCreateBackup = async () => {
    try {
      setIsBackingUp(true);
      
      const params = new URLSearchParams({
        projectId,
        includeAnnotations: backupOptions.includeAnnotations.toString(),
        includeCollections: backupOptions.includeCollections.toString(),
        format: backupOptions.format,
      });

      const response = await fetch(`/api/citations/backup?${params}`);
      
      if (response.ok) {
        if (backupOptions.format === 'json') {
          const data = await response.json();
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `citations-backup-${projectId}-${new Date().toISOString().split('T')[0]}.json`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } else {
          // Handle ZIP format
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `citations-backup-${projectId}-${new Date().toISOString().split('T')[0]}.zip`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        }
        
        toast.success('Backup created successfully');
        setIsBackupDialogOpen(false);
      } else {
        throw new Error('Failed to create backup');
      }
    } catch (error) {
      console.error('Error creating backup:', error);
      toast.error('Failed to create backup');
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleRestoreBackup = async () => {
    if (!selectedFile) return;

    try {
      setIsRestoring(true);
      setRestoreProgress(0);

      const fileContent = await selectedFile.text();
      const backupData = JSON.parse(fileContent);

      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setRestoreProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const response = await fetch('/api/citations/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          data: {
            citations: backupData.citations || [],
            collections: backupData.collections || [],
            annotations: backupData.annotations || [],
          },
          mergeStrategy: restoreOptions.mergeStrategy,
        }),
      });

      clearInterval(progressInterval);
      setRestoreProgress(100);

      if (response.ok) {
        const result = await response.json();
        toast.success(
          `Backup restored successfully! Created: ${result.results.citations.created} citations, ${result.results.collections.created} collections`
        );
        setIsRestoreDialogOpen(false);
        setSelectedFile(null);
        setRestoreProgress(0);
      } else {
        throw new Error('Failed to restore backup');
      }
    } catch (error) {
      console.error('Error restoring backup:', error);
      toast.error('Failed to restore backup. Please check the file format.');
      setRestoreProgress(0);
    } finally {
      setIsRestoring(false);
    }
  };

  const handleSync = async () => {
    try {
      setSyncStatus(prev => ({ ...prev, isSyncing: true }));

      const params = new URLSearchParams({
        projectId,
        lastSync: syncStatus.lastSync || new Date(0).toISOString(),
      });

      const response = await fetch(`/api/citations/backup?${params}`, {
        method: 'PUT',
      });

      if (response.ok) {
        const data = await response.json();
        setSyncStatus(prev => ({
          ...prev,
          lastSync: data.lastSync,
          hasChanges: data.hasChanges,
          isSyncing: false,
        }));

        if (data.hasChanges) {
          toast.success(`Sync completed! Found ${data.changes.citations.length} citation updates`);
        } else {
          toast.success('Everything is up to date');
        }
      } else {
        throw new Error('Failed to sync');
      }
    } catch (error) {
      console.error('Error syncing:', error);
      toast.error('Failed to sync data');
      setSyncStatus(prev => ({ ...prev, isSyncing: false }));
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type === 'application/json' || file.name.endsWith('.json')) {
        setSelectedFile(file);
      } else {
        toast.error('Please select a valid JSON backup file');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Sync Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cloud className="h-5 w-5" />
            Synchronization Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {syncStatus.isOnline ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600" />
                )}
                <span className="text-sm font-medium">
                  {syncStatus.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSync}
                disabled={!syncStatus.isOnline || syncStatus.isSyncing}
              >
                {syncStatus.isSyncing ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 mr-2" />
                )}
                {syncStatus.isSyncing ? 'Syncing...' : 'Sync Now'}
              </Button>
            </div>

            {syncStatus.lastSync && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>
                  Last synced {formatDistanceToNow(new Date(syncStatus.lastSync), { addSuffix: true })}
                </span>
              </div>
            )}

            {syncStatus.hasChanges && (
              <div className="flex items-center gap-2 text-sm text-amber-600">
                <AlertCircle className="h-4 w-4" />
                <span>Changes detected - sync recommended</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Backup & Restore */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            Backup & Restore
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {/* Create Backup */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <FileDown className="h-4 w-4" />
                Create Backup
              </h3>
              <p className="text-sm text-muted-foreground">
                Export your citations, collections, and annotations to a backup file.
              </p>
              <Dialog open={isBackupDialogOpen} onOpenChange={setIsBackupDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Download className="h-4 w-4 mr-2" />
                    Create Backup
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Backup</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <label className="text-sm font-medium">Include in backup:</label>
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            checked={backupOptions.includeAnnotations}
                            onCheckedChange={(checked) => 
                              setBackupOptions(prev => ({ ...prev, includeAnnotations: checked as boolean }))
                            }
                          />
                          <label className="text-sm">Annotations and notes</label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox
                            checked={backupOptions.includeCollections}
                            onCheckedChange={(checked) => 
                              setBackupOptions(prev => ({ ...prev, includeCollections: checked as boolean }))
                            }
                          />
                          <label className="text-sm">Collections and organization</label>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-sm font-medium">Format:</label>
                      <Select 
                        value={backupOptions.format} 
                        onValueChange={(value: 'json' | 'zip') => 
                          setBackupOptions(prev => ({ ...prev, format: value }))
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="json">JSON (readable)</SelectItem>
                          <SelectItem value="zip">ZIP (compressed)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsBackupDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleCreateBackup} disabled={isBackingUp}>
                      {isBackingUp ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4 mr-2" />
                          Create Backup
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            {/* Restore Backup */}
            <div className="space-y-3">
              <h3 className="font-semibold flex items-center gap-2">
                <FileUp className="h-4 w-4" />
                Restore Backup
              </h3>
              <p className="text-sm text-muted-foreground">
                Import citations and collections from a backup file.
              </p>
              <Dialog open={isRestoreDialogOpen} onOpenChange={setIsRestoreDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    <Upload className="h-4 w-4 mr-2" />
                    Restore Backup
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Restore Backup</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium">Select backup file:</label>
                      <Input
                        type="file"
                        accept=".json"
                        onChange={handleFileSelect}
                        className="mt-1"
                      />
                      {selectedFile && (
                        <p className="text-sm text-muted-foreground mt-1">
                          Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="text-sm font-medium">Merge strategy:</label>
                      <Select 
                        value={restoreOptions.mergeStrategy} 
                        onValueChange={(value: any) => 
                          setRestoreOptions(prev => ({ ...prev, mergeStrategy: value }))
                        }
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="skip_duplicates">Skip duplicates (recommended)</SelectItem>
                          <SelectItem value="replace">Replace existing</SelectItem>
                          <SelectItem value="merge">Merge with existing</SelectItem>
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-muted-foreground mt-1">
                        {restoreOptions.mergeStrategy === 'skip_duplicates' && 'Keep existing citations, only add new ones'}
                        {restoreOptions.mergeStrategy === 'replace' && 'Replace existing citations with backup versions'}
                        {restoreOptions.mergeStrategy === 'merge' && 'Attempt to merge backup with existing data'}
                      </p>
                    </div>

                    {isRestoring && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Restoring backup...</span>
                          <span>{restoreProgress}%</span>
                        </div>
                        <Progress value={restoreProgress} className="w-full" />
                      </div>
                    )}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsRestoreDialogOpen(false)} disabled={isRestoring}>
                      Cancel
                    </Button>
                    <Button 
                      onClick={handleRestoreBackup} 
                      disabled={!selectedFile || isRestoring}
                    >
                      {isRestoring ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          Restoring...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Restore Backup
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Storage Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HardDrive className="h-5 w-5" />
            Storage Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Backup format:</span>
              <span>JSON (human-readable) or ZIP (compressed)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Includes:</span>
              <span>Citations, collections, annotations, metadata</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Compatibility:</span>
              <span>Cross-platform, version-independent</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sync frequency:</span>
              <span>Manual or automatic (when online)</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}