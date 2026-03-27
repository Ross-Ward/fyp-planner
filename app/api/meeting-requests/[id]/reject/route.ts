import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const rejectMeetingRequestSchema = z.object({
  reason: z.string().min(1, 'Rejection reason is required'),
  responseMessage: z.string().optional()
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
    const { reason, responseMessage } = rejectMeetingRequestSchema.parse(body);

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
        { error: 'Meeting request not found or you do not have permission to reject it' },
        { status: 404 }
      );
    }

    // Update the meeting status to cancelled and store rejection details
    const rejectionData = {
      rejectedBy: session.user.id,
      rejectedAt: new Date().toISOString(),
      reason,
      responseMessage
    };

    await prisma.meeting.update({
      where: { id: params.id },
      data: {
        status: 'CANCELLED',
        notes: `REQUEST_REJECTED:${JSON.stringify(rejectionData)}`
      }
    });

    // Update participant status to declined for the rejector
    await prisma.meetingParticipant.updateMany({
      where: {
        meetingId: params.id,
        userId: session.user.id
      },
      data: {
        status: 'declined'
      }
    });

    // Create notification for the requester
    const reasonText = reason.replace('_', ' ').toLowerCase();
    const notificationContent = responseMessage 
      ? `${session.user.firstName} ${session.user.lastName} has declined your meeting request "${meetingRequest.title}". Reason: ${reasonText}. Message: ${responseMessage}`
      : `${session.user.firstName} ${session.user.lastName} has declined your meeting request "${meetingRequest.title}". Reason: ${reasonText}`;

    await prisma.notification.create({
      data: {
        userId: meetingRequest.organizerId,
        title: 'Meeting Request Declined',
        content: notificationContent,
        type: 'MEETING_SCHEDULED',
        data: {
          meetingRequestId: params.id,
          rejectorName: `${session.user.firstName} ${session.user.lastName}`,
          reason,
          responseMessage
        }
      }
    });

    return NextResponse.json({
      message: 'Meeting request rejected successfully',
      rejectionData: {
        reason,
        responseMessage,
        rejectedBy: `${session.user.firstName} ${session.user.lastName}`,
        rejectedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error rejecting meeting request:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to reject meeting request' },
      { status: 500 }
    );
  }
}