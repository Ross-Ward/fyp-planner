import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WritingAssistant } from '@/lib/ai/writing-assistant';
import { z } from 'zod';

const writingAssistant = new WritingAssistant();

const analyzeRequestSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  submissionId: z.string().optional(),
  options: z.object({
    useGrammarService: z.enum(['free', 'paid', 'auto']).optional(),
    includeStyleAnalysis: z.boolean().optional(),
    includeCitationSuggestions: z.boolean().optional(),
    academicLevel: z.enum(['undergraduate', 'graduate', 'phd']).optional()
  }).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { content, submissionId, options } = analyzeRequestSchema.parse(body);

    const analysis = await writingAssistant.analyzeWriting(
      content,
      session.user.id,
      submissionId,
      options
    );

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Error analyzing writing:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to analyze writing' },
      { status: 500 }
    );
  }
}