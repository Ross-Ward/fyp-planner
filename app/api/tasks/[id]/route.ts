import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const updateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'COMPLETED', 'CANCELLED']).optional(),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  dueDate: z.string().datetime().optional(),
  estimatedHours: z.number().positive().optional(),
  actualHours: z.number().positive().optional(),
  dependencies: z.array(z.string()).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const task = await prisma.task.findUnique({
      where: { id: params.id },
      include: {
        project: {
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
          },
        },
      },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    // Check permissions
    const canAccess = 
      session.user.role === 'ADMIN' ||
      (session.user.role === 'STUDENT' && task.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && task.project.lecturerId === session.user.lecturer?.id);

    if (!canAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    return NextResponse.json(task);
  } catch (error) {
    console.error('Error fetching task:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = updateTaskSchema.parse(body);

    // Check if task exists and user has permission
    const existingTask = await prisma.task.findUnique({
      where: { id: params.id },
      include: {
        project: true,
      },
    });

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const canEdit = 
      session.user.role === 'ADMIN' ||
      (session.user.role === 'STUDENT' && existingTask.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && existingTask.project.lecturerId === session.user.lecturer?.id);

    if (!canEdit) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const updateData: any = {};
    
    if (validatedData.title) updateData.title = validatedData.title;
    if (validatedData.description !== undefined) updateData.description = validatedData.description;
    if (validatedData.status) {
      updateData.status = validatedData.status;
      if (validatedData.status === 'COMPLETED' && !existingTask.completedAt) {
        updateData.completedAt = new Date();
      } else if (validatedData.status !== 'COMPLETED' && existingTask.completedAt) {
        updateData.completedAt = null;
      }
    }
    if (validatedData.priority) updateData.priority = validatedData.priority;
    if (validatedData.dueDate) updateData.dueDate = new Date(validatedData.dueDate);
    if (validatedData.estimatedHours !== undefined) updateData.estimatedHours = validatedData.estimatedHours;
    if (validatedData.actualHours !== undefined) updateData.actualHours = validatedData.actualHours;
    if (validatedData.dependencies !== undefined) updateData.dependencies = validatedData.dependencies;

    const task = await prisma.task.update({
      where: { id: params.id },
      data: updateData,
      include: {
        project: {
          select: {
            id: true,
            title: true,
            student: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Update project progress if task status changed
    if (validatedData.status) {
      await updateProjectProgress(existingTask.projectId);
    }

    return NextResponse.json(task);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Error updating task:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if task exists and user has permission
    const existingTask = await prisma.task.findUnique({
      where: { id: params.id },
      include: {
        project: true,
      },
    });

    if (!existingTask) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const canDelete = 
      session.user.role === 'ADMIN' ||
      (session.user.role === 'STUDENT' && existingTask.project.studentId === session.user.student?.id) ||
      (session.user.role === 'LECTURER' && existingTask.project.lecturerId === session.user.lecturer?.id);

    if (!canDelete) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    await prisma.task.delete({
      where: { id: params.id },
    });

    // Update project progress after task deletion
    await updateProjectProgress(existingTask.projectId);

    return NextResponse.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting task:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to update project progress
async function updateProjectProgress(projectId: string) {
  try {
    const tasks = await prisma.task.findMany({
      where: { projectId },
      select: { status: true },
    });

    if (tasks.length === 0) {
      return;
    }

    const completedTasks = tasks.filter(task => task.status === 'COMPLETED').length;
    const progressPercentage = Math.round((completedTasks / tasks.length) * 100);

    await prisma.project.update({
      where: { id: projectId },
      data: { progressPercentage },
    });
  } catch (error) {
    console.error('Error updating project progress:', error);
  }
}