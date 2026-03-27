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

    // Get rubrics from system settings (stored as JSON)
    const rubrics = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: `rubric_${lecturer.id}_`
        }
      }
    });

    const formattedRubrics = rubrics.map(rubric => ({
      id: rubric.key.replace(`rubric_${lecturer.id}_`, ''),
      ...rubric.value as any,
      createdAt: rubric.createdAt,
      updatedAt: rubric.updatedAt
    }));

    return NextResponse.json(formattedRubrics);
  } catch (error) {
    console.error('Error fetching rubrics:', error);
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
    const { name, description, criteria, totalPoints, isDefault } = body;

    // Validate rubric data
    if (!name || !criteria || !Array.isArray(criteria) || criteria.length === 0) {
      return NextResponse.json({ error: 'Invalid rubric data' }, { status: 400 });
    }

    // Calculate total points if not provided
    const calculatedTotalPoints = totalPoints || criteria.reduce((sum: number, criterion: any) => 
      sum + (criterion.maxPoints || 0), 0
    );

    const rubricId = Date.now().toString();
    const rubricData = {
      name,
      description,
      criteria: criteria.map((criterion: any, index: number) => ({
        id: `criterion_${index}`,
        name: criterion.name,
        description: criterion.description,
        maxPoints: criterion.maxPoints,
        weight: criterion.weight || 1,
        levels: criterion.levels || [
          { name: 'Excellent', points: criterion.maxPoints, description: 'Exceeds expectations' },
          { name: 'Good', points: Math.round(criterion.maxPoints * 0.8), description: 'Meets expectations' },
          { name: 'Satisfactory', points: Math.round(criterion.maxPoints * 0.6), description: 'Partially meets expectations' },
          { name: 'Needs Improvement', points: Math.round(criterion.maxPoints * 0.4), description: 'Below expectations' }
        ]
      })),
      totalPoints: calculatedTotalPoints,
      isDefault: isDefault || false,
      createdBy: lecturer.id
    };

    // Store rubric in system settings
    await prisma.systemSetting.create({
      data: {
        key: `rubric_${lecturer.id}_${rubricId}`,
        value: rubricData
      }
    });

    return NextResponse.json({ 
      id: rubricId,
      ...rubricData,
      message: 'Rubric created successfully' 
    });
  } catch (error) {
    console.error('Error creating rubric:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}