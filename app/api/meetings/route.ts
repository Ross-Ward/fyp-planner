import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createMeetingSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  scheduledAt: z.string().datetime(),
  duration: z.number().min(15).max(480), // 15 minutes to 8 hours
  projectId: z.string().optional(),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional().or(z.literal('')),
  agenda: z.array(z.string()).optional(),
  participants: z.array(z.string()),
  isRecurring: z.boolean().optional(),
  recurrence: z.object({
    frequency: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']),
    interval: z.number().min(1),
    endDate: z.string().datetime().optional(),
    count: z.number().optional()
  }).optional(),
  reminders: z.array(z.number()).optional()
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const projectId = searchParams.get('projectId');

    const whereClause: any = {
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
    };

    if (startDate && endDate) {
      whereClause.scheduledAt = {
        gte: new Date(startDate),
        lte: new Date(endDate)
      };
    }

    if (projectId) {
      whereClause.projectId = projectId;
    }

    const meetings = await prisma.meeting.findMany({
      where: whereClause,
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
      },
      orderBy: {
        scheduledAt: 'asc'
      }
    });

    return NextResponse.json(meetings);
  } catch (error) {
    console.error('Error fetching meetings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meetings' },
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
    const validatedData = createMeetingSchema.parse(body);

    // Check if user has permission to schedule meeting for the project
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
          { error: 'You do not have permission to schedule meetings for this project' },
          { status: 403 }
        );
      }
    }

    // Create the meeting
    const meeting = await prisma.meeting.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        scheduledAt: new Date(validatedData.scheduledAt),
        duration: validatedData.duration,
        organizerId: session.user.id,
        projectId: validatedData.projectId,
        location: validatedData.location,
        meetingUrl: validatedData.meetingUrl || undefined,
        agenda: validatedData.agenda,
        participants: {
          create: validatedData.participants.map(userId => ({
            userId,
            status: userId === session.user.id ? 'accepted' : 'invited'
          }))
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

    // Create notifications for participants
    const notifications = validatedData.participants
      .filter(userId => userId !== session.user.id)
      .map(userId => ({
        userId,
        title: 'New Meeting Invitation',
        content: `You have been invited to "${validatedData.title}" scheduled for ${new Date(validatedData.scheduledAt).toLocaleString()}`,
        type: 'MEETING_SCHEDULED' as const,
        data: {
          meetingId: meeting.id,
          organizerName: `${session.user.firstName} ${session.user.lastName}`
        }
      }));

    if (notifications.length > 0) {
      await prisma.notification.createMany({
        data: notifications
      });
    }

    // Handle recurring meetings
    if (validatedData.isRecurring && validatedData.recurrence) {
      const recurringMeetings = [];
      const baseDate = new Date(validatedData.scheduledAt);
      let currentDate = new Date(baseDate);
      
      const maxOccurrences = validatedData.recurrence.count || 52; // Default to 1 year for weekly
      
      for (let i = 1; i < maxOccurrences; i++) {
        switch (validatedData.recurrence.frequency) {
          case 'DAILY':
            currentDate.setDate(currentDate.getDate() + validatedData.recurrence.interval);
            break;
          case 'WEEKLY':
            currentDate.setDate(currentDate.getDate() + (7 * validatedData.recurrence.interval));
            break;
          case 'MONTHLY':
            currentDate.setMonth(currentDate.getMonth() + validatedData.recurrence.interval);
            break;
        }

        if (validatedData.recurrence.endDate && currentDate > new Date(validatedData.recurrence.endDate)) {
          break;
        }

        recurringMeetings.push({
          title: validatedData.title,
          description: validatedData.description,
          scheduledAt: new Date(currentDate),
          duration: validatedData.duration,
          organizerId: session.user.id,
          projectId: validatedData.projectId,
          location: validatedData.location,
          meetingUrl: validatedData.meetingUrl,
          agenda: validatedData.agenda
        });
      }

      if (recurringMeetings.length > 0) {
        const createdRecurringMeetings = await prisma.meeting.createMany({
          data: recurringMeetings
        });

        // Add participants to recurring meetings
        const recurringMeetingIds = await prisma.meeting.findMany({
          where: {
            organizerId: session.user.id,
            title: validatedData.title,
            scheduledAt: {
              gt: new Date(validatedData.scheduledAt)
            }
          },
          select: { id: true }
        });

        const participantData = recurringMeetingIds.flatMap(meeting =>
          validatedData.participants.map(userId => ({
            meetingId: meeting.id,
            userId,
            status: userId === session.user.id ? 'accepted' : 'invited'
          }))
        );

        await prisma.meetingParticipant.createMany({
          data: participantData
        });
      }
    }

    return NextResponse.json(meeting, { status: 201 });
  } catch (error) {
    console.error('Error creating meeting:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create meeting' },
      { status: 500 }
    );
  }
}