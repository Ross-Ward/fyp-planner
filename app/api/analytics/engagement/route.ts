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

    // Calculate date range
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
      default:
        startDate.setDate(now.getDate() - 30);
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

    // Get engagement metrics
    const engagementMetrics = await getEngagementMetrics(targetUserId, startDate, now);
    
    return NextResponse.json(engagementMetrics);
  } catch (error) {
    console.error('Engagement analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch engagement analytics' },
      { status: 500 }
    );
  }
}

async function getEngagementMetrics(userId: string, startDate: Date, endDate: Date) {
  // Get all analytics events for the user in the timeframe
  const analyticsData = await prisma.analytics.findMany({
    where: {
      userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    },
    select: {
      event: true,
      timestamp: true,
      data: true,
      sessionId: true
    },
    orderBy: {
      timestamp: 'asc'
    }
  });

  // Calculate session metrics
  const sessionMetrics = calculateSessionMetrics(analyticsData);
  
  // Calculate activity patterns
  const activityPatterns = calculateActivityPatterns(analyticsData);
  
  // Calculate feature usage
  const featureUsage = calculateFeatureUsage(analyticsData);
  
  // Calculate engagement score
  const engagementScore = calculateEngagementScore(analyticsData, sessionMetrics);
  
  // Get time-on-task metrics
  const timeOnTaskMetrics = calculateTimeOnTask(analyticsData);
  
  // Calculate productivity metrics
  const productivityMetrics = await calculateProductivityMetrics(userId, startDate, endDate);

  return {
    overview: {
      totalEvents: analyticsData.length,
      uniqueSessions: sessionMetrics.uniqueSessions,
      averageSessionDuration: sessionMetrics.averageDuration,
      engagementScore,
      timeframe: {
        start: startDate.toISOString(),
        end: endDate.toISOString()
      }
    },
    sessions: sessionMetrics,
    activity: activityPatterns,
    features: featureUsage,
    timeOnTask: timeOnTaskMetrics,
    productivity: productivityMetrics,
    insights: generateEngagementInsights(analyticsData, sessionMetrics, activityPatterns)
  };
}

function calculateSessionMetrics(analyticsData: any[]) {
  const sessions = new Map();
  
  // Group events by session
  analyticsData.forEach(event => {
    const sessionId = event.sessionId || 'unknown';
    if (!sessions.has(sessionId)) {
      sessions.set(sessionId, {
        id: sessionId,
        events: [],
        startTime: event.timestamp,
        endTime: event.timestamp
      });
    }
    
    const session = sessions.get(sessionId);
    session.events.push(event);
    session.endTime = event.timestamp;
  });

  const sessionArray = Array.from(sessions.values());
  
  // Calculate session durations
  const sessionDurations = sessionArray.map(session => {
    const duration = new Date(session.endTime).getTime() - new Date(session.startTime).getTime();
    return Math.max(duration / (1000 * 60), 1); // Convert to minutes, minimum 1 minute
  });

  const totalDuration = sessionDurations.reduce((sum, duration) => sum + duration, 0);
  const averageDuration = sessionDurations.length > 0 ? totalDuration / sessionDurations.length : 0;

  return {
    uniqueSessions: sessions.size,
    totalDuration,
    averageDuration,
    longestSession: Math.max(...sessionDurations, 0),
    shortestSession: Math.min(...sessionDurations, 0),
    sessionsPerDay: calculateSessionsPerDay(sessionArray),
    sessionDistribution: calculateSessionDistribution(sessionArray)
  };
}

function calculateActivityPatterns(analyticsData: any[]) {
  // Group by hour of day
  const hourlyActivity = new Array(24).fill(0);
  
  // Group by day of week
  const dailyActivity = new Array(7).fill(0);
  
  // Group by date
  const dateActivity = new Map();

  analyticsData.forEach(event => {
    const date = new Date(event.timestamp);
    const hour = date.getHours();
    const dayOfWeek = date.getDay();
    const dateStr = date.toISOString().split('T')[0];

    hourlyActivity[hour]++;
    dailyActivity[dayOfWeek]++;
    
    dateActivity.set(dateStr, (dateActivity.get(dateStr) || 0) + 1);
  });

  // Find peak activity times
  const peakHour = hourlyActivity.indexOf(Math.max(...hourlyActivity));
  const peakDay = dailyActivity.indexOf(Math.max(...dailyActivity));

  return {
    hourly: hourlyActivity.map((count, hour) => ({ hour, count })),
    daily: dailyActivity.map((count, day) => ({ 
      day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][day], 
      count 
    })),
    calendar: Array.from(dateActivity.entries()).map(([date, count]) => ({ date, count })),
    peaks: {
      hour: peakHour,
      day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][peakDay]
    }
  };
}

