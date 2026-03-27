import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { UserRole } from '@/lib/generated/prisma';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const submissionId = params.id;

    // Get audio feedbacks
    const audioFeedbacks = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'audio_feedback_'
        }
      }
    });

    const filteredAudioFeedbacks = audioFeedbacks
      .map(setting => setting.value as any)
      .filter(audio => audio.submissionId === submissionId && audio.lecturerId === lecturer.id);

    // Get feedback versions (from feedback table)
    const feedbackVersions = await prisma.feedback.findMany({
      where: {
        submissionId,
        lecturerId: lecturer.id
      },
      include: {
        lecturer: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true
              }
            }
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    const formattedVersions = feedbackVersions.map((feedback, index) => ({
      id: feedback.id,
      content: feedback.content,
      createdAt: feedback.createdAt.toISOString(),
      createdBy: `${feedback.lecturer.user.firstName} ${feedback.lecturer.user.lastName}`,
      changes: [] // Would calculate diff in production
    }));

    return NextResponse.json({
      audioFeedbacks: filteredAudioFeedbacks,
      versions: formattedVersions
    });
  } catch (error) {
    console.error('Error fetching advanced feedback data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}