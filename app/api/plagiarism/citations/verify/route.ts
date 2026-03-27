import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { plagiarismManager } from '@/lib/plagiarism/plagiarism-manager';
import { PlagiarismService } from '@/lib/plagiarism/types';
import { z } from 'zod';

const verifyCitationSchema = z.object({
  citationId: z.string(),
  service: z.nativeEnum(PlagiarismService).default(PlagiarismService.LANGUAGETOOL),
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
    const validatedData = verifyCitationSchema.parse(body);

    const result = await plagiarismManager.verifyCitation(
      validatedData.citationId,
      session.user.id,
      validatedData.service
    );

    return NextResponse.json({
      success: true,
      data: result,
      message: 'Citation verification completed successfully',
    });
  } catch (error) {
    console.error('Citation verification error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to verify citation' },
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
    const citationId = searchParams.get('citationId');

    if (!citationId) {
      return NextResponse.json(
        { error: 'Citation ID is required' },
        { status: 400 }
      );
    }

    const { prisma } = await import('@/lib/prisma');
    
    const verifications = await prisma.citationVerification.findMany({
      where: { 
        citationId,
        userId: session.user.id,
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({
      success: true,
      data: verifications,
    });
  } catch (error) {
    console.error('Get citation verifications error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve citation verifications' },
      { status: 500 }
    );
  }
}