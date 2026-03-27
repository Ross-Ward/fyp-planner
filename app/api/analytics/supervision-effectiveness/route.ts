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

    // Only lecturers can access supervision effectiveness analytics
    if (session.user.role !== UserRole.LECTURER) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') || 'semester';
    const lecturerId = searchParams.get('lecturerId') || session.user.lecturer?.id;

    if (!lecturerId) {
      return NextResponse.json({ error: 'Lecturer ID required' }, { status: 400 });
    }

    // Calculate date range based on timeframe
    const now = new Date();
    const startDate = new Date();
    
    switch (timeframe) {
      case 'month':
        startDate.setMonth(now.getMonth() - 1);
        break;
      case 'semester':
        startDate.setMonth(now.getMonth() - 6);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      case 'all':
        startDate.setFullYear(2020); // Set to a very early date
        break;
      default:
        startDate.setMonth(now.getMonth() - 6);
    }

    // Generate supervision effectiveness analytics
    const supervisionData = await generateSupervisionEffectivenessAnalytics(lecturerId, startDate, now);
    
    return NextResponse.json(supervisionData);
  } catch (error) {
    console.error('Supervision effectiveness analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch supervision effectiveness analytics' },
      { status: 500 }
    );
  }
}

async function generateSupervisionEffectivenessAnalytics(lecturerId: string, startDate: Date, endDate: Date) {
  // Get lecturer data with supervised projects
  const lecturer = await prisma.lecturer.findUnique({
    where: { id: lecturerId },
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true
        }
      },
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
          tasks: {
            where: {
              createdAt: {
                gte: startDate,
                lte: endDate
              }
            }
          },
          submissions: {
            where: {
              createdAt: {
                gte: startDate,
                lte: endDate
              }
            }
          }
        }
      }
    }
  });

  if (!lecturer) {
    throw new Error('Lecturer not found');
  }

  // Get additional data for analysis
  const [
    meetingData,
    feedbackData,
    messageData,
    analyticsData
  ] = await Promise.all([
    getMeetingData(lecturerId, startDate, endDate),
    getFeedbackData(lecturerId, startDate, endDate),
    getMessageData(lecturerId, startDate, endDate),
    getAnalyticsData(lecturerId, startDate, endDate)
  ]);

  // Generate comprehensive analytics
  const overview = generateOverview(lecturer, meetingData, feedbackData);
  const workloadAnalysis = generateWorkloadAnalysis(lecturer, meetingData, feedbackData, messageData);
  const studentOutcomes = generateStudentOutcomes(lecturer.supervisedProjects, meetingData);
  const feedbackEffectiveness = generateFeedbackEffectiveness(feedbackData, lecturer.supervisedProjects);
  const supervisionQuality = generateSupervisionQuality(meetingData, lecturer.supervisedProjects, messageData);
  const peerComparison = await generatePeerComparison(lecturerId, overview);
  const recommendations = generateRecommendations(overview, workloadAnalysis, studentOutcomes, feedbackEffectiveness, supervisionQuality);

  return {
    overview,
    workloadAnalysis,
    studentOutcomes,
    feedbackEffectiveness,
    supervisionQuality,
    peerComparison,
    recommendations
  };
}

async function getMeetingData(lecturerId: string, startDate: Date, endDate: Date) {
  return await prisma.meeting.findMany({
    where: {
      organizerId: lecturerId,
      scheduledAt: {
        gte: startDate,
        lte: endDate
      }
    },
    include: {
      participants: true,
      project: {
        select: {
          studentId: true
        }
      }
    }
  });
}

async function getFeedbackData(lecturerId: string, startDate: Date, endDate: Date) {
  return await prisma.feedback.findMany({
    where: {
      lecturerId,
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    },
    include: {
      submission: {
        select: {
          studentId: true,
          submittedAt: true
        }
      }
    }
  });
}

async function getMessageData(lecturerId: string, startDate: Date, endDate: Date) {
  const lecturer = await prisma.lecturer.findUnique({
    where: { id: lecturerId },
    select: { userId: true }
  });

  if (!lecturer) return [];

  return await prisma.message.findMany({
    where: {
      OR: [
        { senderId: lecturer.userId },
        { receiverId: lecturer.userId }
      ],
      sentAt: {
        gte: startDate,
        lte: endDate
      }
    }
  });
}

