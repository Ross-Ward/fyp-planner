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

    // Generate predictive analytics
    const predictiveData = await generatePredictiveAnalytics(targetUserId, startDate, now);
    
    return NextResponse.json(predictiveData);
  } catch (error) {
    console.error('Predictive analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch predictive analytics' },
      { status: 500 }
    );
  }
}

async function generatePredictiveAnalytics(userId: string, startDate: Date, endDate: Date) {
  // Get comprehensive user data for analysis
  const [
    analyticsData,
    studentData,
    projectData,
    taskData,
    submissionData,
    engagementData
  ] = await Promise.all([
    getAnalyticsData(userId, startDate, endDate),
    getStudentData(userId),
    getProjectData(userId),
    getTaskData(userId),
    getSubmissionData(userId, startDate, endDate),
    getEngagementData(userId, startDate, endDate)
  ]);

  // Generate risk assessment
  const riskAssessment = generateRiskAssessment(
    analyticsData,
    studentData,
    projectData,
    taskData,
    submissionData
  );

  // Generate performance prediction
  const performancePrediction = generatePerformancePrediction(
    studentData,
    projectData,
    taskData,
    submissionData,
    analyticsData
  );

  // Generate intervention recommendations
  const interventionRecommendations = generateInterventionRecommendations(
    riskAssessment,
    performancePrediction,
    analyticsData,
    engagementData
  );

  // Generate engagement forecast
  const engagementForecast = generateEngagementForecast(
    analyticsData,
    engagementData
  );

  // Generate learning path optimization
  const learningPathOptimization = generateLearningPathOptimization(
    studentData,
    projectData,
    taskData,
    analyticsData
  );

  return {
    riskAssessment,
    performancePrediction,
    interventionRecommendations,
    engagementForecast,
    learningPathOptimization
  };
}

async function getAnalyticsData(userId: string, startDate: Date, endDate: Date) {
  return await prisma.analytics.findMany({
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
}

async function getStudentData(userId: string) {
  return await prisma.student.findUnique({
    where: { userId },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          createdAt: true,
          lastLoginAt: true
        }
      },
      projects: {
        include: {
          tasks: true,
          submissions: true
        }
      }
    }
  });
}

async function getProjectData(userId: string) {
  return await prisma.project.findMany({
    where: {
      student: {
        userId
      }
    },
    include: {
      tasks: {
        select: {
          status: true,
          priority: true,
          dueDate: true,
          completedAt: true,
          estimatedHours: true,
          actualHours: true,
          createdAt: true
        }
      },
      submissions: {
        select: {
          status: true,
          submittedAt: true,
          grade: true,
          maxGrade: true,
          createdAt: true
        }
      }
    }
  });
}

