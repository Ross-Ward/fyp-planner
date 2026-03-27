import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import logger from '@/lib/logger';

// GET /api/conversations - Get user's conversations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all conversations where user is sender or receiver
    const conversations = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: session.user.id },
          { receiverId: session.user.id }
        ]
      },
      select: {
        conversationId: true,
        senderId: true,
        receiverId: true,
        content: true,
        sentAt: true,
        readAt: true,
        type: true,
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
      }
    });

    // Group by conversation and get latest message for each
    const conversationMap = new Map();
    
    conversations.forEach(message => {
      const conversationId = message.conversationId;
      
      if (!conversationMap.has(conversationId)) {
        // Determine the other participant
        const otherParticipant = message.senderId === session.user.id 
          ? message.receiver 
          : message.sender;
        
        // Count unread messages
        const unreadCount = conversations.filter(m => 
          m.conversationId === conversationId &&
          m.receiverId === session.user.id &&
          !m.readAt
        ).length;

        conversationMap.set(conversationId, {
          conversationId,
          participant: otherParticipant,
          lastMessage: {
            content: message.content,
            sentAt: message.sentAt,
            senderId: message.senderId,
            type: message.type
          },
          unreadCount
        });
      }
    });

    const conversationList = Array.from(conversationMap.values())
      .sort((a, b) => new Date(b.lastMessage.sentAt).getTime() - new Date(a.lastMessage.sentAt).getTime());

    return NextResponse.json({ conversations: conversationList });

  } catch (error) {
    logger.error('Error fetching conversations:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/conversations - Create or get conversation
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { participantId } = body;

    if (!participantId) {
      return NextResponse.json({ error: 'Participant ID is required' }, { status: 400 });
    }

    // Verify participant exists
    const participant = await prisma.user.findUnique({
      where: { id: participantId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true
      }
    });

    if (!participant) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }

    // Generate conversation ID (consistent for both users)
    const conversationId = [session.user.id, participantId].sort().join('-');

    // Check if conversation already exists
    const existingMessage = await prisma.message.findFirst({
      where: {
        conversationId,
        OR: [
          { senderId: session.user.id, receiverId: participantId },
          { senderId: participantId, receiverId: session.user.id }
        ]
      }
    });

    return NextResponse.json({
      conversationId,
      participant,
      exists: !!existingMessage
    });

  } catch (error) {
    logger.error('Error creating/getting conversation:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}