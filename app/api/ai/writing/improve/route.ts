import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { WritingAssistant } from '@/lib/ai/writing-assistant';
import { z } from 'zod';

const writingAssistant = new WritingAssistant();

const improveRequestSchema = z.object({
  content: z.string().min(1, 'Content is required'),
  improvementType: z.enum(['grammar', 'style', 'clarity', 'academic_tone', 'conciseness'])
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { content, improvementType } = improveRequestSchema.parse(body);

    const improvedText = await writingAssistant.improveText(
      content,
      improvementType,
      session.user.id
    );

    return NextResponse.json({ 
      originalText: content,
      improvedText,
      improvementType 
    });
  } catch (error) {
    console.error('Error improving text:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid request data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to improve text' },
      { status: 500 }
    );
  }
}