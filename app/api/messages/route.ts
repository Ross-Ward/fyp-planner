import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { socketHelpers } from '@/lib/socket';
import logger from '@/lib/logger';

// GET /api/messages - Get messages for a conversation
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const conversationId = searchParams.get('conversationId');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    if (!conversationId) {
      return NextResponse.json({ error: 'Conversation ID is required' }, { status: 400 });
    }

    // Verify user is part of the conversation
    const messages = await prisma.message.findMany({
      where: {
        conversationId,
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id }
        ]
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            role: true
          }
        },
        receiver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            role: true
          }
        }
      },
      orderBy: {
        sentAt: 'desc'
      },
      skip: offset,
      take: limit
    });

    // Mark messages as read
    await prisma.message.updateMany({
      where: {
        conversationId,
        receiverId: session.user.id,
        readAt: null
      },
      data: {
        readAt: new Date()
      }
    });

    return NextResponse.json({
      messages: messages.reverse(), // Reverse to show oldest first
      hasMore: messages.length === limit
    });

  } catch (error) {
    logger.error('Error fetching messages:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/messages - Send a new message
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { receiverId, content, conversationId, type = 'TEXT', attachments } = body;

    if (!receiverId || !content || !conversationId) {
      return NextResponse.json({ 
        error: 'Receiver ID, content, and conversation ID are required' 
      }, { status: 400 });
    }

    // Verify receiver exists
    const receiver = await prisma.user.findUnique({
      where: { id: receiverId },
      select: { id: true, firstName: true, lastName: true, role: true }
    });

    if (!receiver) {
      return NextResponse.json({ error: 'Receiver not found' }, { status: 404 });
    }

    // Create the message
    const message = await prisma.message.create({
      data: {
        senderId: session.user.id,
        receiverId,
        conversationId,
        content,
        type,
        attachments: attachments || null
      },
      include: {
        sender: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            role: true
          }
        },
        receiver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true,
            role: true
          }
        }
      }
    });

    // Send real-time notification to receiver
    await socketHelpers.sendMessage(receiverId, {
      id: message.id,
      senderId: message.senderId,
      receiverId: message.receiverId,
      conversationId: message.conversationId,
      content: message.content,
      type: message.type,
      attachments: message.attachments,
      sentAt: message.sentAt,
      sender: message.sender
    });

    // Create notification for receiver
    await prisma.notification.create({
      data: {
        userId: receiverId,
        title: 'New Message',
        content: `${session.user.firstName} ${session.user.lastName} sent you a message`,
        type: 'SYSTEM_ANNOUNCEMENT',
        data: {
          messageId: message.id,
          conversationId,
          senderId: session.user.id
        }
      }
    });

    logger.info(`Message sent from ${session.user.id} to ${receiverId}`);

    return NextResponse.json(message, { status: 201 });

  } catch (error) {
    logger.error('Error sending message:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}