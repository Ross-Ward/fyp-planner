"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { 
  Activity, 
  Database, 
  Server, 
  Wifi, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw
} from "lucide-react"

interface SystemHealth {
  overall: 'healthy' | 'warning' | 'critical'
  services: Array<{
    name: string
    status: 'online' | 'offline' | 'degraded'
    responseTime: number
    uptime: number
    lastCheck: string
  }>
  metrics: {
    cpu: number
    memory: number
    disk: number
    network: number
  }
  alerts: Array<{
    id: string
    level: 'info' | 'warning' | 'error'
    message: string
    timestamp: string
  }>
}

export function SystemHealthWidget() {
  const [health, setHealth] = useState<SystemHealth | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const fetchHealth = async () => {
    try {
      const response = await fetch('/api/admin/system/health')
      if (response.ok) {
        const data = await response.json()
        setHealth(data)
      }
    } catch (error) {
      console.error('Failed to fetch system health:', error)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  useEffect(() => {
    fetchHealth()
    // Refresh every 60 seconds
    const interval = setInterval(fetchHealth, 60000)
    return () => clearInterval(interval)
  }, [])

  const handleRefresh = async () => {
    setRefreshing(true)
    await fetchHealth()
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
      case 'healthy':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'degraded':
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      case 'offline':
      case 'critical':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online':
      case 'healthy':
        return 'default'
      case 'degraded':
      case 'warning':
        return 'secondary'
      case 'offline':
      case 'critical':
        return 'destructive'
      default:
        return 'outline'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Health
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

  if (!health) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            System Health
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Failed to load system health
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          System Health
          {getStatusIcon(health.overall)}
        </CardTitle>
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={handleRefresh}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Overall Status */}
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Overall Status</span>
          <Badge variant={getStatusColor(health.overall) as any}>
            {health.overall}
          </Badge>
        </div>

        {/* Services Status */}
        <div>
          <h4 className="text-sm font-medium mb-2">Services</h4>
          <div className="space-y-2">
            {health.services.map((service) => (
              <div key={service.name} className="flex items-center justify-between p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  {getStatusIcon(service.status)}
                  <span className="text-sm">{service.name}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>{service.responseTime}ms</span>
                  <span>{service.uptime}% uptime</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-2">System Metrics</h4>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>CPU Usage</span>
                <span>{health.metrics.cpu}%</span>
              </div>
              <Progress value={health.metrics.cpu} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Memory Usage</span>
                <span>{health.metrics.memory}%</span>
              </div>
              <Progress value={health.metrics.memory} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Disk Usage</span>
                <span>{health.metrics.disk}%</span>
              </div>
              <Progress value={health.metrics.disk} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Network I/O</span>
                <span>{health.metrics.network}%</span>
              </div>
              <Progress value={health.metrics.network} className="h-2" />
            </div>
          </div>
        </div>

        {/* Recent Alerts */}
        {health.alerts.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-2">Recent Alerts</h4>
            <div className="space-y-2">
              {health.alerts.slice(0, 3).map((alert) => (
                <div key={alert.id} className="flex items-start gap-2 p-2 rounded-lg border">
                  {getStatusIcon(alert.level)}
                  <div className="flex-1 min-w-0">
                    <div className="text-sm">{alert.message}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(alert.timestamp).toLocaleString()}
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