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

    // Get lecturer data
    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id },
      include: {
        user: true,
        supervisedProjects: {
          include: {
            student: {
              include: {
                user: true
              }
            },
            tasks: true,
            submissions: {
              include: {
                feedback: true
              }
            },
            meetings: {
              where: {
                scheduledAt: {
                  gte: new Date()
                }
              },
              orderBy: {
                scheduledAt: 'asc'
              },
              take: 5
            }
          }
        }
      }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    // Calculate analytics
    const totalStudents = lecturer.supervisedProjects.length;
    const activeProjects = lecturer.supervisedProjects.filter(p => 
      p.status === 'IN_PROGRESS' || p.status === 'PLANNING'
    ).length;
    
    const completedProjects = lecturer.supervisedProjects.filter(p => 
      p.status === 'COMPLETED'
    ).length;

    // Pending actions
    const pendingSubmissions = lecturer.supervisedProjects.reduce((acc, project) => {
      const pending = project.submissions.filter(s => 
        s.status === 'SUBMITTED' || s.status === 'UNDER_REVIEW'
      );
      return acc + pending.length;
    }, 0);

    const overdueTasks = lecturer.supervisedProjects.reduce((acc, project) => {
      const overdue = project.tasks.filter(t => 
        t.dueDate && t.dueDate < new Date() && t.status !== 'COMPLETED'
      );
      return acc + overdue.length;
    }, 0);

    // Upcoming meetings
    const upcomingMeetings = lecturer.supervisedProjects.reduce((acc, project) => {
      return acc.concat(project.meetings);
    }, [] as any[]);

    // Student progress overview
    const studentProgress = lecturer.supervisedProjects.map(project => ({
      id: project.id,
      title: project.title,
      student: {
        id: project.student.id,
        name: `${project.student.user.firstName} ${project.student.user.lastName}`,
        email: project.student.user.email,
        avatar: project.student.user.avatar
      },
      status: project.status,
      progress: project.progressPercentage,
      totalTasks: project.tasks.length,
      completedTasks: project.tasks.filter(t => t.status === 'COMPLETED').length,
      pendingSubmissions: project.submissions.filter(s => 
        s.status === 'SUBMITTED' || s.status === 'UNDER_REVIEW'
      ).length,
      lastActivity: project.updatedAt
    }));

    // Recent activity
    const recentSubmissions = lecturer.supervisedProjects.reduce((acc, project) => {
      const submissions = project.submissions
        .filter(s => s.submittedAt)
        .map(s => ({
          id: s.id,
          title: s.title,
          student: `${project.student.user.firstName} ${project.student.user.lastName}`,
          project: project.title,
          submittedAt: s.submittedAt,
          status: s.status,
          hasFeedback: s.feedback.length > 0
        }));
      return acc.concat(submissions);
    }, [] as any[])
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
    .slice(0, 10);

    const dashboardData = {
      lecturer: {
        id: lecturer.id,
        name: `${lecturer.user.firstName} ${lecturer.user.lastName}`,
        title: lecturer.title,
        department: lecturer.department,
        maxStudents: lecturer.maxStudents
      },
      analytics: {
        totalStudents,
        activeProjects,
        completedProjects,
        pendingSubmissions,
        overdueTasks,
        supervisionCapacity: Math.round((totalStudents / lecturer.maxStudents) * 100)
      },
      studentProgress,
      upcomingMeetings,
      recentSubmissions,
      pendingActions: {
        submissions: pendingSubmissions,
        overdueTasks,
        upcomingMeetings: upcomingMeetings.length
      }
    };

    return NextResponse.json(dashboardData);
  } catch (error) {
    console.error('Error fetching lecturer dashboard:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}