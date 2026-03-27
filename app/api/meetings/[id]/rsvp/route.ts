import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const rsvpSchema = z.object({
  status: z.enum(['accepted', 'declined', 'tentative'])
});

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { status } = rsvpSchema.parse(body);

    // Check if user is a participant in this meeting
    const participant = await prisma.meetingParticipant.findFirst({
      where: {
        meetingId: params.id,
        userId: session.user.id
      },
      include: {
        meeting: {
          include: {
            organizer: {
              select: {
                id: true,
                firstName: true,
                lastName: true
              }
            }
          }
        }
      }
    });

    if (!participant) {
      return NextResponse.json(
        { error: 'You are not a participant in this meeting' },
        { status: 404 }
      );
    }

    // Update participant status
    const updatedParticipant = await prisma.meetingParticipant.update({
      where: {
        id: participant.id
      },
      data: {
        status
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        meeting: {
          select: {
            id: true,
            title: true,
            scheduledAt: true,
            organizerId: true
          }
        }
      }
    });

    // Notify the organizer about the RSVP response
    if (participant.meeting.organizerId !== session.user.id) {
      const statusText = status === 'accepted' ? 'accepted' : 
                        status === 'declined' ? 'declined' : 'tentatively accepted';
      
      await prisma.notification.create({
        data: {
          userId: participant.meeting.organizerId,
          title: 'Meeting RSVP Response',
          content: `${session.user.firstName} ${session.user.lastName} has ${statusText} the meeting "${participant.meeting.title}"`,
          type: 'MEETING_SCHEDULED',
          data: {
            meetingId: params.id,
            participantName: `${session.user.firstName} ${session.user.lastName}`,
            rsvpStatus: status
          }
        }
      });
    }

    return NextResponse.json({
      message: 'RSVP updated successfully',
      participant: updatedParticipant
    });
  } catch (error) {
    console.error('Error updating RSVP:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update RSVP' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all participants and their RSVP status for this meeting
    const participants = await prisma.meetingParticipant.findMany({
      where: {
        meetingId: params.id,
        meeting: {
          OR: [
            { organizerId: session.user.id },
            {
              participants: {
                some: {
                  userId: session.user.id
                }
              }
            }
          ]
        }
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        }
      },
      orderBy: {
        user: {
          firstName: 'asc'
        }
      }
    });

    if (participants.length === 0) {
      return NextResponse.json(
        { error: 'Meeting not found or you do not have access' },
        { status: 404 }
      );
    }

    // Group participants by status
    const rsvpSummary = {
      accepted: participants.filter(p => p.status === 'accepted'),
      declined: participants.filter(p => p.status === 'declined'),
      tentative: participants.filter(p => p.status === 'tentative'),
      invited: participants.filter(p => p.status === 'invited'),
      total: participants.length
    };

    return NextResponse.json({
      participants,
      summary: rsvpSummary
    });
  } catch (error) {
    console.error('Error fetching RSVP status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch RSVP status' },
      { status: 500 }
    );
  }
}