async function getTaskData(userId: string) {
  return await prisma.task.findMany({
    where: {
      project: {
        student: {
          userId
        }
      }
    },
    select: {
      status: true,
      priority: true,
      dueDate: true,
      completedAt: true,
      estimatedHours: true,
      actualHours: true,
      createdAt: true,
      updatedAt: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
}

async function getSubmissionData(userId: string, startDate: Date, endDate: Date) {
  return await prisma.submission.findMany({
    where: {
      student: {
        userId
      },
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    },
    select: {
      status: true,
      submittedAt: true,
      grade: true,
      maxGrade: true,
      createdAt: true
    },
    orderBy: {
      createdAt: 'desc'
    }
  });
}

async function getEngagementData(userId: string, startDate: Date, endDate: Date) {
  const sessions = await prisma.analytics.groupBy({
    by: ['sessionId'],
    where: {
      userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      },
      sessionId: {
        not: null
      }
    },
    _count: {
      id: true
    },
    _min: {
      timestamp: true
    },
    _max: {
      timestamp: true
    }
  });

  return sessions.map(session => ({
    sessionId: session.sessionId,
    eventCount: session._count.id,
    startTime: session._min.timestamp,
    endTime: session._max.timestamp,
    duration: session._max.timestamp && session._min.timestamp 
      ? new Date(session._max.timestamp).getTime() - new Date(session._min.timestamp).getTime()
      : 0
  }));
}

function generateRiskAssessment(analyticsData: any[], studentData: any, projectData: any[], taskData: any[], submissionData: any[]) {
  const riskFactors = [];
  let totalRisk = 0;

  // Engagement risk
  const recentActivity = analyticsData.filter(a => 
    new Date(a.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;
  
  if (recentActivity < 10) {
    const engagementRisk = Math.max(0, 80 - (recentActivity * 8));
    riskFactors.push({
      factor: 'Low Recent Engagement',
      impact: engagementRisk,
      description: `Only ${recentActivity} activities in the past week`,
      severity: engagementRisk > 60 ? 'high' : engagementRisk > 30 ? 'medium' : 'low'
    });
    totalRisk += engagementRisk * 0.3;
  }

  // Task completion risk
  const overdueTasks = taskData.filter(task => 
    task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'COMPLETED'
  ).length;
  
  if (overdueTasks > 0) {
    const taskRisk = Math.min(100, overdueTasks * 25);
    riskFactors.push({
      factor: 'Overdue Tasks',
      impact: taskRisk,
      description: `${overdueTasks} tasks are past their due date`,
      severity: taskRisk > 60 ? 'high' : taskRisk > 30 ? 'medium' : 'low'
    });
    totalRisk += taskRisk * 0.4;
  }

  // Submission pattern risk
  const lateSubmissions = submissionData.filter(sub => 
    sub.submittedAt && sub.createdAt && 
    new Date(sub.submittedAt) > new Date(sub.createdAt.getTime() + 7 * 24 * 60 * 60 * 1000)
  ).length;
  
  if (lateSubmissions > 0 && submissionData.length > 0) {
    const submissionRisk = (lateSubmissions / submissionData.length) * 100;
    riskFactors.push({
      factor: 'Late Submission Pattern',
      impact: submissionRisk,
      description: `${Math.round(submissionRisk)}% of submissions were late`,
      severity: submissionRisk > 50 ? 'high' : submissionRisk > 25 ? 'medium' : 'low'
    });
    totalRisk += submissionRisk * 0.3;
  }

  // Grade trend risk
  const gradedSubmissions = submissionData.filter(sub => sub.grade !== null);
  if (gradedSubmissions.length >= 3) {
    const recentGrades = gradedSubmissions.slice(0, 3).map(sub => sub.grade || 0);
    const olderGrades = gradedSubmissions.slice(3, 6).map(sub => sub.grade || 0);
    
    if (olderGrades.length > 0) {
      const recentAvg = recentGrades.reduce((sum, grade) => sum + grade, 0) / recentGrades.length;
      const olderAvg = olderGrades.reduce((sum, grade) => sum + grade, 0) / olderGrades.length;
      
      if (recentAvg < olderAvg) {
        const gradeRisk = Math.min(100, (olderAvg - recentAvg) * 2);
        riskFactors.push({
          factor: 'Declining Grade Trend',
          impact: gradeRisk,
          description: `Recent grades are ${(olderAvg - recentAvg).toFixed(1)} points lower on average`,
          severity: gradeRisk > 40 ? 'high' : gradeRisk > 20 ? 'medium' : 'low'
        });
        totalRisk += gradeRisk * 0.25;
      }
    }
  }

  const overallRisk = Math.min(100, totalRisk);
  let riskLevel: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  
  if (overallRisk < 25) riskLevel = 'LOW';
  else if (overallRisk < 50) riskLevel = 'MEDIUM';
  else if (overallRisk < 75) riskLevel = 'HIGH';
  else riskLevel = 'CRITICAL';

  return {
    overallRisk: riskLevel,
    riskScore: Math.round(overallRisk),
    riskFactors
  };
}

function generatePerformancePrediction(studentData: any, projectData: any[], taskData: any[], submissionData: any[], analyticsData: any[]) {
  // Calculate predicted grade based on current performance
  const gradedSubmissions = submissionData.filter(sub => sub.grade !== null);
  const currentAverage = gradedSubmissions.length > 0 
    ? gradedSubmissions.reduce((sum, sub) => sum + (sub.grade || 0), 0) / gradedSubmissions.length
    : 75; // Default assumption

  // Adjust prediction based on recent trends
  let trendAdjustment = 0;
  let trendDirection: 'improving' | 'declining' | 'stable' = 'stable';
  
  if (gradedSubmissions.length >= 4) {
    const recent = gradedSubmissions.slice(0, 2).map(sub => sub.grade || 0);
    const older = gradedSubmissions.slice(2, 4).map(sub => sub.grade || 0);
    
    const recentAvg = recent.reduce((sum, grade) => sum + grade, 0) / recent.length;
    const olderAvg = older.reduce((sum, grade) => sum + grade, 0) / older.length;
    
    if (recentAvg > olderAvg + 2) {
      trendDirection = 'improving';
      trendAdjustment = Math.min(10, (recentAvg - olderAvg) * 0.5);
    } else if (recentAvg < olderAvg - 2) {
      trendDirection = 'declining';
      trendAdjustment = Math.max(-10, (recentAvg - olderAvg) * 0.5);
    }
  }

  const predictedGrade = Math.max(0, Math.min(100, currentAverage + trendAdjustment));
  
  // Calculate confidence based on data availability
  const confidence = Math.min(95, 
    (gradedSubmissions.length * 15) + 
    (analyticsData.length > 50 ? 20 : analyticsData.length * 0.4) +
    (taskData.length > 10 ? 15 : taskData.length * 1.5)
  );

  // Project completion prediction
  const activeTasks = taskData.filter(task => task.status !== 'COMPLETED').length;
  const completedTasks = taskData.filter(task => task.status === 'COMPLETED').length;
  const completionRate = taskData.length > 0 ? completedTasks / taskData.length : 0;
  
  // Estimate remaining time based on current pace
  const avgCompletionTime = completedTasks > 0 
    ? taskData.filter(task => task.completedAt)
        .reduce((sum, task) => {
          const timeToComplete = new Date(task.completedAt!).getTime() - new Date(task.createdAt).getTime();
          return sum + timeToComplete;
        }, 0) / completedTasks
    : 7 * 24 * 60 * 60 * 1000; // Default 7 days

  const projectedCompletion = new Date(Date.now() + (activeTasks * avgCompletionTime));

  // Milestone risk analysis
  const milestoneRisks = projectData.flatMap(project => 
    project.tasks
      .filter((task: any) => task.dueDate && task.status !== 'COMPLETED')
      .map((task: any) => {
        const daysUntilDue = Math.ceil((new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        const riskLevel = daysUntilDue < 3 ? 90 : daysUntilDue < 7 ? 60 : daysUntilDue < 14 ? 30 : 10;
        const predictedDelay = Math.max(0, Math.round((avgCompletionTime / (1000 * 60 * 60 * 24)) - daysUntilDue));
        
        return {
          milestone: `Task: ${task.title || 'Untitled'}`,
          riskLevel,
          dueDate: task.dueDate,
          predictedDelay
        };
      })
  ).slice(0, 5); // Top 5 at-risk milestones

  return {
    predictedGrade,
    confidence: Math.round(confidence),
    trendDirection,
    projectedCompletion: projectedCompletion.toISOString(),
    milestoneRisks
  };
}

function generateInterventionRecommendations(riskAssessment: any, performancePrediction: any, analyticsData: any[], engagementData: any[]) {
  const recommendations = [];

  // Immediate interventions for high-risk students
  if (riskAssessment.overallRisk === 'CRITICAL' || riskAssessment.overallRisk === 'HIGH') {
    recommendations.push({
      type: 'immediate',
      priority: 'high',
      title: 'Schedule Emergency Check-in',
      description: 'Immediate meeting with supervisor to address critical risk factors',
      expectedImpact: 75,
      timeToImplement: '24 hours',
      resources: ['Supervisor time', 'Meeting room/video call']
    });

    if (riskAssessment.riskFactors.some((f: any) => f.factor.includes('Overdue'))) {
      recommendations.push({
        type: 'immediate',
        priority: 'high',
        title: 'Task Triage and Prioritization',
        description: 'Reorganize overdue tasks by priority and create catch-up schedule',
        expectedImpact: 60,
        timeToImplement: '2-4 hours',
        resources: ['Task management tools', 'Calendar application']
      });
    }
  }

  // Short-term interventions
  if (performancePrediction.trendDirection === 'declining') {
    recommendations.push({
      type: 'short_term',
      priority: 'high',
      title: 'Performance Recovery Plan',
      description: 'Implement structured study schedule and progress tracking',
      expectedImpact: 50,
      timeToImplement: '1 week',
      resources: ['Study schedule template', 'Progress tracking tools']
    });
  }

  // Engagement-based interventions
  const recentEngagement = analyticsData.filter(a => 
    new Date(a.timestamp) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;

  if (recentEngagement < 15) {
    recommendations.push({
      type: 'short_term',
      priority: 'medium',
      title: 'Engagement Boost Activities',
      description: 'Introduce gamification elements and peer collaboration opportunities',
      expectedImpact: 40,
      timeToImplement: '3-5 days',
      resources: ['Peer network', 'Gamification tools', 'Social features']
    });
  }

  // Long-term strategic interventions
  recommendations.push({
    type: 'long_term',
    priority: 'medium',
    title: 'Learning Style Optimization',
    description: 'Adapt learning materials and methods to student\'s preferred learning style',
    expectedImpact: 35,
    timeToImplement: '2-3 weeks',
    resources: ['Learning style assessment', 'Adaptive content', 'Personalized resources']
  });

  if (performancePrediction.confidence < 70) {
    recommendations.push({
      type: 'long_term',
      priority: 'low',
      title: 'Data Collection Enhancement',
      description: 'Increase interaction tracking to improve prediction accuracy',
      expectedImpact: 25,
      timeToImplement: '1 month',
      resources: ['Enhanced analytics tools', 'User training']
    });
  }

  return recommendations;
}

function generateEngagementForecast(analyticsData: any[], engagementData: any[]) {
  // Calculate current engagement trends
  const dailyEngagement = new Map();
  const hourlyEngagement = new Map();
  
  analyticsData.forEach(event => {
    const date = new Date(event.timestamp);
    const day = date.toISOString().split('T')[0];
    const hour = date.getHours();
    const dayOfWeek = date.getDay();
    
    dailyEngagement.set(day, (dailyEngagement.get(day) || 0) + 1);
    hourlyEngagement.set(hour, (hourlyEngagement.get(hour) || 0) + 1);
  });

  // Simple trend analysis for next week/month predictions
  const recentDays = Array.from(dailyEngagement.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 7);
  
  const avgDailyEngagement = recentDays.length > 0 
    ? recentDays.reduce((sum, [, count]) => sum + count, 0) / recentDays.length
    : 10;

  // Predict next week (simple linear trend)
  const nextWeekPrediction = Math.max(0, Math.min(100, avgDailyEngagement * 7 / 2)); // Normalize to percentage
  const nextMonthPrediction = Math.max(0, Math.min(100, avgDailyEngagement * 30 / 8)); // Account for potential decline

  // Generate optimal schedule based on historical patterns
  const optimalSchedule = [];
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  
  for (let day = 0; day < 7; day++) {
    for (let hour = 8; hour < 22; hour += 2) { // Every 2 hours from 8 AM to 10 PM
      const dayEvents = analyticsData.filter(event => {
        const eventDate = new Date(event.timestamp);
        return eventDate.getDay() === day && eventDate.getHours() === hour;
      }).length;
      
      if (dayEvents > 0) {
        optimalSchedule.push({
          dayOfWeek: dayNames[day],
          hour,
          predictedProductivity: Math.min(100, dayEvents * 10)
        });
      }
    }
  }

  // Seasonal trends (simplified)
  const seasonalTrends = [
    { period: 'Morning (8-12)', predictedEngagement: 75, confidence: 80 },
    { period: 'Afternoon (12-17)', predictedEngagement: 85, confidence: 85 },
    { period: 'Evening (17-22)', predictedEngagement: 65, confidence: 70 }
  ];

  return {
    nextWeekPrediction: Math.round(nextWeekPrediction),
    nextMonthPrediction: Math.round(nextMonthPrediction),
    seasonalTrends,
    optimalSchedule: optimalSchedule.sort((a, b) => b.predictedProductivity - a.predictedProductivity).slice(0, 10)
  };
}

function generateLearningPathOptimization(studentData: any, projectData: any[], taskData: any[], analyticsData: any[]) {
  // Analyze current learning path
  const currentPath = ['Project Planning', 'Research', 'Development', 'Testing', 'Documentation', 'Presentation'];
  
  // Suggest optimized path based on student's strengths and weaknesses
  const completedTasks = taskData.filter(task => task.status === 'COMPLETED');
  const avgCompletionTime = completedTasks.length > 0 
    ? completedTasks.reduce((sum, task) => {
        if (task.completedAt && task.createdAt) {
          return sum + (new Date(task.completedAt).getTime() - new Date(task.createdAt).getTime());
        }
        return sum;
      }, 0) / completedTasks.length / (1000 * 60 * 60 * 24) // Convert to days
    : 7;

  // Calculate time estimates
  const remainingTasks = taskData.filter(task => task.status !== 'COMPLETED').length;
  const currentTimeEstimate = remainingTasks * avgCompletionTime / 7; // Convert to weeks
  
  // Optimized path (example optimization)
  const suggestedPath = ['Research', 'Project Planning', 'Development', 'Testing', 'Documentation', 'Presentation'];
  const optimizedTimeEstimate = currentTimeEstimate * 0.85; // 15% improvement
  
  // Skill gap analysis
  const skillGaps = [
    { skill: 'Research Methodology', currentLevel: 6, requiredLevel: 8, priority: 85 },
    { skill: 'Technical Implementation', currentLevel: 7, requiredLevel: 9, priority: 90 },
    { skill: 'Data Analysis', currentLevel: 5, requiredLevel: 8, priority: 75 },
    { skill: 'Academic Writing', currentLevel: 6, requiredLevel: 8, priority: 70 },
    { skill: 'Presentation Skills', currentLevel: 7, requiredLevel: 8, priority: 60 }
  ].filter(skill => skill.currentLevel < skill.requiredLevel);

  return {
    currentPath,
    suggestedPath,
    efficiencyGain: 15,
    timeToCompletion: {
      current: Math.round(currentTimeEstimate),
      optimized: Math.round(optimizedTimeEstimate),
      savings: Math.round(currentTimeEstimate - optimizedTimeEstimate)
    },
    skillGaps
  };
}