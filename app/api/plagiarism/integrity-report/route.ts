import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { plagiarismManager } from '@/lib/plagiarism/plagiarism-manager';
import { z } from 'zod';

const generateReportSchema = z.object({
  projectId: z.string().optional(),
  submissionId: z.string().optional(),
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
    const validatedData = generateReportSchema.parse(body);

    const report = await plagiarismManager.generateIntegrityReport(
      session.user.id,
      validatedData.projectId,
      validatedData.submissionId
    );

    return NextResponse.json({
      success: true,
      data: report,
      message: 'Academic integrity report generated successfully',
    });
  } catch (error) {
    console.error('Generate integrity report error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate integrity report' },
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
    const projectId = searchParams.get('projectId');
    const submissionId = searchParams.get('submissionId');

    const { prisma } = await import('@/lib/prisma');
    
    const reports = await prisma.academicIntegrityReport.findMany({
      where: {
        userId: session.user.id,
        ...(projectId && { projectId }),
        ...(submissionId && { submissionId }),
      },
      orderBy: { generatedAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      data: reports,
    });
  } catch (error) {
    console.error('Get integrity reports error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve integrity reports' },
      { status: 500 }
    );
  }
}