import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { plagiarismManager } from '@/lib/plagiarism/plagiarism-manager';
import { PlagiarismService, ServiceTier } from '@/lib/plagiarism/types';
import { z } from 'zod';

const checkGrammarSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  submissionId: z.string().optional(),
  service: z.nativeEnum(PlagiarismService).default(PlagiarismService.LANGUAGETOOL),
  serviceTier: z.nativeEnum(ServiceTier).default(ServiceTier.FREE),
  language: z.string().default('en-US'),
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
    const validatedData = checkGrammarSchema.parse(body);

    const assistanceId = await plagiarismManager.checkGrammar(
      validatedData.content,
      session.user.id,
      validatedData.submissionId,
      validatedData.service,
      validatedData.serviceTier
    );

    return NextResponse.json({
      success: true,
      assistanceId,
      message: 'Grammar check completed successfully',
    });
  } catch (error) {
    console.error('Grammar check error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to perform grammar check' },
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
    const assistanceId = searchParams.get('assistanceId');

    if (!assistanceId) {
      return NextResponse.json(
        { error: 'Assistance ID is required' },
        { status: 400 }
      );
    }

    const { prisma } = await import('@/lib/prisma');
    
    const writingAssistance = await prisma.writingAssistance.findUnique({
      where: { id: assistanceId },
    });

    if (!writingAssistance) {
      return NextResponse.json(
        { error: 'Writing assistance record not found' },
        { status: 404 }
      );
    }

    // Ensure user can only access their own records
    if (writingAssistance.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Forbidden' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: writingAssistance,
    });
  } catch (error) {
    console.error('Get writing assistance error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve writing assistance' },
      { status: 500 }
    );
  }
}