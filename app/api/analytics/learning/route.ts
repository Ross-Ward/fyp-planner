import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') || '30d';
    const studentId = searchParams.get('studentId');
    const projectId = searchParams.get('projectId');

    // Calculate date range based on timeframe
    const now = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      case '1y':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Build filters based on user role and parameters
    const filters: any = {
      timestamp: {
        gte: startDate,
        lte: now
      }
    };

    if (session.user.role === UserRole.STUDENT) {
      filters.userId = session.user.id;
    } else if (session.user.role === UserRole.LECTURER && studentId) {
      // Verify lecturer supervises this student
      const supervision = await prisma.project.findFirst({
        where: {
          studentId,
          lecturerId: session.user.lecturer?.id
        }
      });
      
      if (!supervision) {
        return NextResponse.json({ error: 'Unauthorized access to student data' }, { status: 403 });
      }
      
      filters.userId = studentId;
    }

    if (projectId) {
      // Get analytics for specific project
      const projectAnalytics = await getProjectAnalytics(projectId, startDate, now);
      return NextResponse.json(projectAnalytics);
    }

    // Get general learning analytics
    const analytics = await getLearningAnalytics(filters, session.user.id, session.user.role);
    
    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Learning analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch learning analytics' },
      { status: 500 }
    );
  }
}

