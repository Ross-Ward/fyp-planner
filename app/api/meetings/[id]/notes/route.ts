import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const saveNotesSchema = z.object({
  notes: z.array(z.object({
    id: z.string(),
    content: z.string(),
    author: z.object({
      id: z.string(),
      firstName: z.string(),
      lastName: z.string()
    }),
    timestamp: z.string()
  })).optional(),
  summary: z.string().optional(),
  currentNote: z.object({
    content: z.string(),
    author: z.object({
      id: z.string(),
      firstName: z.string(),
      lastName: z.string()
    }),
    timestamp: z.string()
  }).optional()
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

    // Check if user has access to this meeting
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
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    // For now, we'll store notes in the meeting's notes field as JSON
    // In a production app, you'd want a separate MeetingNotes table
    let notesData = { notes: [], summary: '' };
    
    if (meeting.notes && !meeting.notes.includes('REQUEST_PENDING')) {
      try {
        notesData = JSON.parse(meeting.notes);
      } catch (e) {
        // If notes is not JSON, treat as plain text summary
        notesData = { notes: [], summary: meeting.notes };
      }
    }

    return NextResponse.json(notesData);
  } catch (error) {
    console.error('Error fetching meeting notes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meeting notes' },
      { status: 500 }
    );
  }
}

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
    const { notes, summary, currentNote } = saveNotesSchema.parse(body);

    // Check if user has access to this meeting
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
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    // Get existing notes
    let existingNotes = [];
    let existingSummary = '';
    
    if (meeting.notes && !meeting.notes.includes('REQUEST_PENDING')) {
      try {
        const existing = JSON.parse(meeting.notes);
        existingNotes = existing.notes || [];
        existingSummary = existing.summary || '';
      } catch (e) {
        existingSummary = meeting.notes;
      }
    }

    // Add current note if provided
    if (currentNote) {
      existingNotes.push({
        id: Date.now().toString(),
        ...currentNote
      });
    }

    // Update with provided notes and summary
    const updatedNotes = notes || existingNotes;
    const updatedSummary = summary !== undefined ? summary : existingSummary;

    const notesData = {
      notes: updatedNotes,
      summary: updatedSummary,
      lastUpdated: new Date().toISOString(),
      lastUpdatedBy: session.user.id
    };

    // Save to database
    await prisma.meeting.update({
      where: { id: params.id },
      data: {
        notes: JSON.stringify(notesData)
      }
    });

    return NextResponse.json({ 
      message: 'Notes saved successfully',
      data: notesData
    });
  } catch (error) {
    console.error('Error saving meeting notes:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to save meeting notes' },
      { status: 500 }
    );
  }
}