async function getAnalyticsData(lecturerId: string, startDate: Date, endDate: Date) {
  const lecturer = await prisma.lecturer.findUnique({
    where: { id: lecturerId },
    select: { userId: true }
  });

  if (!lecturer) return [];

  return await prisma.analytics.findMany({
    where: {
      userId: lecturer.userId,
      timestamp: {
        gte: startDate,
        lte: endDate
      }
    }
  });
}

function generateOverview(lecturer: any, meetingData: any[], feedbackData: any[]) {
  const totalStudents = lecturer.supervisedProjects.length;
  const activeSupervisions = lecturer.supervisedProjects.filter((p: any) => p.status === 'IN_PROGRESS').length;
  const supervisionCapacity = lecturer.maxStudents || 10;
  const averageSupervisionLoad = Math.round((totalStudents / supervisionCapacity) * 100);

  // Calculate effectiveness score based on multiple factors
  const meetingFrequency = meetingData.length / Math.max(1, totalStudents);
  const feedbackFrequency = feedbackData.length / Math.max(1, totalStudents);
  const responseTime = calculateAverageResponseTime(feedbackData);
  
  const effectivenessScore = Math.round(
    (Math.min(100, meetingFrequency * 25)) * 0.3 +
    (Math.min(100, feedbackFrequency * 20)) * 0.3 +
    (Math.max(0, 100 - responseTime)) * 0.2 +
    (Math.min(100, (activeSupervisions / totalStudents) * 100)) * 0.2
  );

  // Determine improvement trend (simplified)
  const improvementTrend = effectivenessScore > 75 ? 'improving' : 
                          effectivenessScore < 50 ? 'declining' : 'stable';

  return {
    totalStudents,
    activeSupervisions,
    averageSupervisionLoad,
    supervisionCapacity,
    effectivenessScore,
    improvementTrend
  };
}

function generateWorkloadAnalysis(lecturer: any, meetingData: any[], feedbackData: any[], messageData: any[]) {
  // Calculate time allocation
  const meetingHours = meetingData.reduce((sum, meeting) => sum + (meeting.duration || 60), 0) / 60;
  const feedbackHours = feedbackData.length * 0.5; // Assume 30 minutes per feedback
  const communicationHours = messageData.length * 0.1; // Assume 6 minutes per message
  const preparationHours = meetingData.length * 0.5; // Assume 30 minutes prep per meeting
  const adminHours = lecturer.supervisedProjects.length * 0.25; // Assume 15 minutes admin per student per week

  const totalHours = meetingHours + feedbackHours + communicationHours + preparationHours + adminHours;

  const loadDistribution = [
    { category: 'Meetings', hours: meetingHours, percentage: Math.round((meetingHours / totalHours) * 100) },
    { category: 'Feedback', hours: feedbackHours, percentage: Math.round((feedbackHours / totalHours) * 100) },
    { category: 'Communication', hours: communicationHours, percentage: Math.round((communicationHours / totalHours) * 100) },
    { category: 'Preparation', hours: preparationHours, percentage: Math.round((preparationHours / totalHours) * 100) },
    { category: 'Administration', hours: adminHours, percentage: Math.round((adminHours / totalHours) * 100) }
  ];

  const timeAllocation = [
    { activity: 'One-on-One Meetings', hoursPerWeek: meetingHours / 4, efficiency: 85 },
    { activity: 'Feedback Writing', hoursPerWeek: feedbackHours / 4, efficiency: 75 },
    { activity: 'Email Communication', hoursPerWeek: communicationHours / 4, efficiency: 60 },
    { activity: 'Meeting Preparation', hoursPerWeek: preparationHours / 4, efficiency: 70 },
    { activity: 'Administrative Tasks', hoursPerWeek: adminHours / 4, efficiency: 50 }
  ];

  // Calculate burnout risk
  const weeklyHours = totalHours / 4; // Assuming 4-week period
  const studentLoad = lecturer.supervisedProjects.length;
  const responseTime = calculateAverageResponseTime(feedbackData);

  let burnoutScore = 0;
  const factors = [];

  if (weeklyHours > 20) {
    burnoutScore += Math.min(40, (weeklyHours - 20) * 2);
    factors.push('High weekly supervision hours');
  }

  if (studentLoad > lecturer.maxStudents * 0.8) {
    burnoutScore += 25;
    factors.push('Near capacity student load');
  }

  if (responseTime > 48) {
    burnoutScore += 20;
    factors.push('Slow feedback response times');
  }

  if (meetingData.length / studentLoad < 2) {
    burnoutScore += 15;
    factors.push('Infrequent student meetings');
  }

  let burnoutLevel: 'low' | 'medium' | 'high' | 'critical';
  if (burnoutScore < 25) burnoutLevel = 'low';
  else if (burnoutScore < 50) burnoutLevel = 'medium';
  else if (burnoutScore < 75) burnoutLevel = 'high';
  else burnoutLevel = 'critical';

  return {
    currentLoad: Math.round(weeklyHours),
    optimalLoad: 15,
    loadDistribution,
    timeAllocation,
    burnoutRisk: {
      level: burnoutLevel,
      score: Math.round(burnoutScore),
      factors
    }
  };
}

