import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import os from 'os'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get system metrics
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedMem = totalMem - freeMem
    const memoryUsage = Math.round((usedMem / totalMem) * 100)

    const loadAvg = os.loadavg()[0]
    const cpuCount = os.cpus().length
    const cpuUsage = Math.round((loadAvg / cpuCount) * 100)

    // Simulate additional metrics
    const diskUsage = Math.floor(Math.random() * 30) + 45
    const networkUsage = Math.floor(Math.random() * 40) + 20

    // Simulate service status
    const services = [
      {
        name: 'API Server',
        status: 'online',
        responseTime: Math.floor(Math.random() * 50) + 20,
        uptime: 99.9,
        lastCheck: new Date().toISOString()
      },
      {
        name: 'Database',
        status: 'online',
        responseTime: Math.floor(Math.random() * 30) + 10,
        uptime: 99.8,
        lastCheck: new Date().toISOString()
      },
      {
        name: 'Redis Cache',
        status: 'online',
        responseTime: Math.floor(Math.random() * 20) + 5,
        uptime: 99.7,
        lastCheck: new Date().toISOString()
      },
      {
        name: 'File Storage',
        status: 'online',
        responseTime: Math.floor(Math.random() * 100) + 50,
        uptime: 99.5,
        lastCheck: new Date().toISOString()
      }
    ]

    // Determine overall system status
    const offlineServices = services.filter(s => s.status === 'offline').length
    const degradedServices = services.filter(s => s.status === 'degraded').length
    
    let systemStatus: 'healthy' | 'warning' | 'critical'
    if (offlineServices > 0) {
      systemStatus = 'critical'
    } else if (degradedServices > 0 || cpuUsage > 80 || memoryUsage > 85) {
      systemStatus = 'warning'
    } else {
      systemStatus = 'healthy'
    }

    // Simulate performance metrics
    const performance = {
      avgResponseTime: Math.floor(Math.random() * 200) + 100,
      requestsPerSecond: Math.floor(Math.random() * 100) + 50,
      errorRate: Math.random() * 2, // 0-2%
      throughput: Math.floor(Math.random() * 1000) + 500
    }

    // Simulate alert counts
    const alerts = {
      critical: cpuUsage > 90 || memoryUsage > 90 ? 1 : 0,
      warning: cpuUsage > 80 || memoryUsage > 85 ? 1 : 0,
      info: Math.floor(Math.random() * 3)
    }

    const monitoringData = {
      systemStatus,
      services,
      metrics: {
        cpu: { 
          current: Math.min(cpuUsage, 100), 
          trend: Math.floor(Math.random() * 10) - 5 
        },
        memory: { 
          current: memoryUsage, 
          trend: Math.floor(Math.random() * 8) - 4 
        },
        disk: { 
          current: diskUsage, 
          trend: Math.floor(Math.random() * 6) - 2 
        },
        network: { 
          current: networkUsage, 
          trend: Math.floor(Math.random() * 12) - 6 
        }
      },
      alerts,
      performance
    }

    return NextResponse.json(monitoringData)
  } catch (error) {
    console.error('Failed to fetch monitoring dashboard data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch monitoring data' },
      { status: 500 }
    )
  }
}