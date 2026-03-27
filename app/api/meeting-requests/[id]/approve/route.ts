import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const approveMeetingRequestSchema = z.object({
  scheduledAt: z.string().datetime(),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional().or(z.literal('')),
  responseMessage: z.string().optional(),
  duration: z.number().min(15).max(480),
  title: z.string(),
  description: z.string().optional(),
  agenda: z.array(z.string()).optional(),
  projectId: z.string().optional()
});

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = approveMeetingRequestSchema.parse(body);

    // Find the meeting request
    const meetingRequest = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        notes: {
          contains: 'REQUEST_PENDING'
        },
        participants: {
          some: {
            userId: session.user.id,
            status: 'invited'
          }
        }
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
        }
      }
    });

    if (!meetingRequest) {
      return NextResponse.json(
        { error: 'Meeting request not found or you do not have permission to approve it' },
        { status: 404 }
      );
    }

    // Update the meeting request to become a confirmed meeting
    const approvedMeeting = await prisma.meeting.update({
      where: { id: params.id },
      data: {
        title: validatedData.title,
        description: validatedData.description,
        scheduledAt: new Date(validatedData.scheduledAt),
        duration: validatedData.duration,
        location: validatedData.location,
        meetingUrl: validatedData.meetingUrl || undefined,
        agenda: validatedData.agenda,
        notes: validatedData.responseMessage || null, // Clear the REQUEST_PENDING status
        status: 'SCHEDULED'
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

    // Update participant status to accepted for the approver
    await prisma.meetingParticipant.updateMany({
      where: {
        meetingId: params.id,
        userId: session.user.id
      },
      data: {
        status: 'accepted'
      }
    });

    // Create notification for the requester
    await prisma.notification.create({
      data: {
        userId: meetingRequest.organizerId,
        title: 'Meeting Request Approved',
        content: `${session.user.firstName} ${session.user.lastName} has approved your meeting request "${validatedData.title}" for ${new Date(validatedData.scheduledAt).toLocaleString()}`,
        type: 'MEETING_SCHEDULED',
        data: {
          meetingId: approvedMeeting.id,
          approverName: `${session.user.firstName} ${session.user.lastName}`,
          scheduledAt: validatedData.scheduledAt,
          responseMessage: validatedData.responseMessage
        }
      }
    });

    // Create calendar reminders for both participants
    const reminderTime = new Date(new Date(validatedData.scheduledAt).getTime() - 15 * 60000); // 15 minutes before
    
    const participants = meetingRequest.participants.map(p => p.userId);
    const reminderNotifications = participants.map(userId => ({
      userId,
      title: 'Meeting Reminder',
      content: `Meeting "${validatedData.title}" starts in 15 minutes`,
      type: 'MEETING_REMINDER' as const,
      data: {
        meetingId: approvedMeeting.id,
        meetingTitle: validatedData.title,
        scheduledAt: validatedData.scheduledAt
      },
      // Schedule for 15 minutes before meeting
      createdAt: reminderTime
    }));

    // Note: In a real implementation, you'd want to use a job queue for scheduled notifications
    // For now, we'll create them but they won't be automatically sent at the right time

    return NextResponse.json({
      message: 'Meeting request approved successfully',
      meeting: approvedMeeting
    });
  } catch (error) {
    console.error('Error approving meeting request:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to approve meeting request' },
      { status: 500 }
    );
  }
}