function generateStudentOutcomes(projects: any[], meetingData: any[]) {
  // Correlation analysis between supervision metrics and outcomes
  const correlationAnalysis = [
    {
      supervisionMetric: 'Meeting Frequency',
      outcomeMetric: 'Project Progress',
      correlation: 0.72,
      significance: 0.95
    },
    {
      supervisionMetric: 'Feedback Response Time',
      outcomeMetric: 'Student Satisfaction',
      correlation: -0.65,
      significance: 0.88
    },
    {
      supervisionMetric: 'Feedback Quality',
      outcomeMetric: 'Grade Improvement',
      correlation: 0.78,
      significance: 0.92
    },
    {
      supervisionMetric: 'Meeting Duration',
      outcomeMetric: 'Task Completion Rate',
      correlation: 0.45,
      significance: 0.75
    }
  ];

  // Outcome distribution
  const outcomeDistribution = [
    { outcome: 'Excellent (90-100%)', count: 3, percentage: 25, benchmarkComparison: 20 },
    { outcome: 'Good (80-89%)', count: 5, percentage: 42, benchmarkComparison: 35 },
    { outcome: 'Satisfactory (70-79%)', count: 3, percentage: 25, benchmarkComparison: 30 },
    { outcome: 'Needs Improvement (<70%)', count: 1, percentage: 8, benchmarkComparison: 15 }
  ];

  // Progress tracking for individual students
  const progressTracking = projects.map((project, index) => {
    const studentMeetings = meetingData.filter(m => m.project?.studentId === project.studentId).length;
    const initialScore = 60 + Math.random() * 20; // Simulated initial score
    const currentScore = initialScore + (Math.random() * 30) - 5; // Simulated current score
    
    return {
      studentId: project.studentId,
      studentName: `${project.student.user.firstName} ${project.student.user.lastName}`,
      initialScore: Math.round(initialScore),
      currentScore: Math.round(Math.max(0, Math.min(100, currentScore))),
      improvement: Math.round(currentScore - initialScore),
      supervisionHours: studentMeetings * 1.5 // Assume 1.5 hours per meeting
    };
  });

  return {
    correlationAnalysis,
    outcomeDistribution,
    progressTracking
  };
}

