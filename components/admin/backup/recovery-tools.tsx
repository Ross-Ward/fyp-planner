"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { 
  RotateCcw, 
  Upload, 
  TestTube,
  AlertTriangle,
  CheckCircle,
  RefreshCw
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface RecoveryTest {
  id: string
  timestamp: string
  status: 'success' | 'failed' | 'running'
  backupId: string
  testType: 'integrity' | 'restore' | 'migration'
  results?: string
}

export function RecoveryTools() {
  const [selectedBackup, setSelectedBackup] = useState('')
  const [restoreOptions, setRestoreOptions] = useState({
    targetEnvironment: 'staging',
    includeFiles: true,
    includeDatabase: true,
    customPath: ''
  })
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [testResults, setTestResults] = useState<RecoveryTest[]>([])
  const [loading, setLoading] = useState<string | null>(null)
  const { toast } = useToast()

  const handleSystemRestore = async () => {
    if (!selectedBackup) {
      toast({
        title: "Error",
        description: "Please select a backup to restore",
        variant: "destructive"
      })
      return
    }

    setLoading('restore')
    try {
      const response = await fetch('/api/admin/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          backupId: selectedBackup,
          options: restoreOptions
        })
      })

      if (response.ok) {
        const result = await response.json()
        toast({
          title: "Success",
          description: "System restore initiated successfully"
        })
      } else {
        throw new Error('Restore failed')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to initiate system restore",
        variant: "destructive"
      })
    } finally {
      setLoading(null)
    }
  }

  const handleFileUpload = async () => {
    if (!uploadFile) {
      toast({
        title: "Error",
        description: "Please select a backup file to upload",
        variant: "destructive"
      })
      return
    }

    setLoading('upload')
    try {
      const formData = new FormData()
      formData.append('backup', uploadFile)

      const response = await fetch('/api/admin/backup/upload', {
        method: 'POST',
        body: formData
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Backup file uploaded successfully"
        })
        setUploadFile(null)
      } else {
        throw new Error('Upload failed')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to upload backup file",
        variant: "destructive"
      })
    } finally {
      setLoading(null)
    }
  }

  const runRecoveryTest = async (testType: 'integrity' | 'restore' | 'migration') => {
    if (!selectedBackup && testType !== 'migration') {
      toast({
        title: "Error",
        description: "Please select a backup to test",
        variant: "destructive"
      })
      return
    }

    setLoading(`test-${testType}`)
    try {
      const response = await fetch('/api/admin/backup/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          backupId: selectedBackup,
          testType
        })
      })

      if (response.ok) {
        const result = await response.json()
        setTestResults(prev => [result, ...prev])
        toast({
          title: "Success",
          description: `${testType} test completed successfully`
        })
      } else {
        throw new Error('Test failed')
      }
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to run ${testType} test`,
        variant: "destructive"
      })
    } finally {
      setLoading(null)
    }
  }

  const getTestStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'failed':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      case 'running':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
      default:
        return <TestTube className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getTestStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'default'
      case 'failed':
        return 'destructive'
      case 'running':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <RotateCcw className="h-5 w-5" />
          Recovery Tools
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Backup Selection */}
        <div>
          <Label>Select Backup</Label>
          <Select value={selectedBackup} onValueChange={setSelectedBackup}>
            <SelectTrigger>
              <SelectValue placeholder="Choose a backup to work with" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="backup-1">Full Backup - 2024-01-15 02:00</SelectItem>
              <SelectItem value="backup-2">Incremental - 2024-01-14 02:00</SelectItem>
              <SelectItem value="backup-3">Full Backup - 2024-01-13 02:00</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* System Restore */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium">System Restore</h4>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Target Environment</Label>
              <Select 
                value={restoreOptions.targetEnvironment} 
                onValueChange={(value) => setRestoreOptions(prev => ({ ...prev, targetEnvironment: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="staging">Staging</SelectItem>
                  <SelectItem value="development">Development</SelectItem>
                  <SelectItem value="production">Production</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Custom Path (optional)</Label>
              <Input
                value={restoreOptions.customPath}
                onChange={(e) => setRestoreOptions(prev => ({ ...prev, customPath: e.target.value }))}
                placeholder="/custom/restore/path"
              />
            </div>
          </div>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                className="w-full" 
                disabled={!selectedBackup || loading === 'restore'}
              >
                {loading === 'restore' ? (
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4 mr-2" />
                )}
                Restore System
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Confirm System Restore</AlertDialogTitle>
                <AlertDialogDescription>
                  This will restore the system from the selected backup. This action cannot be undone.
                  Are you sure you want to proceed?
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleSystemRestore}>
                  Restore
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>

        {/* File Upload */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Upload Backup File</h4>
          
          <div>
            <Input
              type="file"
              accept=".tar.gz,.zip,.sql"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            />
          </div>
          
          <Button 
            onClick={handleFileUpload}
            disabled={!uploadFile || loading === 'upload'}
            className="w-full"
          >
            {loading === 'upload' ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            Upload Backup
          </Button>
        </div>

        {/* Recovery Testing */}
        <div className="space-y-4">
          <h4 className="text-sm font-medium">Recovery Testing</h4>
          
          <div className="grid grid-cols-3 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => runRecoveryTest('integrity')}
              disabled={!selectedBackup || loading?.startsWith('test-')}
            >
              {loading === 'test-integrity' ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <TestTube className="h-4 w-4 mr-2" />
              )}
              Integrity
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => runRecoveryTest('restore')}
              disabled={!selectedBackup || loading?.startsWith('test-')}
            >
              {loading === 'test-restore' ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4 mr-2" />
              )}
              Restore
            </Button>
            
            <Button
              variant="outline"
              size="sm"
              onClick={() => runRecoveryTest('migration')}
              disabled={loading?.startsWith('test-')}
            >
              {loading === 'test-migration' ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Migration
            </Button>
          </div>
        </div>

        {/* Test Results */}
        {testResults.length > 0 && (
          <div className="space-y-4">
            <h4 className="text-sm font-medium">Recent Test Results</h4>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {testResults.map((test) => (
                <div key={test.id} className="p-3 rounded-lg border">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-0.5">
                      {getTestStatusIcon(test.status)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium capitalize">
                          {test.testType} Test
                        </span>
                        <Badge 
                          variant={getTestStatusColor(test.status) as any}
                          className="text-xs"
                        >
                          {test.status}
                        </Badge>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(test.timestamp).toLocaleString()}
                      </div>
                      {test.results && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {test.results}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}