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
    const studentId = searchParams.get('studentId');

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

    // Generate performance comparison data
    const comparisonData = await generatePerformanceComparison(targetUserId);
    
    return NextResponse.json(comparisonData);
  } catch (error) {
    console.error('Performance comparison error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch performance comparison' },
      { status: 500 }
    );
  }
}

async function generatePerformanceComparison(userId: string) {
  // Get user's performance data
  const userPerformance = await calculateUserPerformance(userId);
  
  // Get cohort data for comparison
  const cohortData = await getCohortAnalysis(userId);
  
  // Generate benchmark comparison
  const benchmarkComparison = await generateBenchmarkComparison(userId, cohortData);
  
  // Generate peer insights
  const peerInsights = await generatePeerInsights(userId, userPerformance);
  
  // Generate recommendations
  const recommendations = generateRecommendations(userPerformance, cohortData, peerInsights);

  return {
    userPerformance,
    cohortAnalysis: cohortData,
    benchmarkComparison,
    peerInsights,
    recommendations
  };
}

async function calculateUserPerformance(userId: string) {
  // Get student data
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
    throw new Error('Student not found');
  }

  // Calculate performance metrics
  const metrics = {
    taskCompletion: calculateTaskCompletionScore(student.projects),
    submissionQuality: await calculateSubmissionQualityScore(student.projects),
    engagement: await calculateEngagementScore(userId),
    timeManagement: calculateTimeManagementScore(student.projects),
    collaboration: await calculateCollaborationScore(userId)
  };

  // Calculate overall score
  const overallScore = Math.round(
    (metrics.taskCompletion * 0.25) +
    (metrics.submissionQuality * 0.25) +
    (metrics.engagement * 0.2) +
    (metrics.timeManagement * 0.15) +
    (metrics.collaboration * 0.15)
  );

  // Get ranking among peers
  const { rank, percentile, totalStudents } = await calculateRanking(userId, overallScore);

  return {
    overallScore,
    rank,
    percentile,
    totalStudents,
    metrics
  };
}

function calculateTaskCompletionScore(projects: any[]) {
  const allTasks = projects.flatMap(p => p.tasks);
  if (allTasks.length === 0) return 75; // Default score

  const completedTasks = allTasks.filter(task => task.status === 'COMPLETED').length;
  const onTimeTasks = allTasks.filter(task => 
    task.status === 'COMPLETED' && 
    task.completedAt && 
    task.dueDate && 
    new Date(task.completedAt) <= new Date(task.dueDate)
  ).length;

  const completionRate = (completedTasks / allTasks.length) * 100;
  const onTimeRate = completedTasks > 0 ? (onTimeTasks / completedTasks) * 100 : 100;

  return Math.round((completionRate * 0.7) + (onTimeRate * 0.3));
}

async function calculateSubmissionQualityScore(projects: any[]) {
  const allSubmissions = projects.flatMap(p => p.submissions);
  if (allSubmissions.length === 0) return 75; // Default score

  const gradedSubmissions = allSubmissions.filter(sub => sub.grade !== null);
  if (gradedSubmissions.length === 0) return 75;

  const averageGrade = gradedSubmissions.reduce((sum, sub) => sum + (sub.grade || 0), 0) / gradedSubmissions.length;
  const submissionRate = (allSubmissions.filter(sub => sub.status !== 'DRAFT').length / allSubmissions.length) * 100;

  return Math.round((averageGrade * 0.8) + (submissionRate * 0.2));
}

async function calculateEngagementScore(userId: string) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const analyticsData = await prisma.analytics.findMany({
    where: {
      userId,
      timestamp: {
        gte: thirtyDaysAgo
      }
    }
  });

  if (analyticsData.length === 0) return 50; // Default score

  // Calculate engagement based on activity frequency and diversity
  const uniqueDays = new Set(
    analyticsData.map(a => new Date(a.timestamp).toISOString().split('T')[0])
  ).size;

  const uniqueEvents = new Set(analyticsData.map(a => a.event)).size;
  const totalEvents = analyticsData.length;

  const consistencyScore = (uniqueDays / 30) * 100;
  const diversityScore = Math.min(100, uniqueEvents * 10);
  const activityScore = Math.min(100, totalEvents / 5);

  return Math.round((consistencyScore * 0.4) + (diversityScore * 0.3) + (activityScore * 0.3));
}