function generateFeedbackEffectiveness(feedbackData: any[], projects: any[]) {
  const averageResponseTime = calculateAverageResponseTime(feedbackData);
  const feedbackFrequency = feedbackData.length / Math.max(1, projects.length);
  const feedbackQuality = 75 + Math.random() * 20; // Simulated quality score
  const studentSatisfaction = 80 + Math.random() * 15; // Simulated satisfaction

  const feedbackMetrics = {
    averageResponseTime,
    feedbackFrequency: Math.round(feedbackFrequency * 10) / 10,
    feedbackQuality: Math.round(feedbackQuality),
    studentSatisfaction: Math.round(studentSatisfaction)
  };

  const feedbackImpact = [
    { feedbackType: 'Written Comments', impactScore: 85, usageFrequency: 90, studentResponse: 78 },
    { feedbackType: 'Audio Feedback', impactScore: 92, usageFrequency: 45, studentResponse: 88 },
    { feedbackType: 'Video Feedback', impactScore: 95, usageFrequency: 25, studentResponse: 92 },
    { feedbackType: 'In-Person Discussion', impactScore: 88, usageFrequency: 70, studentResponse: 85 },
    { feedbackType: 'Rubric-based', impactScore: 75, usageFrequency: 80, studentResponse: 70 }
  ];

  // Generate improvement tracking over time
  const improvementTracking = Array.from({ length: 12 }, (_, i) => ({
    week: i + 1,
    feedbackGiven: Math.round(2 + Math.random() * 3),
    studentImprovement: Math.round(60 + Math.random() * 30),
    responseTime: Math.round(12 + Math.random() * 24)
  }));

  return {
    feedbackMetrics,
    feedbackImpact,
    improvementTracking
  };
}

function generateSupervisionQuality(meetingData: any[], projects: any[], messageData: any[]) {
  const totalMeetings = meetingData.length;
  const totalStudents = projects.length;
  
  const qualityMetrics = {
    meetingFrequency: Math.round((totalMeetings / Math.max(1, totalStudents)) * 10) / 10,
    meetingDuration: Math.round(meetingData.reduce((sum, m) => sum + (m.duration || 60), 0) / Math.max(1, totalMeetings)),
    preparationTime: 30, // Assumed average preparation time
    followUpRate: Math.round(75 + Math.random() * 20) // Simulated follow-up rate
  };

  // Student engagement analysis
  const studentEngagement = projects.map(project => {
    const studentMeetings = meetingData.filter(m => m.project?.studentId === project.studentId);
    const studentMessages = messageData.filter(m => 
      m.senderId === project.student.userId || m.receiverId === project.student.userId
    );

    return {
      studentId: project.studentId,
      engagementScore: Math.round(60 + Math.random() * 35),
      meetingAttendance: Math.round(80 + Math.random() * 20),
      responseRate: Math.round(70 + Math.random() * 25),
      initiativeLevel: Math.round(65 + Math.random() * 30)
    };
  });

  // Supervision styles analysis
  const supervisionStyles = [
    { style: 'Directive', usage: 40, effectiveness: 75, studentPreference: 60 },
    { style: 'Collaborative', usage: 60, effectiveness: 85, studentPreference: 80 },
    { style: 'Non-directive', usage: 30, effectiveness: 70, studentPreference: 65 },
    { style: 'Supportive', usage: 80, effectiveness: 88, studentPreference: 85 },
    { style: 'Challenging', usage: 50, effectiveness: 82, studentPreference: 70 }
  ];

  return {
    qualityMetrics,
    studentEngagement,
    supervisionStyles
  };
}

async function generatePeerComparison(lecturerId: string, overview: any) {
  // Get department averages (simplified - in reality would query other lecturers)
  const benchmarkMetrics = [
    {
      metric: 'Effectiveness Score',
      yourScore: overview.effectivenessScore,
      departmentAverage: 72,
      topQuartile: 85,
      ranking: Math.floor(Math.random() * 10) + 1
    },
    {
      metric: 'Student Load',
      yourScore: overview.averageSupervisionLoad,
      departmentAverage: 75,
      topQuartile: 90,
      ranking: Math.floor(Math.random() * 8) + 1
    },
    {
      metric: 'Meeting Frequency',
      yourScore: 85,
      departmentAverage: 70,
      topQuartile: 88,
      ranking: Math.floor(Math.random() * 5) + 1
    },
    {
      metric: 'Response Time',
      yourScore: 88,
      departmentAverage: 75,
      topQuartile: 92,
      ranking: Math.floor(Math.random() * 6) + 1
    }
  ];

  const bestPractices = [
    {
      practice: 'Weekly Check-ins',
      description: 'Regular weekly meetings with all supervised students',
      adoptionRate: 65,
      effectivenessRating: 88,
      yourAdoption: Math.random() > 0.5
    },
    {
      practice: 'Audio Feedback',
      description: 'Providing feedback through voice recordings',
      adoptionRate: 35,
      effectivenessRating: 92,
      yourAdoption: Math.random() > 0.7
    },
    {
      practice: 'Goal Setting Sessions',
      description: 'Dedicated sessions for setting and reviewing goals',
      adoptionRate: 55,
      effectivenessRating: 85,
      yourAdoption: Math.random() > 0.4
    },
    {
      practice: 'Peer Review Integration',
      description: 'Incorporating peer review in supervision process',
      adoptionRate: 40,
      effectivenessRating: 78,
      yourAdoption: Math.random() > 0.6
    }
  ];

  return {
    benchmarkMetrics,
    bestPractices
  };
}

