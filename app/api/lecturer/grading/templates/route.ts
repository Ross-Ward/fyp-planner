import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { UserRole } from '@/lib/generated/prisma';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') || '';

    // Get feedback templates from system settings
    let whereClause = {
      key: {
        startsWith: `feedback_template_${lecturer.id}_`
      }
    };

    const templates = await prisma.systemSetting.findMany({
      where: whereClause
    });

    const formattedTemplates = templates
      .map(template => ({
        id: template.key.replace(`feedback_template_${lecturer.id}_`, ''),
        ...template.value as any,
        createdAt: template.createdAt,
        updatedAt: template.updatedAt
      }))
      .filter(template => !category || template.category === category);

    return NextResponse.json(formattedTemplates);
  } catch (error) {
    console.error('Error fetching feedback templates:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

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

    const body = await request.json();
    const { title, content, category, tags, isPublic } = body;

    if (!title || !content) {
      return NextResponse.json({ error: 'Title and content are required' }, { status: 400 });
    }

    const templateId = Date.now().toString();
    const templateData = {
      title,
      content,
      category: category || 'general',
      tags: tags || [],
      isPublic: isPublic || false,
      usageCount: 0,
      createdBy: lecturer.id
    };

    // Store template in system settings
    await prisma.systemSetting.create({
      data: {
        key: `feedback_template_${lecturer.id}_${templateId}`,
        value: templateData
      }
    });

    return NextResponse.json({ 
      id: templateId,
      ...templateData,
      message: 'Feedback template created successfully' 
    });
  } catch (error) {
    console.error('Error creating feedback template:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}