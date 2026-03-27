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

    // Get user statistics
    const [totalUsers, totalStudents, totalLecturers] = await Promise.all([
      prisma.user.count(),
      prisma.student.count(),
      prisma.lecturer.count()
    ])

    // Get active projects count
    const activeProjects = await prisma.project.count({
      where: {
        status: {
          in: ['ACTIVE', 'IN_PROGRESS']
        }
      }
    })

    // Calculate system uptime
    const uptimeSeconds = process.uptime()
    const days = Math.floor(uptimeSeconds / 86400)
    const hours = Math.floor((uptimeSeconds % 86400) / 3600)
    const minutes = Math.floor((uptimeSeconds % 3600) / 60)
    const systemUptime = `${days}d ${hours}h ${minutes}m`

    // Get system metrics
    const totalMem = os.totalmem()
    const freeMem = os.freemem()
    const usedMem = totalMem - freeMem
    const memoryUsage = Math.round((usedMem / totalMem) * 100)

    // Get CPU load average (1 minute)
    const loadAvg = os.loadavg()[0]
    const cpuCount = os.cpus().length
    const serverLoad = Math.round((loadAvg / cpuCount) * 100)

    // Simulate database size (in production, this would query actual DB size)
    const databaseSize = "2.4 GB"

    // Simulate disk usage (in production, this would check actual disk usage)
    const diskUsage = Math.floor(Math.random() * 30) + 45 // 45-75%

    const overview = {
      totalUsers,
      totalStudents,
      totalLecturers,
      activeProjects,
      systemUptime,
      databaseSize,
      serverLoad: Math.min(serverLoad, 100),
      diskUsage
    }

    return NextResponse.json(overview)
  } catch (error) {
    console.error('Failed to fetch system overview:', error)
    return NextResponse.json(
      { error: 'Failed to fetch system overview' },
      { status: 500 }
    )
  }
}