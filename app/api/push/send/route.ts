import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import webpush from 'web-push'

// Configure web-push with VAPID keys
webpush.setVapidDetails(
  'mailto:admin@fyp-planner.com',
  process.env.VAPID_PUBLIC_KEY!,
  process.env.VAPID_PRIVATE_KEY!
)

interface PushNotificationPayload {
  title: string
  body: string
  icon?: string
  badge?: string
  data?: any
  actions?: Array<{
    action: string
    title: string
    icon?: string
  }>
  tag?: string
  requireInteraction?: boolean
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { 
      userIds, 
      title, 
      body, 
      icon = '/icons/icon-192x192.png',
      badge = '/icons/badge-72x72.png',
      data = {},
      actions = [],
      tag,
      requireInteraction = false
    } = await request.json()

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'User IDs required' },
        { status: 400 }
      )
    }

    if (!title || !body) {
      return NextResponse.json(
        { error: 'Title and body required' },
        { status: 400 }
      )
    }

    // Get push subscriptions for the specified users
    const subscriptions = await prisma.pushSubscription.findMany({
      where: {
        userId: {
          in: userIds
        }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (subscriptions.length === 0) {
      return NextResponse.json(
        { message: 'No active subscriptions found' },
        { status: 200 }
      )
    }

    const payload: PushNotificationPayload = {
      title,
      body,
      icon,
      badge,
      data: {
        ...data,
        timestamp: Date.now(),
        url: data.url || '/dashboard'
      },
      actions,
      tag,
      requireInteraction
    }

    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          const pushSubscription = {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth
            }
          }

          await webpush.sendNotification(
            pushSubscription,
            JSON.stringify(payload),
            {
              TTL: 24 * 60 * 60, // 24 hours
              urgency: 'normal'
            }
          )

          return { success: true, userId: subscription.userId }
        } catch (error: any) {
          console.error(`Failed to send notification to user ${subscription.userId}:`, error)
          
          // Remove invalid subscriptions
          if (error.statusCode === 410 || error.statusCode === 404) {
            await prisma.pushSubscription.delete({
              where: { id: subscription.id }
            })
          }

          return { success: false, userId: subscription.userId, error: error.message }
        }
      })
    )

    const successful = results.filter(result => 
      result.status === 'fulfilled' && result.value.success
    ).length

    const failed = results.length - successful

    // Log notification for analytics
    await prisma.notificationLog.create({
      data: {
        type: 'push',
        title,
        body,
        recipientCount: userIds.length,
        successCount: successful,
        failureCount: failed,
        payload: JSON.stringify(payload),
        sentBy: session.user.id
      }
    })

    return NextResponse.json({
      success: true,
      sent: successful,
      failed: failed,
      total: results.length
    })
  } catch (error) {
    console.error('Push notification error:', error)
    return NextResponse.json(
      { error: 'Failed to send notifications' },
      { status: 500 }
    )
  }
}

// Send notification to all users (admin only)
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Check if user is admin
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true }
    })

    if (user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const { 
      title, 
      body, 
      icon = '/icons/icon-192x192.png',
      badge = '/icons/badge-72x72.png',
      data = {},
      actions = [],
      tag,
      requireInteraction = false
    } = await request.json()

    if (!title || !body) {
      return NextResponse.json(
        { error: 'Title and body required' },
        { status: 400 }
      )
    }

    // Get all active push subscriptions
    const subscriptions = await prisma.pushSubscription.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true
          }
        }
      }
    })

    if (subscriptions.length === 0) {
      return NextResponse.json(
        { message: 'No active subscriptions found' },
        { status: 200 }
      )
    }

    const payload: PushNotificationPayload = {
      title,
      body,
      icon,
      badge,
      data: {
        ...data,
        timestamp: Date.now(),
        url: data.url || '/dashboard'
      },
      actions,
      tag,
      requireInteraction
    }

    const results = await Promise.allSettled(
      subscriptions.map(async (subscription) => {
        try {
          const pushSubscription = {
            endpoint: subscription.endpoint,
            keys: {
              p256dh: subscription.p256dh,
              auth: subscription.auth
            }
          }

          await webpush.sendNotification(
            pushSubscription,
            JSON.stringify(payload),
            {
              TTL: 24 * 60 * 60, // 24 hours
              urgency: 'normal'
            }
          )

          return { success: true, userId: subscription.userId }
        } catch (error: any) {
          console.error(`Failed to send notification to user ${subscription.userId}:`, error)
          
          // Remove invalid subscriptions
          if (error.statusCode === 410 || error.statusCode === 404) {
            await prisma.pushSubscription.delete({
              where: { id: subscription.id }
            })
          }

          return { success: false, userId: subscription.userId, error: error.message }
        }
      })
    )

    const successful = results.filter(result => 
      result.status === 'fulfilled' && result.value.success
    ).length

    const failed = results.length - successful

    // Log notification for analytics
    await prisma.notificationLog.create({
      data: {
        type: 'push_broadcast',
        title,
        body,
        recipientCount: subscriptions.length,
        successCount: successful,
        failureCount: failed,
        payload: JSON.stringify(payload),
        sentBy: session.user.id
      }
    })

    return NextResponse.json({
      success: true,
      sent: successful,
      failed: failed,
      total: results.length
    })
  } catch (error) {
    console.error('Broadcast notification error:', error)
    return NextResponse.json(
      { error: 'Failed to send broadcast notification' },
      { status: 500 }
    )
  }
}