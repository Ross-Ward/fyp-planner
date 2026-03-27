"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { 
  Activity, 
  Server, 
  Database, 
  Wifi,
  AlertTriangle,
  CheckCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown
} from "lucide-react"

interface MonitoringData {
  systemStatus: 'healthy' | 'warning' | 'critical'
  services: Array<{
    name: string
    status: 'online' | 'offline' | 'degraded'
    responseTime: number
    uptime: number
    lastCheck: string
  }>
  metrics: {
    cpu: { current: number; trend: number }
    memory: { current: number; trend: number }
    disk: { current: number; trend: number }
    network: { current: number; trend: number }
  }
  alerts: {
    critical: number
    warning: number
    info: number
  }
  performance: {
    avgResponseTime: number
    requestsPerSecond: number
    errorRate: number
    throughput: number
  }
}

export function SystemMonitoringDashboard() {
  const [data, setData] = useState<MonitoringData | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchMonitoringData = async () => {
    try {
      const response = await fetch('/api/admin/monitoring/dashboard')
      if (response.ok) {
        const monitoringData = await response.json()
        setData(monitoringData)
      }
    } catch (error) {
      console.error('Failed to fetch monitoring data:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchMonitoringData()
    // Refresh every 30 seconds
    const interval = setInterval(fetchMonitoringData, 30000)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchMonitoringData()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'online':
        return 'text-green-500'
      case 'warning':
      case 'degraded':
        return 'text-yellow-500'
      case 'critical':
      case 'offline':
        return 'text-red-500'
      default:
        return 'text-muted-foreground'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
      case 'online':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'warning':
      case 'degraded':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'critical':
      case 'offline':
        return <AlertTriangle className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="h-3 w-3 text-red-500" />
    if (trend < 0) return <TrendingDown className="h-3 w-3 text-green-500" />
    return null
  }

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {[...Array(8)].map((_, i) => (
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

  if (!data) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">
            Failed to load monitoring data
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header with Refresh */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold">System Overview</h2>
          {getStatusIcon(data.systemStatus)}
          <Badge 
            variant={
              data.systemStatus === 'healthy' ? 'default' :
              data.systemStatus === 'warning' ? 'secondary' :
              'destructive'
            }
          >
            {data.systemStatus}
          </Badge>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Metrics Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {/* CPU Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{data.metrics.cpu.current}%</div>
              <div className="flex items-center gap-1">
                {getTrendIcon(data.metrics.cpu.trend)}
                <span className="text-xs text-muted-foreground">
                  {data.metrics.cpu.trend > 0 ? '+' : ''}{data.metrics.cpu.trend}%
                </span>
              </div>
            </div>
            <Progress value={data.metrics.cpu.current} className="h-2" />
          </CardContent>
        </Card>

        {/* Memory Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{data.metrics.memory.current}%</div>
              <div className="flex items-center gap-1">
                {getTrendIcon(data.metrics.memory.trend)}
                <span className="text-xs text-muted-foreground">
                  {data.metrics.memory.trend > 0 ? '+' : ''}{data.metrics.memory.trend}%
                </span>
              </div>
            </div>
            <Progress value={data.metrics.memory.current} className="h-2" />
          </CardContent>
        </Card>

        {/* Disk Usage */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{data.metrics.disk.current}%</div>
              <div className="flex items-center gap-1">
                {getTrendIcon(data.metrics.disk.trend)}
                <span className="text-xs text-muted-foreground">
                  {data.metrics.disk.trend > 0 ? '+' : ''}{data.metrics.disk.trend}%
                </span>
              </div>
            </div>
            <Progress value={data.metrics.disk.current} className="h-2" />
          </CardContent>
        </Card>

        {/* Network I/O */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network I/O</CardTitle>
            <Wifi className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between mb-2">
              <div className="text-2xl font-bold">{data.metrics.network.current}%</div>
              <div className="flex items-center gap-1">
                {getTrendIcon(data.metrics.network.trend)}
                <span className="text-xs text-muted-foreground">
                  {data.metrics.network.trend > 0 ? '+' : ''}{data.metrics.network.trend}%
                </span>
              </div>
            </div>
            <Progress value={data.metrics.network.current} className="h-2" />
          </CardContent>
        </Card>
      </div>

      {/* Performance Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Avg Response Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.performance.avgResponseTime}ms</div>
            <p className="text-xs text-muted-foreground">API response time</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Requests/Second</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{data.performance.requestsPerSecond}</div>
            <p className="text-xs text-muted-foreground">Current throughput</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Error Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{data.performance.errorRate}%</div>
            <p className="text-xs text-muted-foreground">Failed requests</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Badge variant="destructive" className="text-xs">
                {data.alerts.critical} Critical
              </Badge>
              <Badge variant="secondary" className="text-xs">
                {data.alerts.warning} Warning
              </Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Services Status */}
      <Card>
        <CardHeader>
          <CardTitle>Services Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            {data.services.map((service) => (
              <div key={service.name} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-2">
                  {getStatusIcon(service.status)}
                  <div>
                    <div className="text-sm font-medium">{service.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {service.responseTime}ms • {service.uptime}% uptime
                    </div>
                  </div>
                </div>
                <Badge 
                  variant={
                    service.status === 'online' ? 'default' :
                    service.status === 'degraded' ? 'secondary' :
                    'destructive'
                  }
                  className="text-xs"
                >
                  {service.status}
                </Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}