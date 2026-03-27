import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get current active users (simulated - in production, track active sessions)
    const activeUsers = Math.floor(Math.random() * 50) + 20

    // Get total sessions today
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    // Simulate session data (in production, track actual sessions)
    const totalSessions = Math.floor(Math.random() * 200) + 100
    const peakConcurrentUsers = Math.floor(Math.random() * 30) + activeUsers
    const avgSessionDuration = Math.floor(Math.random() * 60) + 30

    // Get file statistics
    const totalFiles = await prisma.file.count()

    // Simulate storage metrics (in production, get from actual storage service)
    const storageUsed = "1.2 GB"
    const bandwidthUsed = "45.6 MB"
    const backupSize = "890 MB"

    // Simulate performance metrics
    const avgResponseTime = Math.floor(Math.random() * 200) + 100
    const requestsPerMinute = Math.floor(Math.random() * 500) + 200
    const errorRate = Math.random() * 2 // 0-2%
    const uptime = 99.5 + Math.random() * 0.4 // 99.5-99.9%

    // Simulate trends (percentage change from previous period)
    const userGrowth = Math.floor(Math.random() * 20) - 5 // -5% to +15%
    const performanceChange = Math.floor(Math.random() * 10) - 5 // -5% to +5%
    const storageGrowth = Math.floor(Math.random() * 15) + 2 // +2% to +17%

    const metrics = {
      performance: {
        avgResponseTime,
        requestsPerMinute,
        errorRate: Math.round(errorRate * 100) / 100,
        uptime: Math.round(uptime * 100) / 100
      },
      usage: {
        activeUsers,
        totalSessions,
        peakConcurrentUsers,
        avgSessionDuration
      },
      storage: {
        totalFiles,
        storageUsed,
        bandwidthUsed,
        backupSize
      },
      trends: {
        userGrowth,
        performanceChange,
        storageGrowth
      }
    }

    return NextResponse.json(metrics)
  } catch (error) {
    console.error('Failed to fetch system metrics:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system metrics' },
      { status: 500 }
    )
  }
}