import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createMeetingRequestSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  recipientId: z.string().min(1, 'Recipient is required'),
  projectId: z.string().optional(),
  preferredDates: z.array(z.string().datetime()).min(1, 'At least one preferred date is required'),
  duration: z.number().min(15).max(480),
  location: z.string().optional(),
  meetingType: z.enum(['in-person', 'online', 'hybrid']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  agenda: z.array(z.string()).optional(),
  additionalNotes: z.string().optional()
});

// We'll store meeting requests in a separate table
// For now, let's extend the existing schema by adding a MeetingRequest model
// This would need to be added to the Prisma schema, but for this implementation
// we'll use a simplified approach with the existing Meeting model and add metadata

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'sent' or 'received'

    let whereClause: any = {};

    if (type === 'sent') {
      // Requests sent by current user
      whereClause = {
        organizerId: session.user.id,
        status: 'SCHEDULED', // We'll use this to indicate pending requests
        // We'll add a metadata field to distinguish requests from confirmed meetings
        notes: {
          contains: 'REQUEST_PENDING'
        }
      };
    } else if (type === 'received') {
      // Requests received by current user
      whereClause = {
        participants: {
          some: {
            userId: session.user.id,
            status: 'invited'
          }
        },
        status: 'SCHEDULED',
        notes: {
          contains: 'REQUEST_PENDING'
        }
      };
    } else {
      // All requests involving current user
      whereClause = {
        OR: [
          {
            organizerId: session.user.id,
            notes: { contains: 'REQUEST_PENDING' }
          },
          {
            participants: {
              some: {
                userId: session.user.id,
                status: 'invited'
              }
            },
            notes: { contains: 'REQUEST_PENDING' }
          }
        ]
      };
    }

    const requests = await prisma.meeting.findMany({
      where: whereClause,
      include: {
        organizer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            role: true
          }
        },
        project: {
          select: {
            id: true,
            title: true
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
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform the data to match the expected format
    const transformedRequests = requests.map(meeting => {
      // Parse metadata from notes field (in a real implementation, this would be a proper JSON field)
      let metadata = {};
      try {
        const notesData = meeting.notes?.split('REQUEST_PENDING:')[1];
        if (notesData) {
          metadata = JSON.parse(notesData);
        }
      } catch (e) {
        // Ignore parsing errors
      }

      return {
        id: meeting.id,
        title: meeting.title,
        description: meeting.description,
        requester: meeting.organizer,
        project: meeting.project,
        preferredDates: (metadata as any).preferredDates || [meeting.scheduledAt.toISOString()],
        duration: meeting.duration,
        location: meeting.location,
        meetingType: (metadata as any).meetingType || 'in-person',
        priority: (metadata as any).priority || 'medium',
        agenda: meeting.agenda || [],
        additionalNotes: (metadata as any).additionalNotes,
        status: 'pending',
        createdAt: meeting.createdAt.toISOString(),
        participants: meeting.participants
      };
    });

    return NextResponse.json(transformedRequests);
  } catch (error) {
    console.error('Error fetching meeting requests:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meeting requests' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createMeetingRequestSchema.parse(body);

    // Check if user has permission to request meeting with recipient
    if (validatedData.projectId) {
      const project = await prisma.project.findFirst({
        where: {
          id: validatedData.projectId,
          OR: [
            { studentId: session.user.id },
            { lecturerId: session.user.id }
          ]
        }
      });

      if (!project) {
        return NextResponse.json(
          { error: 'You do not have permission to request meetings for this project' },
          { status: 403 }
        );
      }
    }

    // Create the meeting request as a meeting with special status
    const metadata = {
      preferredDates: validatedData.preferredDates,
      meetingType: validatedData.meetingType,
      priority: validatedData.priority,
      additionalNotes: validatedData.additionalNotes,
      isRequest: true
    };

    const meetingRequest = await prisma.meeting.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        scheduledAt: new Date(validatedData.preferredDates[0]), // Use first preferred date as placeholder
        duration: validatedData.duration,
        organizerId: session.user.id,
        projectId: validatedData.projectId,
        location: validatedData.location,
        agenda: validatedData.agenda,
        status: 'SCHEDULED',
        notes: `REQUEST_PENDING:${JSON.stringify(metadata)}`, // Store metadata in notes field
        participants: {
          create: [
            {
              userId: session.user.id,
              status: 'accepted'
            },
            {
              userId: validatedData.recipientId,
              status: 'invited'
            }
          ]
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
        },
        project: {
          select: {
            id: true,
            title: true
          }
        }
      }
    });

    // Create notification for recipient
    await prisma.notification.create({
      data: {
        userId: validatedData.recipientId,
        title: 'New Meeting Request',
        content: `${session.user.firstName} ${session.user.lastName} has requested a meeting: "${validatedData.title}"`,
        type: 'MEETING_SCHEDULED',
        data: {
          meetingRequestId: meetingRequest.id,
          requesterName: `${session.user.firstName} ${session.user.lastName}`,
          priority: validatedData.priority
        }
      }
    });

    return NextResponse.json(meetingRequest, { status: 201 });
  } catch (error) {
    console.error('Error creating meeting request:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create meeting request' },
      { status: 500 }
    );
  }
}