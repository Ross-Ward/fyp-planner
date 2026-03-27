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

    // In a real implementation, this would fetch from a database
    // For now, we'll simulate alerts
    const now = new Date()
    const alerts = [
      {
        id: 'alert-1',
        title: 'High CPU Usage Detected',
        description: 'CPU usage has exceeded 85% for the last 5 minutes',
        severity: 'warning' as const,
        status: 'active' as const,
        source: 'System Monitor',
        timestamp: new Date(now.getTime() - 10 * 60 * 1000).toISOString() // 10 minutes ago
      },
      {
        id: 'alert-2',
        title: 'Database Connection Pool Full',
        description: 'All database connections are in use, new requests may be delayed',
        severity: 'critical' as const,
        status: 'acknowledged' as const,
        source: 'Database Monitor',
        timestamp: new Date(now.getTime() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
        acknowledgedBy: 'admin@example.com'
      },
      {
        id: 'alert-3',
        title: 'Disk Space Warning',
        description: 'Disk usage has reached 75% on the main storage volume',
        severity: 'warning' as const,
        status: 'active' as const,
        source: 'Storage Monitor',
        timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
      },
      {
        id: 'alert-4',
        title: 'Backup Completed Successfully',
        description: 'Daily database backup completed without errors',
        severity: 'info' as const,
        status: 'resolved' as const,
        source: 'Backup Service',
        timestamp: new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
        resolvedAt: new Date(now.getTime() - 3.5 * 60 * 60 * 1000).toISOString()
      },
      {
        id: 'alert-5',
        title: 'High Memory Usage',
        description: 'Memory usage has been consistently above 80% for the last hour',
        severity: 'warning' as const,
        status: 'active' as const,
        source: 'System Monitor',
        timestamp: new Date(now.getTime() - 1 * 60 * 60 * 1000).toISOString() // 1 hour ago
      }
    ]

    return NextResponse.json({ alerts })
  } catch (error) {
    console.error('Failed to fetch alerts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch alerts' },
      { status: 500 }
    )
  }
}