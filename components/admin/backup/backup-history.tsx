"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { 
  History, 
  Search, 
  Download,
  RotateCcw,
  MoreHorizontal,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw
} from "lucide-react"

interface BackupRecord {
  id: string
  timestamp: string
  type: 'full' | 'incremental'
  status: 'success' | 'failed' | 'in_progress'
  size: string
  duration: string
  scheduleName?: string
  errorMessage?: string
  downloadUrl?: string
}

export function BackupHistory() {
  const [backups, setBackups] = useState<BackupRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    status: 'all',
    type: 'all',
    search: ''
  })

  useEffect(() => {
    fetchBackupHistory()
  }, [filter])

  const fetchBackupHistory = async () => {
    try {
      const queryParams = new URLSearchParams()
      if (filter.status !== 'all') queryParams.set('status', filter.status)
      if (filter.type !== 'all') queryParams.set('type', filter.type)
      if (filter.search) queryParams.set('search', filter.search)

      const response = await fetch(`/api/admin/backup/history?${queryParams}`)
      if (response.ok) {
        const data = await response.json()
        setBackups(data.backups)
      }
    } catch (error) {
      console.error('Failed to fetch backup history:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleBackupAction = async (backupId: string, action: 'download' | 'restore' | 'delete') => {
    try {
      const response = await fetch(`/api/admin/backup/${backupId}/${action}`, {
        method: 'POST'
      })

      if (response.ok) {
        if (action === 'download') {
          const blob = await response.blob()
          const url = window.URL.createObjectURL(blob)
          const a = document.createElement('a')
          a.href = url
          a.download = `backup-${backupId}.tar.gz`
          a.click()
          window.URL.revokeObjectURL(url)
        } else {
          await fetchBackupHistory()
        }
      }
    } catch (error) {
      console.error(`Failed to ${action} backup:`, error)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'in_progress':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'default'
      case 'failed':
        return 'destructive'
      case 'in_progress':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'full':
        return 'default'
      case 'incremental':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const filteredBackups = backups.filter(backup => {
    const matchesStatus = filter.status === 'all' || backup.status === filter.status
    const matchesType = filter.type === 'all' || backup.type === filter.type
    const matchesSearch = !filter.search || 
      backup.scheduleName?.toLowerCase().includes(filter.search.toLowerCase()) ||
      backup.id.toLowerCase().includes(filter.search.toLowerCase())
    
    return matchesStatus && matchesType && matchesSearch
  })

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <History className="h-5 w-5" />
          Backup History
        </CardTitle>
        <Button variant="outline" size="sm" onClick={fetchBackupHistory}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search backups..."
              value={filter.search}
              onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
              className="pl-10"
            />
          </div>
          <Select 
            value={filter.status} 
            onValueChange={(value) => setFilter(prev => ({ ...prev, status: value }))}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
            </SelectContent>
          </Select>
          <Select 
            value={filter.type} 
            onValueChange={(value) => setFilter(prev => ({ ...prev, type: value }))}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="full">Full</SelectItem>
              <SelectItem value="incremental">Incremental</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Backup List */}
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {loading ? (
            [...Array(5)].map((_, i) => (
              <div key={i} className="p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="h-4 w-4 bg-muted animate-pulse rounded" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
                    <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
                  </div>
                </div>
              </div>
            ))
          ) : filteredBackups.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <History className="h-8 w-8 mx-auto mb-2" />
              <p>No backup records found</p>
            </div>
          ) : (
            filteredBackups.map((backup) => (
              <div key={backup.id} className="p-3 rounded-lg border hover:bg-accent/50 transition-colors">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {getStatusIcon(backup.status)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">
                            {backup.scheduleName || `Backup ${backup.id.slice(0, 8)}`}
                          </span>
                          <Badge 
                            variant={getTypeColor(backup.type) as any}
                            className="text-xs"
                          >
                            {backup.type}
                          </Badge>
                          <Badge 
                            variant={getStatusColor(backup.status) as any}
                            className="text-xs"
                          >
                            {backup.status}
                          </Badge>
                        </div>
                        
                        <div className="text-xs text-muted-foreground">
                          {new Date(backup.timestamp).toLocaleString()}
                        </div>
                        
                        <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                          <span>Size: {backup.size}</span>
                          <span>Duration: {backup.duration}</span>
                        </div>
                        
                        {backup.errorMessage && (
                          <div className="text-xs text-red-600 mt-1">
                            Error: {backup.errorMessage}
                          </div>
                        )}
                      </div>
                      
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {backup.status === 'success' && (
                            <>
                              <DropdownMenuItem 
                                onClick={() => handleBackupAction(backup.id, 'download')}
                              >
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                onClick={() => handleBackupAction(backup.id, 'restore')}
                              >
                                <RotateCcw className="h-4 w-4 mr-2" />
                                Restore
                              </DropdownMenuItem>
                            </>
                          )}
                          <DropdownMenuItem 
                            onClick={() => handleBackupAction(backup.id, 'delete')}
                            className="text-red-600"
                          >
                            <XCircle className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}