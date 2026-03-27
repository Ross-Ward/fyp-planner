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

    // In a real implementation, this would fetch from uptime monitoring services
    // For now, we'll simulate uptime data
    const services = [
      {
        name: 'Main Website',
        url: 'https://fyp-planner.com',
        status: 'up' as const,
        responseTime: Math.floor(Math.random() * 200) + 100,
        uptime: 99.9,
        lastCheck: new Date().toISOString(),
        incidents: 0
      },
      {
        name: 'API Endpoint',
        url: 'https://api.fyp-planner.com',
        status: 'up' as const,
        responseTime: Math.floor(Math.random() * 150) + 50,
        uptime: 99.8,
        lastCheck: new Date().toISOString(),
        incidents: 1
      },
      {
        name: 'File Storage',
        url: 'https://files.fyp-planner.com',
        status: 'up' as const,
        responseTime: Math.floor(Math.random() * 300) + 200,
        uptime: 99.5,
        lastCheck: new Date().toISOString(),
        incidents: 2
      },
      {
        name: 'Database',
        url: 'Internal',
        status: 'up' as const,
        responseTime: Math.floor(Math.random() * 50) + 10,
        uptime: 99.9,
        lastCheck: new Date().toISOString(),
        incidents: 0
      }
    ]

    // Calculate overall metrics
    const overall = {
      uptime: services.reduce((sum, service) => sum + service.uptime, 0) / services.length,
      avgResponseTime: Math.round(services.reduce((sum, service) => sum + service.responseTime, 0) / services.length),
      totalIncidents: services.reduce((sum, service) => sum + service.incidents, 0),
      lastIncident: services.some(s => s.incidents > 0) ? 
        new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString() : 
        null
    }

    // Generate 7-day history
    const history = []
    for (let i = 6; i >= 0; i--) {
      const date = new Date()
      date.setDate(date.getDate() - i)
      
      history.push({
        date: date.toISOString().split('T')[0],
        uptime: 99.0 + Math.random() * 0.9, // 99.0-99.9%
        incidents: Math.random() > 0.8 ? Math.floor(Math.random() * 3) : 0
      })
    }

    // Round overall uptime
    overall.uptime = Math.round(overall.uptime * 100) / 100

    const uptimeData = {
      services,
      overall,
      history
    }

    return NextResponse.json(uptimeData)
  } catch (error) {
    console.error('Failed to fetch uptime data:', error)
    return NextResponse.json(
      { error: 'Failed to fetch uptime data' },
      { status: 500 }
    )
  }
}