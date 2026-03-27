"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Database, 
  HardDrive, 
  Clock, 
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Play,
  Download
} from "lucide-react"

interface BackupOverview {
  lastBackup: {
    timestamp: string
    status: 'success' | 'failed' | 'in_progress'
    size: string
    duration: string
    type: 'full' | 'incremental'
  }
  nextScheduled: {
    timestamp: string
    type: 'full' | 'incremental'
  }
  storage: {
    used: string
    total: string
    percentage: number
  }
  statistics: {
    totalBackups: number
    successRate: number
    avgSize: string
    avgDuration: string
  }
  currentBackup?: {
    progress: number
    stage: string
    startedAt: string
  }
}

export function BackupDashboard() {
  const [overview, setOverview] = useState<BackupOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [startingBackup, setStartingBackup] = useState(false)

  useEffect(() => {
    fetchOverview()
    // Refresh every 30 seconds
    const interval = setInterval(fetchOverview, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchOverview = async () => {
    try {
      const response = await fetch('/api/admin/backup/overview')
      if (response.ok) {
        const data = await response.json()
        setOverview(data)
      }
    } catch (error) {
      console.error('Failed to fetch backup overview:', error)
    } finally {
      setLoading(false)
    }
  }

  const startManualBackup = async () => {
    setStartingBackup(true)
    try {
      const response = await fetch('/api/admin/backup/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'full' })
      })
      
      if (response.ok) {
        await fetchOverview()
      }
    } catch (error) {
      console.error('Failed to start backup:', error)
    } finally {
      setStartingBackup(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'failed':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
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

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader className="pb-2">
              <div className="h-4 bg-muted animate-pulse rounded" />
            </CardHeader>
            <CardContent>
              <div className="h-8 bg-muted animate-pulse rounded mb-2" />
              <div className="h-3 bg-muted animate-pulse rounded w-2/3" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (!overview) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">
            Failed to load backup overview
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Current Backup Progress */}
      {overview.currentBackup && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5 animate-spin" />
              Backup in Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span>Progress: {overview.currentBackup.stage}</span>
                <span>{overview.currentBackup.progress}%</span>
              </div>
              <Progress value={overview.currentBackup.progress} className="h-2" />
            </div>
            <div className="text-sm text-muted-foreground">
              Started: {new Date(overview.currentBackup.startedAt).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* Last Backup */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Last Backup</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{overview.lastBackup.size}</div>
              {getStatusIcon(overview.lastBackup.status)}
            </div>
            <div className="flex items-center justify-between">
              <Badge 
                variant={getStatusColor(overview.lastBackup.status) as any}
                className="text-xs"
              >
                {overview.lastBackup.type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {overview.lastBackup.duration}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(overview.lastBackup.timestamp).toLocaleString()}
            </p>
          </CardContent>
        </Card>

        {/* Next Scheduled */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Scheduled</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Date(overview.nextScheduled.timestamp).toLocaleDateString()}
            </div>
            <div className="flex items-center justify-between mt-2">
              <Badge variant="outline" className="text-xs">
                {overview.nextScheduled.type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(overview.nextScheduled.timestamp).toLocaleTimeString()}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Storage Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Storage Usage</CardTitle>
            <HardDrive className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overview.storage.used}</div>
            <div className="text-xs text-muted-foreground mb-2">
              of {overview.storage.total}
            </div>
            <Progress value={overview.storage.percentage} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {overview.storage.percentage}% used
            </p>
          </CardContent>
        </Card>

        {/* Success Rate */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {overview.statistics.successRate}%
            </div>
            <div className="text-xs text-muted-foreground">
              {overview.statistics.totalBackups} total backups
            </div>
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
              <span>Avg: {overview.statistics.avgSize}</span>
              <span>{overview.statistics.avgDuration}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-4">
        <Button 
          onClick={startManualBackup}
          disabled={startingBackup || !!overview.currentBackup}
        >
          {startingBackup ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Play className="h-4 w-4 mr-2" />
          )}
          Start Manual Backup
        </Button>
        
        <Button variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Download Latest
        </Button>
        
        <Button variant="outline" onClick={fetchOverview}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>
    </div>
  )
}