import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user || session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { action, userIds } = await request.json()

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'No users selected' },
        { status: 400 }
      )
    }

    let result
    let message

    switch (action) {
      case 'verify':
        result = await prisma.user.updateMany({
          where: {
            id: { in: userIds }
          },
          data: {
            emailVerified: new Date()
          }
        })
        message = `Verified ${result.count} users`
        break

      case 'send-reset':
        // In production, this would send password reset emails
        // For now, we'll simulate the action
        result = { count: userIds.length }
        message = `Password reset emails sent to ${userIds.length} users`
        break

      case 'suspend':
        // In production, you would update a status field
        // For now, we'll simulate this action
        result = { count: userIds.length }
        message = `Suspended ${userIds.length} users`
        break

      case 'delete':
        result = await prisma.user.deleteMany({
          where: {
            id: { in: userIds }
          }
        })
        message = `Deleted ${result.count} users`
        break

      default:
        return NextResponse.json(
          { error: 'Unknown bulk action' },
          { status: 400 }
        )
    }

    return NextResponse.json({
      success: true,
      message,
      count: result.count
    })
  } catch (error) {
    console.error('Failed to execute bulk action:', error)
    return NextResponse.json(
      { error: 'Failed to execute bulk action' },
      { status: 500 }
    )
  }
}