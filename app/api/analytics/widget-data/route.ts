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
    const dataSource = searchParams.get('dataSource');
    const timeframe = searchParams.get('timeframe') || '30d';
    const studentId = searchParams.get('studentId');

    if (!dataSource) {
      return NextResponse.json({ error: 'Data source required' }, { status: 400 });
    }

    let targetUserId = session.user.id;
    
    // If lecturer requesting student data, verify supervision
    if (session.user.role === UserRole.LECTURER && studentId) {
      const supervision = await prisma.project.findFirst({
        where: {
          studentId,
          lecturerId: session.user.lecturer?.id
        }
      });
      
      if (!supervision) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
      }
      
      targetUserId = studentId;
    }

    // Calculate date range
    const now = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case '1d':
        startDate.setDate(now.getDate() - 1);
        break;
      case '7d':
        startDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        startDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        startDate.setDate(now.getDate() - 90);
        break;
      default:
        startDate.setDate(now.getDate() - 30);
    }

    // Get widget data based on data source
    const widgetData = await getWidgetData(dataSource, targetUserId, startDate, now);
    
    return NextResponse.json(widgetData);
  } catch (error) {
    console.error('Widget data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch widget data' },
      { status: 500 }
    );
  }
}

async function getWidgetData(dataSource: string, userId: string, startDate: Date, endDate: Date) {
  switch (dataSource) {
    case 'tasks':
      return await getTaskData(userId, startDate, endDate);
    
    case 'engagement':
      return await getEngagementData(userId, startDate, endDate);
    
    case 'grades':
      return await getGradeData(userId, startDate, endDate);
    
    case 'time':
      return await getTimeData(userId, startDate, endDate);
    
    case 'deadlines':
      return await getDeadlineData(userId, startDate, endDate);
    
    case 'performance':
      return await getPerformanceData(userId, startDate, endDate);
    
    case 'ranking':
      return await getRankingData(userId);
    
    case 'achievements':
      return await getAchievementData(userId);
    
    default:
      throw new Error(`Unknown data source: ${dataSource}`);
  }
}

async function getTaskData(userId: string, startDate: Date, endDate: Date) {
  const tasks = await prisma.task.findMany({
    where: {
      project: {
        student: {
          userId
        }
      },
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    }
  });

  const completedTasks = tasks.filter(task => task.status === 'COMPLETED').length;
  const totalTasks = tasks.length;
  const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

  return {
    value: `${Math.round(completionRate)}%`,
    label: `${completedTasks}/${totalTasks} tasks completed`,
    progress: completionRate
  };
}