function calculateFeatureUsage(analyticsData: any[]) {
  const featureMap = new Map();
  
  analyticsData.forEach(event => {
    const feature = mapEventToFeature(event.event);
    featureMap.set(feature, (featureMap.get(feature) || 0) + 1);
  });

  const features = Array.from(featureMap.entries())
    .map(([feature, count]) => ({ feature, count }))
    .sort((a, b) => b.count - a.count);

  const totalUsage = features.reduce((sum, f) => sum + f.count, 0);

  return {
    features: features.map(f => ({
      ...f,
      percentage: totalUsage > 0 ? (f.count / totalUsage) * 100 : 0
    })),
    mostUsed: features[0]?.feature || 'None',
    leastUsed: features[features.length - 1]?.feature || 'None',
    diversity: features.length // Number of different features used
  };
}

function calculateEngagementScore(analyticsData: any[], sessionMetrics: any) {
  let score = 0;
  
  // Base score from activity frequency (0-30 points)
  const eventsPerDay = analyticsData.length / Math.max(1, 
    Math.ceil((Date.now() - new Date(analyticsData[0]?.timestamp || Date.now()).getTime()) / (1000 * 60 * 60 * 24))
  );
  score += Math.min(30, eventsPerDay * 2);
  
  // Session quality score (0-25 points)
  if (sessionMetrics.averageDuration > 10) score += 10; // Good session length
  if (sessionMetrics.uniqueSessions > 5) score += 10; // Regular usage
  if (sessionMetrics.longestSession > 30) score += 5; // Deep engagement
  
  // Feature diversity score (0-20 points)
  const uniqueEvents = new Set(analyticsData.map(e => e.event)).size;
  score += Math.min(20, uniqueEvents * 2);
  
  // Consistency score (0-25 points)
  const daysWithActivity = new Set(
    analyticsData.map(e => new Date(e.timestamp).toISOString().split('T')[0])
  ).size;
  const totalDays = Math.max(1, 
    Math.ceil((Date.now() - new Date(analyticsData[0]?.timestamp || Date.now()).getTime()) / (1000 * 60 * 60 * 24))
  );
  score += (daysWithActivity / totalDays) * 25;

  return Math.min(100, Math.round(score));
}

function calculateTimeOnTask(analyticsData: any[]) {
  const taskEvents = analyticsData.filter(e => 
    e.event.includes('task_') || e.event.includes('project_') || e.event.includes('submission_')
  );

  const taskSessions = new Map();
  
  taskEvents.forEach(event => {
    const taskId = event.data?.taskId || event.data?.projectId || 'general';
    if (!taskSessions.has(taskId)) {
      taskSessions.set(taskId, {
        events: [],
        totalTime: 0,
        startTime: event.timestamp
      });
    }
    
    taskSessions.get(taskId).events.push(event);
  });

  // Calculate time spent on each task
  const taskTimeData = Array.from(taskSessions.entries()).map(([taskId, session]) => {
    const events = session.events.sort((a, b) => 
      new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
    );
    
    let totalTime = 0;
    for (let i = 1; i < events.length; i++) {
      const timeDiff = new Date(events[i].timestamp).getTime() - new Date(events[i-1].timestamp).getTime();
      // Only count time differences less than 30 minutes (active work)
      if (timeDiff < 30 * 60 * 1000) {
        totalTime += timeDiff;
      }
    }
    
    return {
      taskId,
      timeMinutes: totalTime / (1000 * 60),
      eventCount: events.length
    };
  });

  const totalTaskTime = taskTimeData.reduce((sum, task) => sum + task.timeMinutes, 0);
  const averageTaskTime = taskTimeData.length > 0 ? totalTaskTime / taskTimeData.length : 0;

  return {
    totalMinutes: totalTaskTime,
    averageTaskMinutes: averageTaskTime,
    taskBreakdown: taskTimeData.sort((a, b) => b.timeMinutes - a.timeMinutes),
    focusScore: calculateFocusScore(taskTimeData)
  };
}

async function calculateProductivityMetrics(userId: string, startDate: Date, endDate: Date) {
  // Get completed tasks in timeframe
  const completedTasks = await prisma.task.count({
    where: {
      project: {
        studentId: userId
      },
      completedAt: {
        gte: startDate,
        lte: endDate
      }
    }
  });

  // Get submissions in timeframe
  const submissions = await prisma.submission.count({
    where: {
      studentId: userId,
      submittedAt: {
        gte: startDate,
        lte: endDate
      }
    }
  });

  // Get meetings attended
  const meetingsAttended = await prisma.meetingParticipant.count({
    where: {
      userId,
      joinedAt: {
        gte: startDate,
        lte: endDate
      }
    }
  });

  const days = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)));

  return {
    tasksCompleted: completedTasks,
    submissions,
    meetingsAttended,
    tasksPerDay: completedTasks / days,
    submissionsPerWeek: (submissions / days) * 7,
    productivityScore: calculateProductivityScore(completedTasks, submissions, meetingsAttended, days)
  };
}

function calculateSessionsPerDay(sessions: any[]) {
  const dailySessions = new Map();
  
  sessions.forEach(session => {
    const date = new Date(session.startTime).toISOString().split('T')[0];
    dailySessions.set(date, (dailySessions.get(date) || 0) + 1);
  });

  return Array.from(dailySessions.entries()).map(([date, count]) => ({ date, count }));
}