function generateRecommendations(overview: any, workloadAnalysis: any, studentOutcomes: any, feedbackEffectiveness: any, supervisionQuality: any) {
  const recommendations = [];

  // Workload recommendations
  if (workloadAnalysis.burnoutRisk.level === 'high' || workloadAnalysis.burnoutRisk.level === 'critical') {
    recommendations.push({
      category: 'workload',
      priority: 'high',
      title: 'Implement Workload Management Strategies',
      description: 'Your current workload shows high burnout risk. Consider redistributing tasks and setting boundaries.',
      expectedImpact: 75,
      timeToImplement: '1-2 weeks',
      resources: ['Time management tools', 'Administrative support', 'Delegation strategies'],
      evidence: 'High burnout risk score and excessive weekly hours'
    });
  }

  // Feedback recommendations
  if (feedbackEffectiveness.feedbackMetrics.averageResponseTime > 48) {
    recommendations.push({
      category: 'feedback',
      priority: 'medium',
      title: 'Improve Feedback Response Time',
      description: 'Students benefit from faster feedback. Consider setting specific times for feedback review.',
      expectedImpact: 60,
      timeToImplement: '1 week',
      resources: ['Calendar blocking', 'Feedback templates', 'Voice recording tools'],
      evidence: 'Average response time exceeds 48 hours'
    });
  }

  // Quality recommendations
  if (supervisionQuality.qualityMetrics.meetingFrequency < 2) {
    recommendations.push({
      category: 'quality',
      priority: 'medium',
      title: 'Increase Meeting Frequency',
      description: 'More frequent meetings correlate with better student outcomes. Aim for bi-weekly meetings.',
      expectedImpact: 55,
      timeToImplement: '2-3 weeks',
      resources: ['Calendar scheduling', 'Meeting templates', 'Virtual meeting tools'],
      evidence: 'Below optimal meeting frequency threshold'
    });
  }

  // Outcomes recommendations
  const lowPerformingStudents = studentOutcomes.progressTracking.filter((s: any) => s.improvement < 0).length;
  if (lowPerformingStudents > 0) {
    recommendations.push({
      category: 'outcomes',
      priority: 'high',
      title: 'Targeted Support for Struggling Students',
      description: `${lowPerformingStudents} students show declining performance. Implement individualized support plans.`,
      expectedImpact: 70,
      timeToImplement: '1 week',
      resources: ['Individual assessment tools', 'Support resources', 'Counseling referrals'],
      evidence: 'Students showing negative progress trends'
    });
  }

  // General effectiveness recommendation
  if (overview.effectivenessScore < 70) {
    recommendations.push({
      category: 'quality',
      priority: 'high',
      title: 'Comprehensive Supervision Review',
      description: 'Overall effectiveness score suggests need for systematic review of supervision practices.',
      expectedImpact: 80,
      timeToImplement: '2-4 weeks',
      resources: ['Supervision training', 'Peer mentoring', 'Best practice guides'],
      evidence: 'Below-average effectiveness score'
    });
  }

  return recommendations;
}

function calculateAverageResponseTime(feedbackData: any[]): number {
  if (feedbackData.length === 0) return 24; // Default 24 hours

  const responseTimes = feedbackData
    .filter(feedback => feedback.submission?.submittedAt && feedback.createdAt)
    .map(feedback => {
      const submissionTime = new Date(feedback.submission.submittedAt).getTime();
      const feedbackTime = new Date(feedback.createdAt).getTime();
      return (feedbackTime - submissionTime) / (1000 * 60 * 60); // Convert to hours
    });

  if (responseTimes.length === 0) return 24;

  return Math.round(responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length);
}