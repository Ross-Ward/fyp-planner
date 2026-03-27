import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { plagiarismManager } from '@/lib/plagiarism/plagiarism-manager';
import { PlagiarismService, ServiceTier } from '@/lib/plagiarism/types';
import { z } from 'zod';

const checkPlagiarismSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  submissionId: z.string(),
  fileId: z.string().optional(),
  service: z.nativeEnum(PlagiarismService).default(PlagiarismService.DIFFCHECKER),
  serviceTier: z.nativeEnum(ServiceTier).default(ServiceTier.FREE),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = checkPlagiarismSchema.parse(body);

    const checkId = await plagiarismManager.checkPlagiarism({
      ...validatedData,
      userId: session.user.id,
    });

    return NextResponse.json({
      success: true,
      checkId,
      message: 'Plagiarism check initiated successfully',
    });
  } catch (error) {
    console.error('Plagiarism check error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to initiate plagiarism check' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const checkId = searchParams.get('checkId');

    if (!checkId) {
      return NextResponse.json(
        { error: 'Check ID is required' },
        { status: 400 }
      );
    }

    const { prisma } = await import('@/lib/prisma');
    
    const plagiarismCheck = await prisma.plagiarismCheck.findUnique({
      where: { id: checkId },
      include: {
        report: true,
        matches: true,
      },
    });

    if (!plagiarismCheck) {
      return NextResponse.json(
        { error: 'Plagiarism check not found' },
        { status: 404 }
      );
    }

    // Ensure user can only access their own checks
    if (plagiarismCheck.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: plagiarismCheck,
    });
  } catch (error) {
    console.error('Get plagiarism check error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve plagiarism check' },
      { status: 500 }
    );
  }
}