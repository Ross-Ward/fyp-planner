import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import logger from '@/lib/logger';

// GET /api/calls - Get call history
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = (page - 1) * limit;

    // Get call history where user was participant
    const calls = await prisma.meeting.findMany({
      where: {
        OR: [
          { organizerId: session.user.id },
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          }
        ],
        // Only get completed calls (meetings that actually happened)
        status: 'COMPLETED'
      },
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatar: true
          }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true
              }
            }
          }
        }
      },
      orderBy: {
        scheduledAt: 'desc'
      },
      skip: offset,
      take: limit
    });

    // Transform to call history format
    const callHistory = calls.map(call => {
      // Determine the other participant
      const isOrganizer = call.organizerId === session.user.id;
      const otherParticipant = isOrganizer 
        ? call.participants.find(p => p.userId !== session.user.id)?.user
        : call.organizer;

      if (!otherParticipant) return null;

      // Calculate duration (if available)
      const duration = call.scheduledAt && call.updatedAt 
        ? Math.floor((new Date(call.updatedAt).getTime() - new Date(call.scheduledAt).getTime()) / 1000)
        : 0;

      return {
        id: call.id,
        participantId: otherParticipant.id,
        participantName: `${otherParticipant.firstName} ${otherParticipant.lastName}`,
        participantAvatar: otherParticipant.avatar,
        type: isOrganizer ? 'outgoing' : 'incoming',
        duration,
        startedAt: call.scheduledAt,
        endedAt: call.updatedAt,
        hasVideo: call.meetingUrl ? true : false,
        hasRecording: call.recordings ? Object.keys(call.recordings as any).length > 0 : false,
        notes: call.notes
      };
    }).filter(Boolean);

    return NextResponse.json({
      calls: callHistory,
      hasMore: calls.length === limit
    });

  } catch (error) {
    logger.error('Error fetching call history:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/calls - Record a call
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      participantId, 
      duration, 
      hasVideo = false, 
      notes,
      recordingUrl 
    } = body;

    if (!participantId) {
      return NextResponse.json({ 
        error: 'Participant ID is required' 
      }, { status: 400 });
    }

    // Verify participant exists
    const participant = await prisma.user.findUnique({
      where: { id: participantId }
    });

    if (!participant) {
      return NextResponse.json({ error: 'Participant not found' }, { status: 404 });
    }

    // Create meeting record for call history
    const meeting = await prisma.meeting.create({
      data: {
        organizerId: session.user.id,
        title: `Call with ${participant.firstName} ${participant.lastName}`,
        description: 'Video call session',
        scheduledAt: new Date(),
        duration: duration || 0,
        status: 'COMPLETED',
        meetingUrl: hasVideo ? 'webrtc-call' : null,
        notes: notes || null,
        recordings: recordingUrl ? { url: recordingUrl } : null,
        participants: {
          create: {
            userId: participantId,
            status: 'accepted'
          }
        }
      },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatar: true
              }
            }
          }
        }
      }
    });

    logger.info(`Call recorded between ${session.user.id} and ${participantId}`);

    return NextResponse.json(meeting, { status: 201 });

  } catch (error) {
    logger.error('Error recording call:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}