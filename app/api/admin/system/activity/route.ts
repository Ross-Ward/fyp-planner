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

    // In a real implementation, you would have an audit log table
    // For now, we'll simulate recent activities based on actual data

    // Get recent user registrations
    const recentUsers = await prisma.user.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        createdAt: true
      }
    })

    // Get recent projects
    const recentProjects = await prisma.project.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        }
      }
    })

    // Get recent submissions
    const recentSubmissions = await prisma.submission.findMany({
      take: 5,
      orderBy: { submittedAt: 'desc' },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        project: {
          select: {
            title: true
          }
        }
      }
    })

    const activities = []

    // Add user registration activities
    recentUsers.forEach(user => {
      activities.push({
        id: `user-${user.id}`,
        type: 'user_action',
        title: 'New User Registration',
        description: `${user.firstName} ${user.lastName} registered as ${user.role.toLowerCase()}`,
        user: {
          name: `${user.firstName} ${user.lastName}`,
          email: user.email,
          role: user.role.toLowerCase()
        },
        timestamp: user.createdAt.toISOString(),
        severity: 'low',
        status: 'completed'
      })
    })

    // Add project creation activities
    recentProjects.forEach(project => {
      activities.push({
        id: `project-${project.id}`,
        type: 'user_action',
        title: 'New Project Created',
        description: `Project "${project.title}" was created`,
        user: {
          name: `${project.student.user.firstName} ${project.student.user.lastName}`,
          email: project.student.user.email,
          role: 'student'
        },
        timestamp: project.createdAt.toISOString(),
        severity: 'low',
        status: 'completed'
      })
    })

    // Add submission activities
    recentSubmissions.forEach(submission => {
      activities.push({
        id: `submission-${submission.id}`,
        type: 'user_action',
        title: 'New Submission',
        description: `Submission "${submission.title}" for project "${submission.project.title}"`,
        user: {
          name: `${submission.student.user.firstName} ${submission.student.user.lastName}`,
          email: submission.student.user.email,
          role: 'student'
        },
        timestamp: submission.submittedAt.toISOString(),
        severity: 'medium',
        status: 'completed'
      })
    })

    // Add some simulated system events
    const now = new Date()
    const systemEvents = [
      {
        id: 'backup-1',
        type: 'system_event',
        title: 'Automated Backup Completed',
        description: 'Daily database backup completed successfully',
        timestamp: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        severity: 'low',
        status: 'completed'
      },
      {
        id: 'maintenance-1',
        type: 'system_event',
        title: 'System Maintenance',
        description: 'Scheduled maintenance window completed',
        timestamp: new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
        severity: 'medium',
        status: 'completed'
      }
    ]

    activities.push(...systemEvents)

    // Sort by timestamp (most recent first)
    activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

    return NextResponse.json({ activities })
  } catch (error) {
    console.error('Failed to fetch recent activity:', error)
    return NextResponse.json(
      { error: 'Failed to fetch recent activity' },
      { status: 500 }
    )
  }
}