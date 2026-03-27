import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // In a real implementation, this would fetch from performance monitoring tools
    // For now, we'll simulate performance data
    const performanceData = {
      responseTime: {
        current: Math.floor(Math.random() * 200) + 100, // 100-300ms
        average: Math.floor(Math.random() * 150) + 120, // 120-270ms
        p95: Math.floor(Math.random() * 300) + 200, // 200-500ms
        p99: Math.floor(Math.random() * 500) + 400, // 400-900ms
        trend: Math.floor(Math.random() * 20) - 10 // -10% to +10%
      },
      throughput: {
        current: Math.floor(Math.random() * 100) + 50, // 50-150 RPS
        peak: Math.floor(Math.random() * 200) + 150, // 150-350 RPS
        average: Math.floor(Math.random() * 80) + 70, // 70-150 RPS
        trend: Math.floor(Math.random() * 15) - 5 // -5% to +10%
      },
      errorRate: {
        current: Math.random() * 3, // 0-3%
        threshold: 5.0, // 5% threshold
        trend: Math.floor(Math.random() * 6) - 3 // -3% to +3%
      },
      availability: {
        current: 99.5 + Math.random() * 0.4, // 99.5-99.9%
        target: 99.9,
        uptime: `${Math.floor(Math.random() * 30) + 15}d ${Math.floor(Math.random() * 24)}h ${Math.floor(Math.random() * 60)}m`
      },
      recommendations: []
    }

    // Generate recommendations based on metrics
    if (performanceData.responseTime.current > 250) {
      performanceData.recommendations.push({
        type: 'performance',
        message: 'Consider optimizing database queries or adding caching to reduce response times',
        priority: 'high'
      })
    }

    if (performanceData.errorRate.current > 2) {
      performanceData.recommendations.push({
        type: 'performance',
        message: 'Error rate is elevated. Review recent deployments and error logs',
        priority: 'high'
      })
    }

    if (performanceData.throughput.current > performanceData.throughput.average * 1.5) {
      performanceData.recommendations.push({
        type: 'scaling',
        message: 'Traffic is significantly above average. Consider scaling up resources',
        priority: 'medium'
      })
    }

    if (performanceData.availability.current < performanceData.availability.target) {
      performanceData.recommendations.push({
        type: 'optimization',
        message: 'Availability is below SLA target. Review system reliability measures',
        priority: 'high'
      })
    }

    // Round numbers for display
    performanceData.errorRate.current = Math.round(performanceData.errorRate.current * 100) / 100
    performanceData.availability.current = Math.round(performanceData.availability.current * 100) / 100

    return NextResponse.json(performanceData)
  } catch (error) {
    console.error('Failed to fetch performance data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch performance data' },
      { status: 500 }
    )
  }
}