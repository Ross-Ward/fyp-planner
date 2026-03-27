import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createProjectSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  lecturerId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get('studentId');
    const lecturerId = searchParams.get('lecturerId');

    let whereClause: any = {};

    if (session.user.role === 'STUDENT') {
      // Students can only see their own projects
      whereClause.studentId = session.user.student?.id;
    } else if (session.user.role === 'LECTURER') {
      // Lecturers can see projects they supervise
      whereClause.lecturerId = session.user.lecturer?.id;
    } else if (session.user.role === 'ADMIN') {
      // Admins can filter by student or lecturer
      if (studentId) whereClause.studentId = studentId;
      if (lecturerId) whereClause.lecturerId = lecturerId;
    }

    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        lecturer: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        tasks: {
          orderBy: {
            createdAt: 'desc',
          },
        },
        submissions: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 5, // Latest 5 submissions
        },
        _count: {
          select: {
            tasks: true,
            submissions: true,
            files: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    return NextResponse.json(projects);
  } catch (error) {
    console.error('Error fetching projects:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only students can create projects for themselves
    if (session.user.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Only students can create projects' }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = createProjectSchema.parse(body);

    const project = await prisma.project.create({
      data: {
        title: validatedData.title,
        description: validatedData.description,
        startDate: new Date(validatedData.startDate),
        endDate: new Date(validatedData.endDate),
        studentId: session.user.student!.id,
        lecturerId: validatedData.lecturerId || '', // Will be assigned later
        status: 'PLANNING',
        progressPercentage: 0,
      },
      include: {
        student: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        lecturer: {
          include: {
            user: {
              select: {
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
        },
        tasks: true,
        submissions: true,
        _count: {
          select: {
            tasks: true,
            submissions: true,
            files: true,
          },
        },
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error creating project:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}