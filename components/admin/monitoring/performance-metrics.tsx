"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { 
  Activity, 
  Clock, 
  Zap,
  TrendingUp,
  TrendingDown,
  RefreshCw
} from "lucide-react"

interface PerformanceData {
  responseTime: {
    current: number
    average: number
    p95: number
    p99: number
    trend: number
  }
  throughput: {
    current: number
    peak: number
    average: number
    trend: number
  }
  errorRate: {
    current: number
    threshold: number
    trend: number
  }
  availability: {
    current: number
    target: number
    uptime: string
  }
  recommendations: Array<{
    type: 'performance' | 'optimization' | 'scaling'
    message: string
    priority: 'high' | 'medium' | 'low'
  }>
}

export function PerformanceMetrics() {
  const [data, setData] = useState<PerformanceData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPerformanceData()
    // Refresh every 60 seconds
    const interval = setInterval(fetchPerformanceData, 60000)
    return () => clearInterval(interval)
  }, [])

  const fetchPerformanceData = async () => {
    try {
      const response = await fetch('/api/admin/monitoring/performance')
      if (response.ok) {
        const performanceData = await response.json()
        setData(performanceData)
      }
    } catch (error) {
      console.error('Failed to fetch performance data:', error)
    } finally {
      setLoading(false)
    }
  }

  const getTrendIcon = (trend: number) => {
    if (trend > 0) return <TrendingUp className="h-3 w-3 text-red-500" />
    if (trend < 0) return <TrendingDown className="h-3 w-3 text-green-500" />
    return null
  }

  const getTrendColor = (trend: number) => {
    if (trend > 0) return "text-red-600"
    if (trend < 0) return "text-green-600"
    return "text-muted-foreground"
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'border-red-500 bg-red-50'
      case 'medium':
        return 'border-yellow-500 bg-yellow-50'
      case 'low':
        return 'border-blue-500 bg-blue-50'
      default:
        return 'border-gray-500 bg-gray-50'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Performance Metrics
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
            <Activity className="h-5 w-5" />
            Performance Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground">
            Failed to load performance data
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
          Performance Metrics
        </CardTitle>
        <Button variant="outline" size="sm" onClick={fetchPerformanceData}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Response Time Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Response Time
          </h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Current</span>
                <div className="flex items-center gap-1">
                  <span className="font-medium">{data.responseTime.current}ms</span>
                  {getTrendIcon(data.responseTime.trend)}
                  <span className={`text-xs ${getTrendColor(data.responseTime.trend)}`}>
                    {data.responseTime.trend > 0 ? '+' : ''}{data.responseTime.trend}%
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Average</span>
                <span className="font-medium">{data.responseTime.average}ms</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">95th Percentile</span>
                <span className="font-medium">{data.responseTime.p95}ms</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">99th Percentile</span>
                <span className="font-medium">{data.responseTime.p99}ms</span>
              </div>
            </div>
          </div>
        </div>

        {/* Throughput Metrics */}
        <div>
          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4" />
            Throughput
          </h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Current RPS</span>
              <div className="flex items-center gap-1">
                <span className="font-medium">{data.throughput.current}</span>
                {getTrendIcon(data.throughput.trend)}
                <span className={`text-xs ${getTrendColor(data.throughput.trend)}`}>
                  {data.throughput.trend > 0 ? '+' : ''}{data.throughput.trend}%
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Peak RPS</span>
              <span className="font-medium">{data.throughput.peak}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Average RPS</span>
              <span className="font-medium">{data.throughput.average}</span>
            </div>
          </div>
        </div>

        {/* Error Rate */}
        <div>
          <h4 className="text-sm font-medium mb-3">Error Rate</h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Current</span>
              <div className="flex items-center gap-1">
                <span className={`font-medium ${data.errorRate.current > data.errorRate.threshold ? 'text-red-600' : 'text-green-600'}`}>
                  {data.errorRate.current}%
                </span>
                {getTrendIcon(data.errorRate.trend)}
                <span className={`text-xs ${getTrendColor(data.errorRate.trend)}`}>
                  {data.errorRate.trend > 0 ? '+' : ''}{data.errorRate.trend}%
                </span>
              </div>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Threshold</span>
              <span className="font-medium">{data.errorRate.threshold}%</span>
            </div>
            <Progress 
              value={(data.errorRate.current / data.errorRate.threshold) * 100} 
              className="h-2"
            />
          </div>
        </div>

        {/* Availability */}
        <div>
          <h4 className="text-sm font-medium mb-3">Availability</h4>
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Current</span>
              <span className={`font-medium ${data.availability.current >= data.availability.target ? 'text-green-600' : 'text-red-600'}`}>
                {data.availability.current}%
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Target SLA</span>
              <span className="font-medium">{data.availability.target}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">Uptime</span>
              <span className="font-medium">{data.availability.uptime}</span>
            </div>
            <Progress 
              value={(data.availability.current / 100) * 100} 
              className="h-2"
            />
          </div>
        </div>

        {/* Performance Recommendations */}
        {data.recommendations.length > 0 && (
          <div>
            <h4 className="text-sm font-medium mb-3">Recommendations</h4>
            <div className="space-y-2">
              {data.recommendations.map((rec, index) => (
                <div 
                  key={index} 
                  className={`p-3 rounded-lg border-l-4 ${getPriorityColor(rec.priority)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="text-sm font-medium capitalize">
                        {rec.type} Recommendation
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {rec.message}
                      </div>
                    </div>
                    <div className={`text-xs px-2 py-1 rounded ${
                      rec.priority === 'high' ? 'bg-red-100 text-red-800' :
                      rec.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {rec.priority}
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