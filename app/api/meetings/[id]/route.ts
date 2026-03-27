import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateMeetingSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
  duration: z.number().min(15).max(480).optional(),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional().or(z.literal('')),
  agenda: z.array(z.string()).optional(),
  status: z.enum(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']).optional(),
  notes: z.string().optional(),
  participants: z.array(z.string()).optional()
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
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
      },
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        project: {
          select: {
            id: true,
            title: true,
            student: {
              select: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            },
            lecturer: {
              select: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true
                  }
                }
              }
            }
          }
        },
        participants: {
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
          }
        }
      }
    });

    if (!meeting) {
      return NextResponse.json({ error: 'Meeting not found' }, { status: 404 });
    }

    return NextResponse.json(meeting);
  } catch (error) {
    console.error('Error fetching meeting:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meeting' },
      { status: 500 }
    );
  }
}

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
    const validatedData = updateMeetingSchema.parse(body);

    // Check if user has permission to update the meeting
    const existingMeeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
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
      },
      include: {
        participants: true
      }
    });

    if (!existingMeeting) {
      return NextResponse.json(
        { error: 'Meeting not found or you do not have permission to update it' },
        { status: 404 }
      );
    }

    // Only organizer can update most fields, participants can only update their status
    const isOrganizer = existingMeeting.organizerId === session.user.id;
    
    if (!isOrganizer && Object.keys(validatedData).some(key => key !== 'status')) {
      return NextResponse.json(
        { error: 'Only the meeting organizer can update meeting details' },
        { status: 403 }
      );
    }

    const updateData: any = {};
    
    if (isOrganizer) {
      if (validatedData.title) updateData.title = validatedData.title;
      if (validatedData.description !== undefined) updateData.description = validatedData.description;
      if (validatedData.scheduledAt) updateData.scheduledAt = new Date(validatedData.scheduledAt);
      if (validatedData.duration) updateData.duration = validatedData.duration;
      if (validatedData.location !== undefined) updateData.location = validatedData.location;
      if (validatedData.meetingUrl !== undefined) updateData.meetingUrl = validatedData.meetingUrl || null;
      if (validatedData.agenda) updateData.agenda = validatedData.agenda;
      if (validatedData.notes !== undefined) updateData.notes = validatedData.notes;
    }
    
    if (validatedData.status) updateData.status = validatedData.status;

    const updatedMeeting = await prisma.meeting.update({
      where: { id: params.id },
      data: updateData,
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        },
        participants: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true
              }
            }
          }
        },
        project: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    // Handle participant updates if provided
    if (isOrganizer && validatedData.participants) {
      // Remove existing participants
      await prisma.meetingParticipant.deleteMany({
        where: { meetingId: params.id }
      });

      // Add new participants
      await prisma.meetingParticipant.createMany({
        data: validatedData.participants.map(userId => ({
          meetingId: params.id,
          userId,
          status: userId === session.user.id ? 'accepted' : 'invited'
        }))
      });

      // Create notifications for new participants
      const newParticipants = validatedData.participants.filter(
        userId => !existingMeeting.participants.some(p => p.userId === userId)
      );

      if (newParticipants.length > 0) {
        const notifications = newParticipants
          .filter(userId => userId !== session.user.id)
          .map(userId => ({
            userId,
            title: 'Meeting Updated',
            content: `The meeting "${updatedMeeting.title}" has been updated`,
            type: 'MEETING_SCHEDULED' as const,
            data: {
              meetingId: updatedMeeting.id,
              organizerName: `${session.user.firstName} ${session.user.lastName}`
            }
          }));

        if (notifications.length > 0) {
          await prisma.notification.createMany({
            data: notifications
          });
        }
      }
    }

    // Send notifications for significant changes
    if (isOrganizer && (validatedData.scheduledAt || validatedData.status === 'CANCELLED')) {
      const notificationTitle = validatedData.status === 'CANCELLED' 
        ? 'Meeting Cancelled' 
        : 'Meeting Rescheduled';
      
      const notificationContent = validatedData.status === 'CANCELLED'
        ? `The meeting "${updatedMeeting.title}" has been cancelled`
        : `The meeting "${updatedMeeting.title}" has been rescheduled to ${new Date(updatedMeeting.scheduledAt).toLocaleString()}`;

      const participantIds = existingMeeting.participants
        .map(p => p.userId)
        .filter(id => id !== session.user.id);

      if (participantIds.length > 0) {
        const notifications = participantIds.map(userId => ({
          userId,
          title: notificationTitle,
          content: notificationContent,
          type: 'MEETING_SCHEDULED' as const,
          data: {
            meetingId: updatedMeeting.id,
            organizerName: `${session.user.firstName} ${session.user.lastName}`
          }
        }));

        await prisma.notification.createMany({
          data: notifications
        });
      }
    }

    return NextResponse.json(updatedMeeting);
  } catch (error) {
    console.error('Error updating meeting:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update meeting' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user is the organizer
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        organizerId: session.user.id
      },
      include: {
        participants: true
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or you do not have permission to delete it' },
        { status: 404 }
      );
    }

    // Delete the meeting and its participants (cascade)
    await prisma.meeting.delete({
      where: { id: params.id }
    });

    // Send cancellation notifications
    const participantIds = meeting.participants
      .map(p => p.userId)
      .filter(id => id !== session.user.id);

    if (participantIds.length > 0) {
      const notifications = participantIds.map(userId => ({
        userId,
        title: 'Meeting Cancelled',
        content: `The meeting "${meeting.title}" scheduled for ${new Date(meeting.scheduledAt).toLocaleString()} has been cancelled`,
        type: 'MEETING_SCHEDULED' as const,
        data: {
          meetingId: meeting.id,
          organizerName: `${session.user.firstName} ${session.user.lastName}`
        }
      }));

      await prisma.notification.createMany({
        data: notifications
      });
    }

    return NextResponse.json({ message: 'Meeting deleted successfully' });
  } catch (error) {
    console.error('Error deleting meeting:', error);
    return NextResponse.json(
      { error: 'Failed to delete meeting' },
      { status: 500 }
    );
  }
}