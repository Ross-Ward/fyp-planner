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

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Get user statistics
    const [newUsersToday, pendingApprovals, suspendedUsers] = await Promise.all([
      prisma.user.count({
        where: {
          createdAt: {
            gte: today
          }
        }
      }),
      prisma.user.count({
        where: {
          emailVerified: null
        }
      }),
      prisma.user.count({
        where: {
          // Assuming we have a status field for suspended users
          // For now, we'll simulate this
        }
      })
    ])

    // Get recent users
    const recentUsers = await prisma.user.findMany({
      take: 10,
      orderBy: {
        createdAt: 'desc'
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        role: true,
        emailVerified: true,
        createdAt: true
      }
    })

    const formattedRecentUsers = recentUsers.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role.toLowerCase(),
      status: user.emailVerified ? 'active' : 'pending',
      createdAt: user.createdAt.toISOString()
    }))

    const stats = {
      newUsersToday,
      pendingApprovals,
      suspendedUsers: 0, // Simulated for now
      recentUsers: formattedRecentUsers
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error('Failed to fetch user stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch user stats' },
      { status: 500 }
    )
  }
}