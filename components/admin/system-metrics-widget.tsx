"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown,
  Activity,
  Clock,
  Users,
  FileText
} from "lucide-react"

interface SystemMetrics {
  performance: {
    avgResponseTime: number
    requestsPerMinute: number
    errorRate: number
    uptime: number
  }
  usage: {
    activeUsers: number
    totalSessions: number
    peakConcurrentUsers: number
    avgSessionDuration: number
  }
  storage: {
    totalFiles: number
    storageUsed: string
    bandwidthUsed: string
    backupSize: string
  }
  trends: {
    userGrowth: number
    performanceChange: number
    storageGrowth: number
  }
}

export function SystemMetricsWidget() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const response = await fetch('/api/admin/system/metrics')
        if (response.ok) {
          const data = await response.json()
          setMetrics(data)
        }
      } catch (error) {
        console.error('Failed to fetch system metrics:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchMetrics()
    // Refresh every 2 minutes
    const interval = setInterval(fetchMetrics, 120000)
    return () => clearInterval(interval)
  }, [])

  const getTrendIcon = (value: number) => {
    if (value > 0) return <TrendingUp className="h-3 w-3 text-green-500" />
    if (value < 0) return <TrendingDown className="h-3 w-3 text-red-500" />
    return <Activity className="h-3 w-3 text-muted-foreground" />
  }

  const getTrendColor = (value: number) => {
    if (value > 0) return "text-green-600"
    if (value < 0) return "text-red-600"
    return "text-muted-foreground"
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            System Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-4 bg-muted animate-pulse rounded" />
            <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!metrics) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            System Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Failed to load system metrics
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" />
          System Metrics
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Performance Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Performance
          </h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-2 rounded-lg border">
              <div className="text-lg font-semibold">
                {metrics.performance.avgResponseTime}ms
              </div>
              <div className="text-xs text-muted-foreground">Avg Response</div>
            </div>
            <div className="p-2 rounded-lg border">
              <div className="text-lg font-semibold">
                {metrics.performance.requestsPerMinute}
              </div>
              <div className="text-xs text-muted-foreground">Requests/min</div>
            </div>
            <div className="p-2 rounded-lg border">
              <div className="text-lg font-semibold text-red-600">
                {metrics.performance.errorRate}%
              </div>
              <div className="text-xs text-muted-foreground">Error Rate</div>
            </div>
            <div className="p-2 rounded-lg border">
              <div className="text-lg font-semibold text-green-600">
                {metrics.performance.uptime}%
              </div>
              <div className="text-xs text-muted-foreground">Uptime</div>
            </div>
          </div>
        </div>

        {/* Usage Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
            <Users className="h-4 w-4" />
            Usage
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm">Active Users</span>
              <div className="flex items-center gap-1">
                <span className="font-medium">{metrics.usage.activeUsers}</span>
                {getTrendIcon(metrics.trends.userGrowth)}
                <span className={`text-xs ${getTrendColor(metrics.trends.userGrowth)}`}>
                  {metrics.trends.userGrowth > 0 ? '+' : ''}{metrics.trends.userGrowth}%
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Total Sessions</span>
              <span className="font-medium">{metrics.usage.totalSessions}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Peak Concurrent</span>
              <span className="font-medium">{metrics.usage.peakConcurrentUsers}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Avg Session</span>
              <span className="font-medium">{metrics.usage.avgSessionDuration}min</span>
            </div>
          </div>
        </div>

        {/* Storage Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-2 flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Storage
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm">Total Files</span>
              <span className="font-medium">{metrics.storage.totalFiles.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Storage Used</span>
              <div className="flex items-center gap-1">
                <span className="font-medium">{metrics.storage.storageUsed}</span>
                {getTrendIcon(metrics.trends.storageGrowth)}
                <span className={`text-xs ${getTrendColor(metrics.trends.storageGrowth)}`}>
                  {metrics.trends.storageGrowth > 0 ? '+' : ''}{metrics.trends.storageGrowth}%
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Bandwidth</span>
              <span className="font-medium">{metrics.storage.bandwidthUsed}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm">Backup Size</span>
              <span className="font-medium">{metrics.storage.backupSize}</span>
            </div>
          </div>
        </div>

        {/* Performance Trend */}
        <div className="pt-2 border-t">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Performance Trend</span>
            <div className="flex items-center gap-1">
              {getTrendIcon(metrics.trends.performanceChange)}
              <span className={`text-sm font-medium ${getTrendColor(metrics.trends.performanceChange)}`}>
                {metrics.trends.performanceChange > 0 ? '+' : ''}{metrics.trends.performanceChange}%
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}