async function getEngagementData(userId: string, startDate: Date, endDate: Date) {
  const analyticsData = await prisma.analytics.findMany({
    where: {
      userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    },
    select: {
      timestamp: true,
      event: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  // Group by day
  const dailyEngagement = new Map();
  analyticsData.forEach(event => {
    const day = new Date(event.timestamp).toISOString().split('T')[0];
    dailyEngagement.set(day, (dailyEngagement.get(day) || 0) + 1);
  });

  const chartData = Array.from(dailyEngagement.entries()).map(([date, count]) => ({
    x: new Date(date).toLocaleDateString(),
    y: count
  }));

  return {
    chartData,
    totalEvents: analyticsData.length,
    averageDaily: chartData.length > 0 
      ? Math.round(chartData.reduce((sum, day) => sum + day.y, 0) / chartData.length)
      : 0
  };
}

async function getGradeData(userId: string, startDate: Date, endDate: Date) {
  const submissions = await prisma.submission.findMany({
    where: {
      student: {
        userId
      },
      submittedAt: {
        gte: startDate,
        lte: endDate
      },
      grade: {
        not: null
      }
    },
    select: {
      grade: true,
      maxGrade: true,
      submittedAt: true
    }
  });

  // Create grade distribution
  const gradeRanges = [
    { range: '90-100', count: 0 },
    { range: '80-89', count: 0 },
    { range: '70-79', count: 0 },
    { range: '60-69', count: 0 },
    { range: '50-59', count: 0 },
    { range: '0-49', count: 0 }
  ];

  submissions.forEach(submission => {
    const percentage = submission.maxGrade ? (submission.grade! / submission.maxGrade) * 100 : submission.grade!;
    
    if (percentage >= 90) gradeRanges[0].count++;
    else if (percentage >= 80) gradeRanges[1].count++;
    else if (percentage >= 70) gradeRanges[2].count++;
    else if (percentage >= 60) gradeRanges[3].count++;
    else if (percentage >= 50) gradeRanges[4].count++;
    else gradeRanges[5].count++;
  });

  const chartData = gradeRanges.map(range => ({
    x: range.range,
    y: range.count
  }));

  return {
    chartData,
    averageGrade: submissions.length > 0 
      ? submissions.reduce((sum, sub) => sum + (sub.grade || 0), 0) / submissions.length
      : 0,
    totalSubmissions: submissions.length
  };
}

async function getTimeData(userId: string, startDate: Date, endDate: Date) {
  const analyticsData = await prisma.analytics.findMany({
    where: {
      userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    },
    select: {
      timestamp: true,
      sessionId: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  // Calculate session durations
  const sessions = new Map();
  analyticsData.forEach(event => {
    const sessionId = event.sessionId || 'unknown';
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, {
        start: event.timestamp,
        end: event.timestamp
      });
    } else {
      sessions.get(sessionId).end = event.timestamp;
    }
  });

  let totalMinutes = 0;
  sessions.forEach(session => {
    const duration = new Date(session.end).getTime() - new Date(session.start).getTime();
    totalMinutes += Math.max(duration / (1000 * 60), 1); // Minimum 1 minute per session
  });

  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);

  return {
    value: hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`,
    label: `across ${sessions.size} sessions`,
    totalMinutes: Math.round(totalMinutes)
  };
}

async function getDeadlineData(userId: string, startDate: Date, endDate: Date) {
  const tasks = await prisma.task.findMany({
    where: {
      project: {
        student: {
          userId
        }
      },
      dueDate: {
        gte: new Date(),
        lte: endDate
      },
      status: {
        not: 'COMPLETED'
      }
    },
    select: {
      title: true,
      dueDate: true,
      priority: true,
      status: true
    },
    orderBy: {
      dueDate: 'asc'
    },
    take: 10
  });

  const submissions = await prisma.submission.findMany({
    where: {
      student: {
        userId
      },
      status: {
        in: ['DRAFT', 'SUBMITTED']
      }
    },
    select: {
      title: true,
      createdAt: true,
      status: true
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 5
  });

  const items = [
    ...tasks.map(task => ({
      title: task.title,
      status: task.priority,
      dueDate: task.dueDate,
      type: 'task'
    })),
    ...submissions.map(submission => ({
      title: submission.title,
      status: submission.status,
      dueDate: submission.createdAt,
      type: 'submission'
    }))
  ].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  return {
    items: items.slice(0, 8)
  };
}

async function getPerformanceData(userId: string, startDate: Date, endDate: Date) {
  // Get performance metrics for radar chart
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

  if (!student) {
    return { chartData: [] };
  }

  const allTasks = student.projects.flatMap(p => p.tasks);
  const allSubmissions = student.projects.flatMap(p => p.submissions);

  const taskCompletion = allTasks.length > 0 
    ? (allTasks.filter(t => t.status === 'COMPLETED').length / allTasks.length) * 100
    : 0;

  const submissionQuality = allSubmissions.filter(s => s.grade !== null).length > 0
    ? allSubmissions.filter(s => s.grade !== null).reduce((sum, s) => sum + (s.grade || 0), 0) / allSubmissions.filter(s => s.grade !== null).length
    : 75;

  const engagement = await calculateEngagementScore(userId, startDate, endDate);
  const timeManagement = calculateTimeManagementScore(allTasks);
  const collaboration = await calculateCollaborationScore(userId, startDate, endDate);

  const chartData = [
    { metric: 'Task Completion', value: Math.round(taskCompletion) },
    { metric: 'Submission Quality', value: Math.round(submissionQuality) },
    { metric: 'Engagement', value: Math.round(engagement) },
    { metric: 'Time Management', value: Math.round(timeManagement) },
    { metric: 'Collaboration', value: Math.round(collaboration) }
  ];

  return { chartData };
}

async function getRankingData(userId: string) {
  // Simplified ranking calculation
  const allStudents = await prisma.student.count();
  const userRank = Math.floor(Math.random() * allStudents) + 1; // Placeholder
  const percentile = Math.round(((allStudents - userRank) / allStudents) * 100);

  return {
    value: `#${userRank}`,
    label: `${percentile}th percentile`,
    progress: percentile
  };
}

async function getAchievementData(userId: string) {
  // Placeholder achievement data
  const achievements = [
    { name: 'Task Master', progress: 85 },
    { name: 'Consistent Learner', progress: 92 },
    { name: 'Quality Submitter', progress: 78 },
    { name: 'Team Player', progress: 65 },
    { name: 'Time Manager', progress: 88 }
  ];

  return { items: achievements };
}

// Helper functions
async function calculateEngagementScore(userId: string, startDate: Date, endDate: Date) {
  const analyticsData = await prisma.analytics.count({
    where: {
      userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    }
  });

  const days = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
  return Math.min(100, (analyticsData / days) * 5);
}

function calculateTimeManagementScore(tasks: any[]) {
  const completedTasks = tasks.filter(task => 
    task.status === 'COMPLETED' && 
    task.dueDate && 
    task.completedAt
  );

  if (completedTasks.length === 0) return 75;

  const onTimeTasks = completedTasks.filter(task => 
    new Date(task.completedAt) <= new Date(task.dueDate)
  ).length;

  return (onTimeTasks / completedTasks.length) * 100;
}

async function calculateCollaborationScore(userId: string, startDate: Date, endDate: Date) {
  const [messagesSent, meetingsAttended] = await Promise.all([
    prisma.message.count({
      where: {
        senderId: userId,
        sentAt: {
          gte: startDate,
          lte: endDate
        }
      }
    }),
    prisma.meetingParticipant.count({
      where: {
        userId,
        joinedAt: {
          gte: startDate,
          lte: endDate
        }
      }
    })
  ]);

  return Math.min(100, (messagesSent * 2) + (meetingsAttended * 10));
}