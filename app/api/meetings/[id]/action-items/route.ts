import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

const createActionItemSchema = z.object({
  description: z.string().min(1, 'Description is required'),
  assignedTo: z.string().min(1, 'Assigned user is required'),
  assignedToName: z.string(),
  dueDate: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed']).default('pending')
});

const updateActionItemSchema = z.object({
  description: z.string().optional(),
  assignedTo: z.string().optional(),
  assignedToName: z.string().optional(),
  dueDate: z.string().optional(),
  status: z.enum(['pending', 'in_progress', 'completed']).optional()
});

// For this implementation, we'll store action items as tasks linked to the meeting
// In a production app, you might want a separate ActionItem model

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Check if user has access to this meeting
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        OR: [
          { organizerId: session.user.id },
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          }
        ]
      },
      include: {
        project: true
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    // Get action items (tasks) related to this meeting
    // We'll use the task description to identify meeting action items
    const actionItems = await prisma.task.findMany({
      where: {
        projectId: meeting.projectId,
        description: {
          contains: `[Meeting: ${meeting.id}]`
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Transform tasks to action item format
    const transformedItems = actionItems.map(task => {
      // Parse metadata from description
      const descriptionParts = task.description?.split('[Meeting: ')[0].trim();
      
      return {
        id: task.id,
        description: descriptionParts || task.title,
        assignedTo: task.assignedTo || '',
        assignedToName: '', // We'll need to fetch this
        dueDate: task.dueDate?.toISOString() || '',
        status: task.status === 'COMPLETED' ? 'completed' : 
                task.status === 'IN_PROGRESS' ? 'in_progress' : 'pending',
        createdBy: session.user.id, // Assuming current user for now
        createdAt: task.createdAt.toISOString()
      };
    });

    // Fetch assigned user names
    const userIds = transformedItems.map(item => item.assignedTo).filter(Boolean);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, firstName: true, lastName: true }
    });

    const userMap = users.reduce((acc, user) => {
      acc[user.id] = `${user.firstName} ${user.lastName}`;
      return acc;
    }, {} as Record<string, string>);

    const finalItems = transformedItems.map(item => ({
      ...item,
      assignedToName: userMap[item.assignedTo] || ''
    }));

    return NextResponse.json(finalItems);
  } catch (error) {
    console.error('Error fetching action items:', error);
    return NextResponse.json(
      { error: 'Failed to fetch action items' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createActionItemSchema.parse(body);

    // Check if user has access to this meeting
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        OR: [
          { organizerId: session.user.id },
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          }
        ]
      },
      include: {
        project: true
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    if (!meeting.projectId) {
      return NextResponse.json(
        { error: 'Cannot create action items for meetings without associated projects' },
        { status: 400 }
      );
    }

    // Create task as action item
    const task = await prisma.task.create({
      data: {
        title: validatedData.description.substring(0, 100), // Truncate for title
        description: `${validatedData.description} [Meeting: ${params.id}]`,
        projectId: meeting.projectId,
        assignedTo: validatedData.assignedTo,
        dueDate: validatedData.dueDate ? new Date(validatedData.dueDate) : null,
        status: validatedData.status === 'completed' ? 'COMPLETED' :
                validatedData.status === 'in_progress' ? 'IN_PROGRESS' : 'TODO',
        priority: 'MEDIUM'
      }
    });

    // Create notification for assigned user
    if (validatedData.assignedTo !== session.user.id) {
      await prisma.notification.create({
        data: {
          userId: validatedData.assignedTo,
          title: 'New Action Item Assigned',
          content: `You have been assigned a new action item from the meeting "${meeting.title}": ${validatedData.description}`,
          type: 'TASK_ASSIGNED',
          data: {
            taskId: task.id,
            meetingId: params.id,
            meetingTitle: meeting.title,
            assignedBy: `${session.user.firstName} ${session.user.lastName}`
          }
        }
      });
    }

    const actionItem = {
      id: task.id,
      description: validatedData.description,
      assignedTo: validatedData.assignedTo,
      assignedToName: validatedData.assignedToName,
      dueDate: validatedData.dueDate || '',
      status: validatedData.status,
      createdBy: session.user.id,
      createdAt: task.createdAt.toISOString()
    };

    return NextResponse.json(actionItem, { status: 201 });
  } catch (error) {
    console.error('Error creating action item:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to create action item' },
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
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { actionItemId, ...updateData } = body;
    const validatedData = updateActionItemSchema.parse(updateData);

    // Check if user has access to this meeting
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        OR: [
          { organizerId: session.user.id },
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          }
        ]
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    // Update the task
    const updateTaskData: any = {};
    
    if (validatedData.description) {
      updateTaskData.title = validatedData.description.substring(0, 100);
      updateTaskData.description = `${validatedData.description} [Meeting: ${params.id}]`;
    }
    
    if (validatedData.assignedTo) {
      updateTaskData.assignedTo = validatedData.assignedTo;
    }
    
    if (validatedData.dueDate !== undefined) {
      updateTaskData.dueDate = validatedData.dueDate ? new Date(validatedData.dueDate) : null;
    }
    
    if (validatedData.status) {
      updateTaskData.status = validatedData.status === 'completed' ? 'COMPLETED' :
                              validatedData.status === 'in_progress' ? 'IN_PROGRESS' : 'TODO';
    }

    const updatedTask = await prisma.task.update({
      where: { id: actionItemId },
      data: updateTaskData
    });

    // Create notification if status changed to completed
    if (validatedData.status === 'completed' && updatedTask.assignedTo !== session.user.id) {
      await prisma.notification.create({
        data: {
          userId: updatedTask.assignedTo!,
          title: 'Action Item Completed',
          content: `Your action item "${validatedData.description || updatedTask.title}" has been marked as completed`,
          type: 'TASK_COMPLETED',
          data: {
            taskId: updatedTask.id,
            meetingId: params.id,
            completedBy: `${session.user.firstName} ${session.user.lastName}`
          }
        }
      });
    }

    return NextResponse.json({ message: 'Action item updated successfully' });
  } catch (error) {
    console.error('Error updating action item:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input data', details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to update action item' },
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
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const actionItemId = searchParams.get('actionItemId');

    if (!actionItemId) {
      return NextResponse.json(
        { error: 'Action item ID is required' },
        { status: 400 }
      );
    }

    // Check if user has access to this meeting
    const meeting = await prisma.meeting.findFirst({
      where: {
        id: params.id,
        OR: [
          { organizerId: session.user.id },
          {
            participants: {
              some: {
                userId: session.user.id
              }
            }
          }
        ]
      }
    });

    if (!meeting) {
      return NextResponse.json(
        { error: 'Meeting not found or access denied' },
        { status: 404 }
      );
    }

    // Delete the task
    await prisma.task.delete({
      where: { id: actionItemId }
    });

    return NextResponse.json({ message: 'Action item deleted successfully' });
  } catch (error) {
    console.error('Error deleting action item:', error);
    return NextResponse.json(
      { error: 'Failed to delete action item' },
      { status: 500 }
    );
  }
}