import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { UserRole } from '@/lib/generated/prisma';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== UserRole.LECTURER) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;
    const submissionId = formData.get('submissionId') as string;

    if (!audioFile || !submissionId) {
      return NextResponse.json({ error: 'Audio file and submission ID required' }, { status: 400 });
    }

    // Verify submission belongs to this lecturer
    const submission = await prisma.submission.findFirst({
      where: {
        id: submissionId,
        project: {
          lecturerId: lecturer.id
        }
      }
    });

    if (!submission) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    // Create audio directory if it doesn't exist
    const audioDir = join(process.cwd(), 'public', 'audio', 'feedback');
    try {
      await mkdir(audioDir, { recursive: true });
    } catch (error) {
      // Directory might already exist
    }

    // Save audio file
    const audioId = Date.now().toString();
    const fileName = `${audioId}.wav`;
    const filePath = join(audioDir, fileName);
    
    const bytes = await audioFile.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filePath, buffer);

    // Store audio feedback metadata in system settings
    const audioMetadata = {
      id: audioId,
      submissionId,
      lecturerId: lecturer.id,
      fileName,
      url: `/audio/feedback/${fileName}`,
      duration: 0, // Would be calculated from audio file in production
      createdAt: new Date().toISOString(),
      transcript: null // Would be generated using speech-to-text API
    };

    await prisma.systemSetting.create({
      data: {
        key: `audio_feedback_${audioId}`,
        value: audioMetadata
      }
    });

    // Create feedback record
    await prisma.feedback.create({
      data: {
        submissionId,
        lecturerId: lecturer.id,
        type: 'AUDIO',
        content: `Audio feedback recorded (${fileName})`,
        annotations: {
          audioId,
          url: audioMetadata.url,
          duration: audioMetadata.duration
        },
        isPublished: false
      }
    });

    return NextResponse.json({
      message: 'Audio feedback saved successfully',
      audioFeedback: audioMetadata
    });
  } catch (error) {
    console.error('Error saving audio feedback:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}