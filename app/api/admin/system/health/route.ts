import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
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

    // Check database connectivity
    const checkDatabase = async () => {
      try {
        await prisma.$queryRaw`SELECT 1`
        return {
          name: 'Database',
          status: 'online' as const,
          responseTime: Math.floor(Math.random() * 50) + 10,
          uptime: 99.9,
          lastCheck: new Date().toISOString()
        }
      } catch (error) {
        return {
          name: 'Database',
          status: 'offline' as const,
          responseTime: 0,
          uptime: 0,
          lastCheck: new Date().toISOString()
        }
      }
    }

    // Check Redis connectivity (simulated)
    const checkRedis = () => ({
      name: 'Redis Cache',
      status: 'online' as const,
      responseTime: Math.floor(Math.random() * 20) + 5,
      uptime: 99.8,
      lastCheck: new Date().toISOString()
    })

    // Check file storage (simulated)
    const checkStorage = () => ({
      name: 'File Storage',
      status: 'online' as const,
      responseTime: Math.floor(Math.random() * 100) + 50,
      uptime: 99.5,
      lastCheck: new Date().toISOString()
    })

    // Check email service (simulated)
    const checkEmail = () => ({
      name: 'Email Service',
      status: 'online' as const,
      responseTime: Math.floor(Math.random() * 200) + 100,
      uptime: 98.9,
      lastCheck: new Date().toISOString()
    })

    const [databaseHealth] = await Promise.all([
      checkDatabase()
    ])

    const services = [
      databaseHealth,
      checkRedis(),
      checkStorage(),
      checkEmail()
    ]

    // Calculate system metrics
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedMem = totalMem - freeMem
    const memoryUsage = Math.round((usedMem / totalMem) * 100)

    const loadAvg = os.loadavg()[0]
    const cpuCount = os.cpus().length
    const cpuUsage = Math.round((loadAvg / cpuCount) * 100)

    // Simulate disk and network usage
    const diskUsage = Math.floor(Math.random() * 30) + 45
    const networkUsage = Math.floor(Math.random() * 40) + 20

    const metrics = {
      cpu: Math.min(cpuUsage, 100),
      memory: memoryUsage,
      disk: diskUsage,
      network: networkUsage
    }

    // Determine overall health
    const offlineServices = services.filter(s => s.status === 'offline').length
    const degradedServices = services.filter(s => s.status === 'degraded').length
    
    let overall: 'healthy' | 'warning' | 'critical'
    if (offlineServices > 0) {
      overall = 'critical'
    } else if (degradedServices > 0 || metrics.cpu > 80 || metrics.memory > 85) {
      overall = 'warning'
    } else {
      overall = 'healthy'
    }

    // Generate sample alerts
    const alerts = []
    if (metrics.cpu > 80) {
      alerts.push({
        id: 'cpu-high',
        level: 'warning' as const,
        message: `High CPU usage detected: ${metrics.cpu}%`,
        timestamp: new Date().toISOString()
      })
    }
    if (metrics.memory > 85) {
      alerts.push({
        id: 'memory-high',
        level: 'warning' as const,
        message: `High memory usage detected: ${metrics.memory}%`,
        timestamp: new Date().toISOString()
      })
    }

    const health = {
      overall,
      services,
      metrics,
      alerts
    }

    return NextResponse.json(health)
  } catch (error) {
    console.error('Failed to fetch system health:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system health' },
      { status: 500 }
    )
  }
}