function calculateSessionDistribution(sessions: any[]) {
  const durations = sessions.map(session => {
    const duration = new Date(session.endTime).getTime() - new Date(session.startTime).getTime();
    return duration / (1000 * 60); // Convert to minutes
  });

  const short = durations.filter(d => d < 10).length;
  const medium = durations.filter(d => d >= 10 && d < 30).length;
  const long = durations.filter(d => d >= 30).length;

  return {
    short: { count: short, percentage: (short / durations.length) * 100 },
    medium: { count: medium, percentage: (medium / durations.length) * 100 },
    long: { count: long, percentage: (long / durations.length) * 100 }
  };
}

function mapEventToFeature(event: string): string {
  const featureMap: { [key: string]: string } = {
    'login': 'Authentication',
    'logout': 'Authentication',
    'task_created': 'Task Management',
    'task_updated': 'Task Management',
    'task_completed': 'Task Management',
    'project_viewed': 'Project Management',
    'project_updated': 'Project Management',
    'file_uploaded': 'File Management',
    'file_downloaded': 'File Management',
    'message_sent': 'Communication',
    'message_received': 'Communication',
    'meeting_joined': 'Meetings',
    'meeting_scheduled': 'Meetings',
    'submission_created': 'Submissions',
    'submission_submitted': 'Submissions',
    'feedback_viewed': 'Feedback',
    'dashboard_viewed': 'Dashboard',
    'calendar_viewed': 'Calendar',
    'analytics_viewed': 'Analytics'
  };

  return featureMap[event] || 'Other';
}

function calculateFocusScore(taskTimeData: any[]): number {
  if (taskTimeData.length === 0) return 0;
  
  // Calculate focus based on time distribution
  const totalTime = taskTimeData.reduce((sum, task) => sum + task.timeMinutes, 0);
  const averageTime = totalTime / taskTimeData.length;
  
  // Higher score for more focused work (longer sessions on fewer tasks)
  const focusVariance = taskTimeData.reduce((sum, task) => 
    sum + Math.pow(task.timeMinutes - averageTime, 2), 0) / taskTimeData.length;
  
  // Normalize to 0-100 scale
  return Math.min(100, Math.max(0, 100 - (focusVariance / 100)));
}

function calculateProductivityScore(tasks: number, submissions: number, meetings: number, days: number): number {
  const taskScore = Math.min(40, (tasks / days) * 20);
  const submissionScore = Math.min(30, (submissions / days) * 30);
  const meetingScore = Math.min(30, (meetings / days) * 15);
  
  return Math.round(taskScore + submissionScore + meetingScore);
}

function generateEngagementInsights(analyticsData: any[], sessionMetrics: any, activityPatterns: any) {
  const insights = [];

  // Session insights
  if (sessionMetrics.averageDuration < 5) {
    insights.push({
      type: 'session',
      message: 'Your sessions are quite short. Consider setting aside longer blocks of time for focused work.',
      severity: 'warning',
      recommendation: 'Try the Pomodoro technique: 25 minutes of focused work followed by a 5-minute break.'
    });
  } else if (sessionMetrics.averageDuration > 60) {
    insights.push({
      type: 'session',
      message: 'You have excellent focus with long work sessions!',
      severity: 'success',
      recommendation: 'Remember to take regular breaks to maintain productivity.'
    });
  }

  // Activity pattern insights
  const peakHour = activityPatterns.peaks.hour;
  if (peakHour >= 6 && peakHour <= 10) {
    insights.push({
      type: 'timing',
      message: 'You\'re most active in the morning. Great for tackling challenging tasks!',
      severity: 'info',
      recommendation: 'Schedule your most important work during your peak hours.'
    });
  } else if (peakHour >= 22 || peakHour <= 2) {
    insights.push({
      type: 'timing',
      message: 'You tend to work late at night. Consider shifting to earlier hours for better work-life balance.',
      severity: 'warning',
      recommendation: 'Try to complete work earlier in the day for better sleep quality.'
    });
  }

  // Consistency insights
  const daysWithActivity = new Set(
    analyticsData.map(e => new Date(e.timestamp).toISOString().split('T')[0])
  ).size;
  
  const totalDays = Math.max(1, 
    Math.ceil((Date.now() - new Date(analyticsData[0]?.timestamp || Date.now()).getTime()) / (1000 * 60 * 60 * 24))
  );
  
  const consistencyRate = daysWithActivity / totalDays;
  
  if (consistencyRate > 0.8) {
    insights.push({
      type: 'consistency',
      message: 'Excellent consistency! You\'re active most days.',
      severity: 'success',
      recommendation: 'Keep up the regular work pattern.'
    });
  } else if (consistencyRate < 0.3) {
    insights.push({
      type: 'consistency',
      message: 'Your activity is quite sporadic. Try to establish a more regular routine.',
      severity: 'warning',
      recommendation: 'Set daily goals and reminders to maintain consistent progress.'
    });
  }

  return insights;
}