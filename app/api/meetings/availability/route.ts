import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const availabilitySchema = z.object({
  participants: z.array(z.string()),
  scheduledAt: z.string().datetime(),
  duration: z.number().min(15).max(480),
  excludeMeetingId: z.string().optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { participants, scheduledAt, duration, excludeMeetingId } = availabilitySchema.parse(body);

    const startTime = new Date(scheduledAt);
    const endTime = new Date(startTime.getTime() + duration * 60000);

    // Find conflicting meetings for each participant
    const conflicts = [];

    for (const participantId of participants) {
      const conflictingMeetings = await prisma.meeting.findMany({
        where: {
          AND: [
            {
              OR: [
                { organizerId: participantId },
                {
                  participants: {
                    some: {
                      userId: participantId,
                      status: { in: ['accepted', 'tentative'] }
                    }
                  }
                }
              ]
            },
            {
              status: { in: ['SCHEDULED', 'IN_PROGRESS'] }
            },
            {
              OR: [
                // Meeting starts during the proposed time
                {
                  scheduledAt: {
                    gte: startTime,
                    lt: endTime
                  }
                },
                // Meeting ends during the proposed time
                {
                  AND: [
                    { scheduledAt: { lt: startTime } },
                    {
                      scheduledAt: {
                        gte: new Date(startTime.getTime() - 24 * 60 * 60 * 1000) // Check within 24 hours
                      }
                    }
                  ]
                }
              ]
            },
            excludeMeetingId ? { id: { not: excludeMeetingId } } : {}
          ]
        },
        include: {
          organizer: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      });

      // Check if any meeting actually conflicts
      const actualConflicts = conflictingMeetings.filter(meeting => {
        const meetingStart = new Date(meeting.scheduledAt);
        const meetingEnd = new Date(meetingStart.getTime() + meeting.duration * 60000);
        
        // Check for overlap
        return (
          (startTime >= meetingStart && startTime < meetingEnd) ||
          (endTime > meetingStart && endTime <= meetingEnd) ||
          (startTime <= meetingStart && endTime >= meetingEnd)
        );
      });

      if (actualConflicts.length > 0) {
        const user = await prisma.user.findUnique({
          where: { id: participantId },
          select: { firstName: true, lastName: true }
        });

        const conflictDetails = actualConflicts.map(meeting => {
          const meetingStart = new Date(meeting.scheduledAt);
          const meetingEnd = new Date(meetingStart.getTime() + meeting.duration * 60000);
          
          return `${meeting.title} (${meetingStart.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit' 
          })} - ${meetingEnd.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit' 
          })})`;
        });

        conflicts.push(
          `${user?.firstName} ${user?.lastName}: ${conflictDetails.join(', ')}`
        );
      }
    }

    // Also check for suggested alternative times if there are conflicts
    const suggestions = [];
    if (conflicts.length > 0) {
      // Find next available slots
      const suggestedTimes = await findAvailableSlots(
        participants,
        startTime,
        duration,
        excludeMeetingId
      );
      suggestions.push(...suggestedTimes);
    }

    return NextResponse.json({
      conflicts,
      suggestions,
      isAvailable: conflicts.length === 0
    });
  } catch (error) {
    console.error('Error checking availability:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to check availability' },
      { status: 500 }
    );
  }
}

async function findAvailableSlots(
  participants: string[],
  preferredStart: Date,
  duration: number,
  excludeMeetingId?: string
): Promise<string[]> {
  const suggestions: string[] = [];
  const searchDate = new Date(preferredStart);
  searchDate.setHours(9, 0, 0, 0); // Start searching from 9 AM
  
  // Search for next 3 days
  for (let day = 0; day < 3; day++) {
    const currentDate = new Date(searchDate);
    currentDate.setDate(currentDate.getDate() + day);
    
    // Check hourly slots from 9 AM to 5 PM
    for (let hour = 9; hour <= 17; hour++) {
      const slotStart = new Date(currentDate);
      slotStart.setHours(hour, 0, 0, 0);
      
      // Skip if this is in the past
      if (slotStart <= new Date()) continue;
      
      const slotEnd = new Date(slotStart.getTime() + duration * 60000);
      
      // Check if this slot is available for all participants
      let isSlotAvailable = true;
      
      for (const participantId of participants) {
        const conflictingMeetings = await prisma.meeting.findMany({
          where: {
            AND: [
              {
                OR: [
                  { organizerId: participantId },
                  {
                    participants: {
                      some: {
                        userId: participantId,
                        status: { in: ['accepted', 'tentative'] }
                      }
                    }
                  }
                ]
              },
              {
                status: { in: ['SCHEDULED', 'IN_PROGRESS'] }
              },
              {
                OR: [
                  {
                    scheduledAt: {
                      gte: slotStart,
                      lt: slotEnd
                    }
                  },
                  {
                    AND: [
                      { scheduledAt: { lt: slotStart } },
                      {
                        scheduledAt: {
                          gte: new Date(slotStart.getTime() - 24 * 60 * 60 * 1000)
                        }
                      }
                    ]
                  }
                ]
              },
              excludeMeetingId ? { id: { not: excludeMeetingId } } : {}
            ]
          }
        });

        const hasConflict = conflictingMeetings.some(meeting => {
          const meetingStart = new Date(meeting.scheduledAt);
          const meetingEnd = new Date(meetingStart.getTime() + meeting.duration * 60000);
          
          return (
            (slotStart >= meetingStart && slotStart < meetingEnd) ||
            (slotEnd > meetingStart && slotEnd <= meetingEnd) ||
            (slotStart <= meetingStart && slotEnd >= meetingEnd)
          );
        });

        if (hasConflict) {
          isSlotAvailable = false;
          break;
        }
      }
      
      if (isSlotAvailable) {
        const dateStr = slotStart.toLocaleDateString('en-US', { 
          weekday: 'short', 
          month: 'short', 
          day: 'numeric' 
        });
        const timeStr = slotStart.toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit' 
        });
        
        suggestions.push(`${dateStr} at ${timeStr}`);
        
        // Limit to 5 suggestions
        if (suggestions.length >= 5) {
          return suggestions;
        }
      }
    }
  }
  
  return suggestions;
}