async function getLearningAnalytics(filters: any, userId: string, userRole: UserRole) {
  // Get engagement metrics
  const engagementData = await prisma.analytics.groupBy({
    by: ['event'],
    where: filters,
    _count: {
      id: true
    },
    orderBy: {
      _count: {
        id: 'desc'
      }
    }
  });

  // Get time-on-task data
  const sessionData = await prisma.analytics.findMany({
    where: {
      ...filters,
      event: 'session_activity'
    },
    select: {
      data: true,
      timestamp: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  // Calculate daily activity
  const dailyActivity = await prisma.analytics.groupBy({
    by: ['timestamp'],
    where: filters,
    _count: {
      id: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  // Get progress metrics
  let progressMetrics = {};
  if (userRole === UserRole.STUDENT) {
    progressMetrics = await getStudentProgressMetrics(userId);
  } else if (userRole === UserRole.LECTURER) {
    progressMetrics = await getLecturerSupervisionMetrics(userId);
  }

  // Get performance trends
  const performanceTrends = await getPerformanceTrends(filters);

  return {
    engagement: {
      totalEvents: engagementData.reduce((sum, item) => sum + item._count.id, 0),
      eventBreakdown: engagementData.map(item => ({
        event: item.event,
        count: item._count.id
      })),
      dailyActivity: processDailyActivity(dailyActivity)
    },
    timeOnTask: processTimeOnTask(sessionData),
    progress: progressMetrics,
    performance: performanceTrends,
    insights: generateInsights(engagementData, sessionData, progressMetrics)
  };
}

async function getProjectAnalytics(projectId: string, startDate: Date, endDate: Date) {
  // Get project details
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      student: {
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      },
      lecturer: {
        include: {
          user: {
            select: {
              firstName: true,
              lastName: true
            }
          }
        }
      },
      tasks: {
        select: {
          status: true,
          priority: true,
          dueDate: true,
          completedAt: true,
          estimatedHours: true,
          actualHours: true
        }
      },
      submissions: {
        select: {
          status: true,
          submittedAt: true,
          grade: true,
          maxGrade: true
        }
      }
    }
  });

  if (!project) {
    throw new Error('Project not found');
  }

  // Calculate task completion metrics
  const taskMetrics = calculateTaskMetrics(project.tasks);
  
  // Calculate submission metrics
  const submissionMetrics = calculateSubmissionMetrics(project.submissions);
  
  // Get project activity timeline
  const activityTimeline = await prisma.analytics.findMany({
    where: {
      userId: project.student.userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      },
      data: {
        path: ['projectId'],
        equals: projectId
      }
    },
    select: {
      event: true,
      timestamp: true,
      data: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  return {
    project: {
      id: project.id,
      title: project.title,
      status: project.status,
      progressPercentage: project.progressPercentage,
      student: `${project.student.user.firstName} ${project.student.user.lastName}`,
      lecturer: `${project.lecturer.user.firstName} ${project.lecturer.user.lastName}`
    },
    tasks: taskMetrics,
    submissions: submissionMetrics,
    timeline: activityTimeline,
    insights: generateProjectInsights(taskMetrics, submissionMetrics, project)
  };
}

async function getStudentProgressMetrics(userId: string) {
  const student = await prisma.student.findUnique({
    where: { userId },
    include: {
      projects: {
        include: {
          tasks: true,
          submissions: true
        }
      }
    }
  });

  if (!student) return {};

  const totalTasks = student.projects.reduce((sum, project) => sum + project.tasks.length, 0);
  const completedTasks = student.projects.reduce(
    (sum, project) => sum + project.tasks.filter(task => task.status === 'COMPLETED').length,
    0
  );

  const totalSubmissions = student.projects.reduce((sum, project) => sum + project.submissions.length, 0);
  const gradedSubmissions = student.projects.reduce(
    (sum, project) => sum + project.submissions.filter(sub => sub.grade !== null).length,
    0
  );

  const averageGrade = gradedSubmissions > 0 
    ? student.projects.reduce((sum, project) => 
        sum + project.submissions.reduce((subSum, sub) => 
          subSum + (sub.grade || 0), 0), 0) / gradedSubmissions
    : 0;

  return {
    taskCompletion: totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0,
    submissionRate: totalSubmissions > 0 ? (gradedSubmissions / totalSubmissions) * 100 : 0,
    averageGrade,
    totalProjects: student.projects.length,
    activeProjects: student.projects.filter(p => p.status === 'IN_PROGRESS').length
  };
}

async function getLecturerSupervisionMetrics(userId: string) {
  const lecturer = await prisma.lecturer.findUnique({
    where: { userId },
    include: {
      supervisedProjects: {
        include: {
          student: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true
                }
              }
            }
          },
          tasks: true,
          submissions: true
        }
      }
    }
  });

  if (!lecturer) return {};

  const totalStudents = lecturer.supervisedProjects.length;
  const activeProjects = lecturer.supervisedProjects.filter(p => p.status === 'IN_PROGRESS').length;
  
  const averageProgress = totalStudents > 0 
    ? lecturer.supervisedProjects.reduce((sum, project) => sum + project.progressPercentage, 0) / totalStudents
    : 0;

  const pendingSubmissions = lecturer.supervisedProjects.reduce(
    (sum, project) => sum + project.submissions.filter(sub => sub.status === 'SUBMITTED').length,
    0
  );

  return {
    totalStudents,
    activeProjects,
    averageProgress,
    pendingSubmissions,
    supervisionLoad: (totalStudents / lecturer.maxStudents) * 100
  };
}

async function getPerformanceTrends(filters: any) {
  // Get weekly performance data
  const weeklyData = await prisma.analytics.groupBy({
    by: ['timestamp'],
    where: {
      ...filters,
      event: {
        in: ['task_completed', 'submission_submitted', 'meeting_attended']
      }
    },
    _count: {
      id: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  return {
    weekly: processWeeklyTrends(weeklyData),
    productivity: calculateProductivityScore(weeklyData)
  };
}

function calculateTaskMetrics(tasks: any[]) {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
  const overdue = tasks.filter(t => 
    t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'COMPLETED'
  ).length;
  
  const estimatedHours = tasks.reduce((sum, t) => sum + (t.estimatedHours || 0), 0);
  const actualHours = tasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);

  return {
    total,
    completed,
    overdue,
    completionRate: total > 0 ? (completed / total) * 100 : 0,
    estimatedHours,
    actualHours,
    timeAccuracy: estimatedHours > 0 ? (actualHours / estimatedHours) * 100 : 0
  };
}

function calculateSubmissionMetrics(submissions: any[]) {
  const total = submissions.length;
  const graded = submissions.filter(s => s.grade !== null).length;
  const averageGrade = graded > 0 
    ? submissions.reduce((sum, s) => sum + (s.grade || 0), 0) / graded
    : 0;

  return {
    total,
    graded,
    averageGrade,
    gradingRate: total > 0 ? (graded / total) * 100 : 0
  };
}

function processDailyActivity(dailyData: any[]) {
  // Group by date and sum activities
  const grouped = dailyData.reduce((acc, item) => {
    const date = new Date(item.timestamp).toISOString().split('T')[0];
    acc[date] = (acc[date] || 0) + item._count.id;
    return acc;
  }, {});

  return Object.entries(grouped).map(([date, count]) => ({
    date,
    count
  }));
}

function processTimeOnTask(sessionData: any[]) {
  let totalTime = 0;
  let sessionCount = 0;

  sessionData.forEach(session => {
    if (session.data?.duration) {
      totalTime += session.data.duration;
      sessionCount++;
    }
  });

  return {
    totalMinutes: totalTime,
    averageSessionMinutes: sessionCount > 0 ? totalTime / sessionCount : 0,
    sessionCount
  };
}

function processWeeklyTrends(weeklyData: any[]) {
  // Group by week and calculate trends
  const weeklyGroups = weeklyData.reduce((acc, item) => {
    const week = getWeekNumber(new Date(item.timestamp));
    acc[week] = (acc[week] || 0) + item._count.id;
    return acc;
  }, {});

  return Object.entries(weeklyGroups).map(([week, count]) => ({
    week: parseInt(week),
    count
  }));
}

function calculateProductivityScore(data: any[]) {
  // Simple productivity score based on activity frequency
  const totalActivities = data.reduce((sum, item) => sum + item._count.id, 0);
  const days = Math.max(1, Math.ceil((Date.now() - new Date(data[0]?.timestamp || Date.now()).getTime()) / (1000 * 60 * 60 * 24)));
  
  return Math.min(100, (totalActivities / days) * 10);
}

function generateInsights(engagement: any[], sessions: any[], progress: any) {
  const insights = [];

  // Engagement insights
  if (engagement.length > 0) {
    const topActivity = engagement[0];
    insights.push({
      type: 'engagement',
      message: `Most frequent activity: ${topActivity.event} (${topActivity._count.id} times)`,
      severity: 'info'
    });
  }

  // Progress insights
  if (progress.taskCompletion < 50) {
    insights.push({
      type: 'progress',
      message: 'Task completion rate is below 50%. Consider reviewing your schedule.',
      severity: 'warning'
    });
  }

  if (progress.averageGrade && progress.averageGrade > 80) {
    insights.push({
      type: 'performance',
      message: 'Excellent academic performance! Keep up the good work.',
      severity: 'success'
    });
  }

  return insights;
}

function generateProjectInsights(tasks: any, submissions: any, project: any) {
  const insights = [];

  if (tasks.overdue > 0) {
    insights.push({
      type: 'deadline',
      message: `${tasks.overdue} tasks are overdue. Immediate attention required.`,
      severity: 'error'
    });
  }

  if (tasks.timeAccuracy > 120) {
    insights.push({
      type: 'estimation',
      message: 'Tasks are taking longer than estimated. Consider adjusting future estimates.',
      severity: 'warning'
    });
  }

  if (project.progressPercentage > 75) {
    insights.push({
      type: 'progress',
      message: 'Project is on track for completion. Great progress!',
      severity: 'success'
    });
  }

  return insights;
}

function getWeekNumber(date: Date) {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
}