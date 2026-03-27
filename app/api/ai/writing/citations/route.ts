import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WritingAssistant } from '@/lib/ai/writing-assistant';
import { z } from 'zod';

const writingAssistant = new WritingAssistant();

const citationRequestSchema = z.object({
  text: z.string().min(1, 'Text is required'),
  context: z.object({
    subject: z.string().optional(),
    academicLevel: z.string().optional(),
    existingCitations: z.array(z.any()).optional()
  }).optional()
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { text, context } = citationRequestSchema.parse(body);

    const suggestions = await writingAssistant.suggestCitations(
      text,
      context || {},
      session.user.id
    );

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error('Error generating citation suggestions:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate citation suggestions' },
      { status: 500 }
    );
  }
}