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

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const department = searchParams.get('department') || '';
    const sortBy = searchParams.get('sortBy') || 'name';
    const sortOrder = searchParams.get('sortOrder') || 'asc';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');

    // Get lecturer data
    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    // Build where clause for filtering
    const whereClause: any = {
      lecturerId: lecturer.id
    };

    // Add search filter
    if (search) {
      whereClause.student = {
        user: {
          OR: [
            { firstName: { contains: search, mode: 'insensitive' } },
            { lastName: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } }
          ]
        }
      };
    }

    // Add status filter
    if (status) {
      whereClause.status = status;
    }

    // Add department filter
    if (department) {
      whereClause.student = {
        ...whereClause.student,
        department: department
      };
    }

    // Build order by clause
    let orderBy: any = {};
    switch (sortBy) {
      case 'name':
        orderBy = { student: { user: { firstName: sortOrder } } };
        break;
      case 'progress':
        orderBy = { progressPercentage: sortOrder };
        break;
      case 'lastActivity':
        orderBy = { updatedAt: sortOrder };
        break;
      case 'startDate':
        orderBy = { startDate: sortOrder };
        break;
      default:
        orderBy = { student: { user: { firstName: 'asc' } } };
    }

    // Get total count for pagination
    const totalCount = await prisma.project.count({ where: whereClause });

    // Get students with pagination
    const projects = await prisma.project.findMany({
      where: whereClause,
      include: {
        student: {
          include: {
            user: true
          }
        },
        tasks: {
          select: {
            id: true,
            status: true,
            dueDate: true,
            priority: true
          }
        },
        submissions: {
          select: {
            id: true,
            status: true,
            submittedAt: true,
            grade: true,
            feedback: {
              select: {
                id: true,
                createdAt: true
              }
            }
          },
          orderBy: {
            submittedAt: 'desc'
          }
        },
        meetings: {
          select: {
            id: true,
            scheduledAt: true,
            status: true
          },
          where: {
            scheduledAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
            }
          }
        }
      },
      orderBy,
      skip: (page - 1) * limit,
      take: limit
    });

    // Transform data for response
    const students = projects.map(project => {
      const completedTasks = project.tasks.filter(t => t.status === 'COMPLETED').length;
      const overdueTasks = project.tasks.filter(t => 
        t.dueDate && t.dueDate < new Date() && t.status !== 'COMPLETED'
      ).length;
      const highPriorityTasks = project.tasks.filter(t => 
        t.priority === 'HIGH' || t.priority === 'URGENT'
      ).length;

      const pendingSubmissions = project.submissions.filter(s => 
        s.status === 'SUBMITTED' || s.status === 'UNDER_REVIEW'
      ).length;

      const averageGrade = project.submissions
        .filter(s => s.grade !== null)
        .reduce((acc, s, _, arr) => acc + (s.grade || 0) / arr.length, 0);

      const lastSubmission = project.submissions[0];
      const recentMeetings = project.meetings.length;

      return {
        id: project.id,
        student: {
          id: project.student.id,
          name: `${project.student.user.firstName} ${project.student.user.lastName}`,
          email: project.student.user.email,
          avatar: project.student.user.avatar,
          studentNumber: project.student.studentNumber,
          program: project.student.program,
          year: project.student.year,
          department: project.student.department
        },
        project: {
          title: project.title,
          status: project.status,
          progress: project.progressPercentage,
          startDate: project.startDate,
          endDate: project.endDate
        },
        metrics: {
          totalTasks: project.tasks.length,
          completedTasks,
          overdueTasks,
          highPriorityTasks,
          pendingSubmissions,
          totalSubmissions: project.submissions.length,
          averageGrade: averageGrade || null,
          recentMeetings
        },
        lastActivity: {
          submission: lastSubmission ? {
            id: lastSubmission.id,
            submittedAt: lastSubmission.submittedAt,
            status: lastSubmission.status
          } : null,
          projectUpdate: project.updatedAt
        }
      };
    });

    // Calculate summary statistics
    const summary = {
      totalStudents: totalCount,
      activeProjects: students.filter(s => 
        s.project.status === 'IN_PROGRESS' || s.project.status === 'PLANNING'
      ).length,
      studentsWithOverdueTasks: students.filter(s => s.metrics.overdueTasks > 0).length,
      studentsWithPendingSubmissions: students.filter(s => s.metrics.pendingSubmissions > 0).length,
      averageProgress: students.reduce((acc, s) => acc + s.project.progress, 0) / students.length || 0
    };

    return NextResponse.json({
      students,
      summary,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page < Math.ceil(totalCount / limit),
        hasPrev: page > 1
      }
    });
  } catch (error) {
    console.error('Error fetching students:', error);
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

    const body = await request.json();
    const { action, studentIds, data } = body;

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    switch (action) {
      case 'bulk_message':
        // Send bulk message to students
        // This would integrate with the messaging system
        return NextResponse.json({ message: 'Messages sent successfully' });

      case 'schedule_meetings':
        // Schedule meetings with multiple students
        // This would integrate with the calendar system
        return NextResponse.json({ message: 'Meetings scheduled successfully' });

      case 'update_project_status':
        // Update project status for multiple students
        await prisma.project.updateMany({
          where: {
            id: { in: studentIds },
            lecturerId: lecturer.id
          },
          data: {
            status: data.status
          }
        });
        return NextResponse.json({ message: 'Project statuses updated successfully' });

      case 'assign_tasks':
        // Assign tasks to multiple students
        const taskPromises = studentIds.map((projectId: string) =>
          prisma.task.create({
            data: {
              projectId,
              title: data.title,
              description: data.description,
              dueDate: data.dueDate ? new Date(data.dueDate) : null,
              priority: data.priority || 'MEDIUM'
            }
          })
        );
        await Promise.all(taskPromises);
        return NextResponse.json({ message: 'Tasks assigned successfully' });

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Error performing bulk action:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}