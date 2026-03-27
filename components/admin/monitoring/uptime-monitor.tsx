"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Globe, 
  CheckCircle, 
  XCircle,
  Clock,
  RefreshCw,
  ExternalLink
} from "lucide-react"

interface UptimeData {
  services: Array<{
    name: string
    url: string
    status: 'up' | 'down' | 'degraded'
    responseTime: number
    uptime: number
    lastCheck: string
    incidents: number
  }>
  overall: {
    uptime: number
    avgResponseTime: number
    totalIncidents: number
    lastIncident: string | null
  }
  history: Array<{
    date: string
    uptime: number
    incidents: number
  }>
}

export function UptimeMonitor() {
  const [data, setData] = useState<UptimeData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchUptimeData()
    // Refresh every 60 seconds
    const interval = setInterval(fetchUptimeData, 60000)
    return () => clearInterval(interval)
  }, [])

  const fetchUptimeData = async () => {
    try {
      const response = await fetch('/api/admin/monitoring/uptime')
      if (response.ok) {
        const uptimeData = await response.json()
        setData(uptimeData)
      }
    } catch (error) {
      console.error('Failed to fetch uptime data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'up':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'down':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'degraded':
        return <Clock className="h-4 w-4 text-yellow-500" />
      default:
        return <Globe className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'up':
        return 'default'
      case 'down':
        return 'destructive'
      case 'degraded':
        return 'secondary'
      default:
        return 'outline'
    }
  }

  const getUptimeColor = (uptime: number) => {
    if (uptime >= 99.9) return 'text-green-600'
    if (uptime >= 99.0) return 'text-yellow-600'
    return 'text-red-600'
  }

  const formatLastCheck = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`
    return date.toLocaleString()
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Uptime Monitor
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

  if (!data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Uptime Monitor
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Failed to load uptime data
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5" />
          Uptime Monitor
        </CardTitle>
        <Button variant="outline" size="sm" onClick={fetchUptimeData}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Overall Stats */}
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className={`text-2xl font-bold ${getUptimeColor(data.overall.uptime)}`}>
              {data.overall.uptime}%
            </div>
            <div className="text-xs text-muted-foreground">Overall Uptime</div>
          </div>
          <div>
            <div className="text-2xl font-bold">
              {data.overall.avgResponseTime}ms
            </div>
            <div className="text-xs text-muted-foreground">Avg Response</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-red-600">
              {data.overall.totalIncidents}
            </div>
            <div className="text-xs text-muted-foreground">Total Incidents</div>
          </div>
        </div>

        {/* Services Status */}
        <div>
          <h4 className="text-sm font-medium mb-3">Services Status</h4>
          <div className="space-y-2">
            {data.services.map((service) => (
              <div key={service.name} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  {getStatusIcon(service.status)}
                  <div>
                    <div className="text-sm font-medium">{service.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {service.url}
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className={`text-sm font-medium ${getUptimeColor(service.uptime)}`}>
                      {service.uptime}%
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {service.responseTime}ms
                    </div>
                  </div>
                  
                  <div className="text-right">
                    <Badge 
                      variant={getStatusColor(service.status) as any}
                      className="text-xs"
                    >
                      {service.status}
                    </Badge>
                    <div className="text-xs text-muted-foreground mt-1">
                      {formatLastCheck(service.lastCheck)}
                    </div>
                  </div>
                  
                  {service.incidents > 0 && (
                    <div className="text-right">
                      <div className="text-sm font-medium text-red-600">
                        {service.incidents}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        incidents
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Uptime History */}
        <div>
          <h4 className="text-sm font-medium mb-3">7-Day History</h4>
          <div className="flex gap-1">
            {data.history.map((day, index) => (
              <div key={index} className="flex-1">
                <div 
                  className={`h-8 rounded ${
                    day.uptime >= 99.9 ? 'bg-green-500' :
                    day.uptime >= 99.0 ? 'bg-yellow-500' :
                    'bg-red-500'
                  }`}
                  title={`${day.date}: ${day.uptime}% uptime, ${day.incidents} incidents`}
                />
                <div className="text-xs text-center text-muted-foreground mt-1">
                  {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
              </div>
            ))}
          </div>
          <div className="flex justify-between text-xs text-muted-foreground mt-2">
            <span>7 days ago</span>
            <span>Today</span>
          </div>
        </div>

        {/* Last Incident */}
        {data.overall.lastIncident && (
          <div className="p-3 rounded-lg border border-red-200 bg-red-50">
            <div className="flex items-center gap-2 mb-1">
              <XCircle className="h-4 w-4 text-red-500" />
              <span className="text-sm font-medium">Last Incident</span>
            </div>
            <div className="text-xs text-muted-foreground">
              {new Date(data.overall.lastIncident).toLocaleString()}
            </div>
          </div>
        )}

        {/* Status Page Link */}
        <div className="pt-4 border-t">
          <Button variant="outline" size="sm" className="w-full">
            <ExternalLink className="h-4 w-4 mr-2" />
            View Public Status Page
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}