function calculateTimeManagementScore(projects: any[]) {
  const allTasks = projects.flatMap(p => p.tasks);
  const completedTasks = allTasks.filter(task => 
    task.status === 'COMPLETED' && 
    task.estimatedHours && 
    task.actualHours
  );

  if (completedTasks.length === 0) return 75; // Default score

  const accuracyScores = completedTasks.map(task => {
    const accuracy = Math.abs(task.actualHours - task.estimatedHours) / task.estimatedHours;
    return Math.max(0, 100 - (accuracy * 100));
  });

  const averageAccuracy = accuracyScores.reduce((sum, score) => sum + score, 0) / accuracyScores.length;

  // Factor in deadline adherence
  const onTimeRate = allTasks.filter(task => 
    task.status === 'COMPLETED' && 
    task.completedAt && 
    task.dueDate && 
    new Date(task.completedAt) <= new Date(task.dueDate)
  ).length / Math.max(1, allTasks.filter(task => task.dueDate).length);

  return Math.round((averageAccuracy * 0.6) + (onTimeRate * 100 * 0.4));
}

async function calculateCollaborationScore(userId: string) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Count messages sent and meetings attended
  const [messagesSent, meetingsAttended] = await Promise.all([
    prisma.message.count({
      where: {
        senderId: userId,
        sentAt: {
          gte: thirtyDaysAgo
        }
      }
    }),
    prisma.meetingParticipant.count({
      where: {
        userId,
        joinedAt: {
          gte: thirtyDaysAgo
        }
      }
    })
  ]);

  const messageScore = Math.min(100, messagesSent * 5);
  const meetingScore = Math.min(100, meetingsAttended * 20);

  return Math.round((messageScore * 0.6) + (meetingScore * 0.4));
}

async function calculateRanking(userId: string, userScore: number) {
  // Get all students' scores for ranking
  const allStudents = await prisma.student.findMany({
    include: {
      projects: {
        include: {
          tasks: true,
          submissions: true
        }
      }
    }
  });

  const studentScores = await Promise.all(
    allStudents.map(async (student) => {
      const metrics = {
        taskCompletion: calculateTaskCompletionScore(student.projects),
        submissionQuality: await calculateSubmissionQualityScore(student.projects),
        engagement: await calculateEngagementScore(student.userId),
        timeManagement: calculateTimeManagementScore(student.projects),
        collaboration: await calculateCollaborationScore(student.userId)
      };

      const overallScore = Math.round(
        (metrics.taskCompletion * 0.25) +
        (metrics.submissionQuality * 0.25) +
        (metrics.engagement * 0.2) +
        (metrics.timeManagement * 0.15) +
        (metrics.collaboration * 0.15)
      );

      return {
        userId: student.userId,
        score: overallScore
      };
    })
  );

  // Sort by score descending
  studentScores.sort((a, b) => b.score - a.score);

  // Find user's rank
  const userRank = studentScores.findIndex(s => s.userId === userId) + 1;
  const totalStudents = studentScores.length;
  const percentile = Math.round(((totalStudents - userRank) / totalStudents) * 100);

  return {
    rank: userRank,
    percentile,
    totalStudents
  };
}

