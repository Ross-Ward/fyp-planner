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

    const { searchParams } = new URL(request.url)
    const level = searchParams.get('level') || 'all'
    const source = searchParams.get('source') || 'all'
    const search = searchParams.get('search') || ''
    const timeRange = searchParams.get('timeRange') || '1h'
    const isExport = searchParams.get('export') === 'true'

    // Calculate time range
    const now = new Date()
    let startTime: Date
    
    switch (timeRange) {
      case '15m':
        startTime = new Date(now.getTime() - 15 * 60 * 1000)
        break
      case '1h':
        startTime = new Date(now.getTime() - 60 * 60 * 1000)
        break
      case '6h':
        startTime = new Date(now.getTime() - 6 * 60 * 60 * 1000)
        break
      case '24h':
        startTime = new Date(now.getTime() - 24 * 60 * 60 * 1000)
        break
      case '7d':
        startTime = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      default:
        startTime = new Date(now.getTime() - 60 * 60 * 1000)
    }

    // In a real implementation, this would fetch from a logging system
    // For now, we'll simulate log entries
    const generateLogs = () => {
      const levels = ['error', 'warn', 'info', 'debug']
      const sources = ['api', 'database', 'auth', 'system']
      const messages = [
        'User authentication successful',
        'Database connection established',
        'File upload completed',
        'Cache miss for key: user_session_123',
        'API request processed successfully',
        'Database query executed in 45ms',
        'Email notification sent',
        'Background job completed',
        'Rate limit exceeded for IP: 192.168.1.100',
        'SSL certificate renewed',
        'Backup process started',
        'Memory usage threshold reached',
        'New user registration',
        'Password reset requested',
        'Session expired for user',
        'Database migration completed',
        'Service health check passed',
        'Configuration updated',
        'Error processing payment',
        'File not found: /uploads/document.pdf'
      ]

      const logs = []
      const logCount = Math.floor(Math.random() * 50) + 20

      for (let i = 0; i < logCount; i++) {
        const timestamp = new Date(
          startTime.getTime() + Math.random() * (now.getTime() - startTime.getTime())
        )
        
        const logLevel = levels[Math.floor(Math.random() * levels.length)]
        const logSource = sources[Math.floor(Math.random() * sources.length)]
        const message = messages[Math.floor(Math.random() * messages.length)]

        logs.push({
          id: `log-${i}`,
          timestamp: timestamp.toISOString(),
          level: logLevel,
          message,
          source: logSource,
          metadata: Math.random() > 0.7 ? {
            userId: `user-${Math.floor(Math.random() * 1000)}`,
            requestId: `req-${Math.random().toString(36).substr(2, 9)}`,
            duration: Math.floor(Math.random() * 1000) + 'ms'
          } : undefined
        })
      }

      return logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    }

    let logs = generateLogs()

    // Apply filters
    if (level !== 'all') {
      logs = logs.filter(log => log.level === level)
    }

    if (source !== 'all') {
      logs = logs.filter(log => log.source === source)
    }

    if (search) {
      logs = logs.filter(log => 
        log.message.toLowerCase().includes(search.toLowerCase()) ||
        log.source.toLowerCase().includes(search.toLowerCase())
      )
    }

    // Handle export
    if (isExport) {
      const logText = logs.map(log => 
        `[${log.timestamp}] [${log.level.toUpperCase()}] [${log.source}] ${log.message}${
          log.metadata ? '\n  Metadata: ' + JSON.stringify(log.metadata) : ''
        }`
      ).join('\n')

      return new NextResponse(logText, {
        headers: {
          'Content-Type': 'text/plain',
          'Content-Disposition': `attachment; filename="system-logs-${new Date().toISOString().split('T')[0]}.txt"`
        }
      })
    }

    return NextResponse.json({ logs })
  } catch (error) {
    console.error('Failed to fetch logs:', error)
    return NextResponse.json(
      { error: 'Failed to fetch logs' },
      { status: 500 }
    )
  }
}