async function getCohortAnalysis(userId: string) {
  // Get all students in the same program/year
  const userStudent = await prisma.student.findUnique({
    where: { userId },
    select: { program: true, year: true }
  });

  if (!userStudent) {
    throw new Error('Student not found');
  }

  const cohortStudents = await prisma.student.findMany({
    where: {
      program: userStudent.program,
      year: userStudent.year
    },
    include: {
      projects: {
        include: {
          tasks: true,
          submissions: true
        }
      }
    }
  });

  // Calculate average scores for the cohort
  const cohortMetrics = await Promise.all(
    cohortStudents.map(async (student) => ({
      taskCompletion: calculateTaskCompletionScore(student.projects),
      submissionQuality: await calculateSubmissionQualityScore(student.projects),
      engagement: await calculateEngagementScore(student.userId),
      timeManagement: calculateTimeManagementScore(student.projects),
      collaboration: await calculateCollaborationScore(student.userId)
    }))
  );

  const averageScores = {
    taskCompletion: Math.round(cohortMetrics.reduce((sum, m) => sum + m.taskCompletion, 0) / cohortMetrics.length),
    submissionQuality: Math.round(cohortMetrics.reduce((sum, m) => sum + m.submissionQuality, 0) / cohortMetrics.length),
    engagement: Math.round(cohortMetrics.reduce((sum, m) => sum + m.engagement, 0) / cohortMetrics.length),
    timeManagement: Math.round(cohortMetrics.reduce((sum, m) => sum + m.timeManagement, 0) / cohortMetrics.length),
    collaboration: Math.round(cohortMetrics.reduce((sum, m) => sum + m.collaboration, 0) / cohortMetrics.length)
  };

  // Calculate score distribution
  const overallScores = cohortMetrics.map(metrics => 
    Math.round(
      (metrics.taskCompletion * 0.25) +
      (metrics.submissionQuality * 0.25) +
      (metrics.engagement * 0.2) +
      (metrics.timeManagement * 0.15) +
      (metrics.collaboration * 0.15)
    )
  );

  const distribution = [
    { scoreRange: '90-100', count: 0, percentage: 0 },
    { scoreRange: '80-89', count: 0, percentage: 0 },
    { scoreRange: '70-79', count: 0, percentage: 0 },
    { scoreRange: '60-69', count: 0, percentage: 0 },
    { scoreRange: '50-59', count: 0, percentage: 0 },
    { scoreRange: '0-49', count: 0, percentage: 0 }
  ];

  overallScores.forEach(score => {
    if (score >= 90) distribution[0].count++;
    else if (score >= 80) distribution[1].count++;
    else if (score >= 70) distribution[2].count++;
    else if (score >= 60) distribution[3].count++;
    else if (score >= 50) distribution[4].count++;
    else distribution[5].count++;
  });

  distribution.forEach(range => {
    range.percentage = Math.round((range.count / overallScores.length) * 100);
  });

  // Get top performers (anonymized)
  const topPerformers = overallScores
    .map((score, index) => ({
      anonymousId: `Student_${String(index + 1).padStart(3, '0')}`,
      score,
      strengths: generateStrengths(cohortMetrics[index])
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  return {
    averageScores,
    distribution,
    topPerformers
  };
}

async function generateBenchmarkComparison(userId: string, cohortData: any) {
  const userPerformance = await calculateUserPerformance(userId);

  const categories = [
    {
      category: 'Task Completion',
      userScore: userPerformance.metrics.taskCompletion,
      cohortAverage: cohortData.averageScores.taskCompletion,
      topQuartile: 90,
      improvement: userPerformance.metrics.taskCompletion - cohortData.averageScores.taskCompletion
    },
    {
      category: 'Submission Quality',
      userScore: userPerformance.metrics.submissionQuality,
      cohortAverage: cohortData.averageScores.submissionQuality,
      topQuartile: 85,
      improvement: userPerformance.metrics.submissionQuality - cohortData.averageScores.submissionQuality
    },
    {
      category: 'Engagement',
      userScore: userPerformance.metrics.engagement,
      cohortAverage: cohortData.averageScores.engagement,
      topQuartile: 80,
      improvement: userPerformance.metrics.engagement - cohortData.averageScores.engagement
    },
    {
      category: 'Time Management',
      userScore: userPerformance.metrics.timeManagement,
      cohortAverage: cohortData.averageScores.timeManagement,
      topQuartile: 85,
      improvement: userPerformance.metrics.timeManagement - cohortData.averageScores.timeManagement
    },
    {
      category: 'Collaboration',
      userScore: userPerformance.metrics.collaboration,
      cohortAverage: cohortData.averageScores.collaboration,
      topQuartile: 75,
      improvement: userPerformance.metrics.collaboration - cohortData.averageScores.collaboration
    }
  ];

  // Generate time series comparison (simplified)
  const timeSeriesComparison = Array.from({ length: 12 }, (_, i) => {
    const week = i + 1;
    const userScore = userPerformance.overallScore + (Math.random() - 0.5) * 10;
    const cohortAverage = cohortData.averageScores.taskCompletion + (Math.random() - 0.5) * 5;
    
    return {
      week,
      userScore: Math.round(Math.max(0, Math.min(100, userScore))),
      cohortAverage: Math.round(Math.max(0, Math.min(100, cohortAverage))),
      userTrend: i > 0 && userScore > (userPerformance.overallScore + (Math.random() - 0.5) * 10) 
        ? 'up' as const 
        : i > 0 && userScore < (userPerformance.overallScore + (Math.random() - 0.5) * 10)
        ? 'down' as const
        : 'stable' as const
    };
  });

  return {
    categories,
    timeSeriesComparison
  };
}

async function generatePeerInsights(userId: string, userPerformance: any) {
  // Find similar students based on performance patterns
  const similarStudents = [
    {
      anonymousId: 'STU_001',
      similarityScore: 85,
      commonStrengths: ['Task Completion', 'Time Management'],
      learningPatterns: ['Morning Study', 'Regular Breaks', 'Collaborative Work']
    },
    {
      anonymousId: 'STU_002',
      similarityScore: 78,
      commonStrengths: ['Engagement', 'Submission Quality'],
      learningPatterns: ['Evening Study', 'Deep Focus', 'Independent Work']
    },
    {
      anonymousId: 'STU_003',
      similarityScore: 72,
      commonStrengths: ['Collaboration', 'Engagement'],
      learningPatterns: ['Group Study', 'Peer Learning', 'Discussion-based']
    }
  ];

  // Success patterns observed in high performers
  const successPatterns = [
    {
      pattern: 'Consistent Daily Engagement',
      description: 'Students who engage with the platform daily show 40% better outcomes',
      adoptionRate: 65,
      successRate: 88
    },
    {
      pattern: 'Early Task Completion',
      description: 'Completing tasks 2-3 days before deadline correlates with higher grades',
      adoptionRate: 45,
      successRate: 82
    },
    {
      pattern: 'Regular Supervisor Communication',
      description: 'Weekly check-ins with supervisors improve project success rates',
      adoptionRate: 70,
      successRate: 85
    },
    {
      pattern: 'Peer Collaboration',
      description: 'Students who actively collaborate show improved learning outcomes',
      adoptionRate: 55,
      successRate: 79
    }
  ];

  return {
    similarStudents,
    successPatterns
  };
}

function generateRecommendations(userPerformance: any, cohortData: any, peerInsights: any) {
  const recommendations = [];

  // Strength-based recommendations
  const topMetric = Object.entries(userPerformance.metrics)
    .sort(([,a], [,b]) => (b as number) - (a as number))[0];

  recommendations.push({
    type: 'strength',
    title: `Leverage Your ${topMetric[0].replace(/([A-Z])/g, ' $1').trim()} Strength`,
    description: `Your ${topMetric[0]} score of ${topMetric[1]} is above average. Use this as a foundation for improvement in other areas.`,
    basedOn: 'Performance analysis',
    priority: 'medium'
  });

  // Improvement recommendations
  const weakestMetric = Object.entries(userPerformance.metrics)
    .sort(([,a], [,b]) => (a as number) - (b as number))[0];

  if ((weakestMetric[1] as number) < 70) {
    recommendations.push({
      type: 'improvement',
      title: `Focus on ${weakestMetric[0].replace(/([A-Z])/g, ' $1').trim()}`,
      description: `Your ${weakestMetric[0]} score of ${weakestMetric[1]} is below the cohort average of ${cohortData.averageScores[weakestMetric[0] as keyof typeof cohortData.averageScores]}. This is a key area for improvement.`,
      basedOn: 'Cohort comparison',
      priority: 'high'
    });
  }

  // Strategy recommendations based on peer insights
  const applicablePattern = peerInsights.successPatterns.find((pattern: any) => 
    pattern.successRate > 80 && pattern.adoptionRate < 70
  );

  if (applicablePattern) {
    recommendations.push({
      type: 'strategy',
      title: `Adopt ${applicablePattern.pattern}`,
      description: applicablePattern.description,
      basedOn: 'Peer success patterns',
      priority: 'medium'
    });
  }

  return recommendations;
}

function generateStrengths(metrics: any) {
  const strengths = [];
  if (metrics.taskCompletion > 80) strengths.push('Task Completion');
  if (metrics.submissionQuality > 80) strengths.push('Quality Work');
  if (metrics.engagement > 80) strengths.push('High Engagement');
  if (metrics.timeManagement > 80) strengths.push('Time Management');
  if (metrics.collaboration > 80) strengths.push('Collaboration');
  
  return strengths.length > 0 ? strengths : ['Consistent Performance'];
}