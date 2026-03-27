import { AIService } from './ai-service';
import { RecommendationRequest, RecommendationResponse, Recommendation } from './types';
import { prisma } from '../prisma';

export class RecommendationEngine {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  async generateResearchDirections(
    projectId: string,
    userId: string
  ): Promise<RecommendationResponse> {
    // Fetch project data and student profile
    const [project, student, tasks, submissions] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId },
        include: {
          student: {
            include: { user: true }
          },
          lecturer: {
            include: { user: true }
          }
        }
      }),
      prisma.student.findFirst({
        where: { userId },
        include: { user: true }
      }),
      prisma.task.findMany({
        where: { projectId },
        orderBy: { createdAt: 'desc' },
        take: 10
      }),
      prisma.submission.findMany({
        where: { projectId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          feedback: true
        }
      })
    ]);

    if (!project || !student) {
      throw new Error('Project or student not found');
    }

    const request: RecommendationRequest = {
      type: 'research-direction',
      projectData: {
        id: project.id,
        title: project.title,
        description: project.description,
        status: project.status,
        progressPercentage: project.progressPercentage,
        department: student.department,
        program: student.program,
        recentTasks: tasks.map(task => ({
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority
        })),
        recentSubmissions: submissions.map(sub => ({
          title: sub.title,
          description: sub.description,
          status: sub.status,
          grade: sub.grade,
          feedbackCount: sub.feedback.length
        }))
      },
      studentProfile: {
        program: student.program,
        year: student.year,
        department: student.department,
        gpa: student.gpa,
        enrollmentDate: student.enrollmentDate
      }
    };

    return this.aiService.generateRecommendations(request, userId);
  }

  async optimizeTimeline(
    projectId: string,
    userId: string
  ): Promise<RecommendationResponse> {
    const [project, tasks, student] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId }
      }),
      prisma.task.findMany({
        where: { projectId },
        orderBy: { dueDate: 'asc' }
      }),
      prisma.student.findFirst({
        where: { userId }
      })
    ]);

    if (!project || !student) {
      throw new Error('Project or student not found');
    }

    // Analyze task dependencies and timeline
    const taskAnalysis = this.analyzeTaskComplexity(tasks);
    const timelineRisks = this.identifyTimelineRisks(tasks, project);

    const request: RecommendationRequest = {
      type: 'timeline-optimization',
      projectData: {
        id: project.id,
        title: project.title,
        description: project.description,
        status: project.status,
        startDate: project.startDate,
        endDate: project.endDate,
        progressPercentage: project.progressPercentage,
        tasks: tasks.map(task => ({
          id: task.id,
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate,
          estimatedHours: task.estimatedHours,
          actualHours: task.actualHours,
          dependencies: task.dependencies
        })),
        taskAnalysis,
        timelineRisks
      }
    };

    return this.aiService.generateRecommendations(request, userId);
  }

  async generateLearningPath(
    userId: string,
    projectId?: string
  ): Promise<RecommendationResponse> {
    const [student, project, recentFeedback, analytics] = await Promise.all([
      prisma.student.findFirst({
        where: { userId },
        include: { user: true }
      }),
      projectId ? prisma.project.findUnique({
        where: { id: projectId },
        include: {
          tasks: {
            where: { status: { in: ['TODO', 'IN_PROGRESS'] } },
            take: 10
          }
        }
      }) : null,
      this.getRecentFeedback(userId, 5),
      this.getUserLearningAnalytics(userId)
    ]);

    if (!student) {
      throw new Error('Student not found');
    }

    // Identify skill gaps from feedback and task performance
    const skillGaps = this.identifySkillGaps(recentFeedback, analytics);
    const learningPreferences = this.analyzeLearningPreferences(analytics);

    const request: RecommendationRequest = {
      type: 'learning-path',
      studentProfile: {
        program: student.program,
        year: student.year,
        department: student.department,
        gpa: student.gpa,
        skillGaps,
        learningPreferences,
        recentPerformance: analytics.recentPerformance
      },
      projectData: project ? {
        id: project.id,
        title: project.title,
        description: project.description,
        upcomingTasks: project.tasks
      } : undefined
    };

    return this.aiService.generateRecommendations(request, userId);
  }

  async suggestResources(
    projectId: string,
    userId: string,
    context?: Record<string, any>
  ): Promise<RecommendationResponse> {
    const [project, student, citations, recentTasks] = await Promise.all([
      prisma.project.findUnique({
        where: { id: projectId }
      }),
      prisma.student.findFirst({
        where: { userId }
      }),
      prisma.citation.findMany({
        where: { projectId },
        take: 20,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.task.findMany({
        where: { 
          projectId,
          status: { in: ['TODO', 'IN_PROGRESS'] }
        },
        take: 5
      })
    ]);

    if (!project || !student) {
      throw new Error('Project or student not found');
    }

    const request: RecommendationRequest = {
      type: 'resource-suggestion',
      projectData: {
        id: project.id,
        title: project.title,
        description: project.description,
        department: student.department,
        program: student.program,
        existingCitations: citations.map(c => ({
          title: c.title,
          authors: c.authors,
          citationType: c.citationType,
          tags: c.tags
        })),
        upcomingTasks: recentTasks.map(t => ({
          title: t.title,
          description: t.description,
          priority: t.priority
        }))
      },
      context: {
        ...context,
        researchPhase: this.determineResearchPhase(project, recentTasks),
        existingResourceTypes: this.analyzeExistingResources(citations)
      }
    };

    return this.aiService.generateRecommendations(request, userId);
  }

  async getUserRecommendations(
    userId: string,
    projectId?: string,
    type?: string,
    limit: number = 10
  ): Promise<any[]> {
    const where: any = { userId };
    if (projectId) where.projectId = projectId;
    if (type) where.type = type;

    return prisma.aIRecommendation.findMany({
      where,
      orderBy: [
        { priority: 'desc' },
        { estimatedImpact: 'desc' },
        { createdAt: 'desc' }
      ],
      take: limit
    });
  }

  async acceptRecommendation(recommendationId: string, userId: string): Promise<void> {
    await prisma.aIRecommendation.update({
      where: { id: recommendationId },
      data: {
        isAccepted: true,
        acceptedAt: new Date()
      }
    });

    // Could trigger additional actions based on recommendation type
    // e.g., create tasks, add resources, schedule meetings
  }

  async rejectRecommendation(recommendationId: string, userId: string): Promise<void> {
    await prisma.aIRecommendation.update({
      where: { id: recommendationId },
      data: {
        isAccepted: false,
        acceptedAt: new Date()
      }
    });
  }

  private analyzeTaskComplexity(tasks: any[]): any {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED').length;
    const overdueTasks = tasks.filter(t => 
      t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'COMPLETED'
    ).length;

    const avgEstimatedHours = tasks
      .filter(t => t.estimatedHours)
      .reduce((sum, t) => sum + t.estimatedHours, 0) / tasks.length || 0;

    return {
      totalTasks,
      completedTasks,
      completionRate: totalTasks > 0 ? completedTasks / totalTasks : 0,
      overdueTasks,
      avgEstimatedHours,
      complexityScore: this.calculateComplexityScore(tasks)
    };
  }

  private calculateComplexityScore(tasks: any[]): number {
    // Simple complexity scoring based on task attributes
    let score = 0;
    
    for (const task of tasks) {
      let taskScore = 1; // Base score
      
      if (task.priority === 'HIGH') taskScore += 2;
      else if (task.priority === 'MEDIUM') taskScore += 1;
      
      if (task.estimatedHours > 20) taskScore += 2;
      else if (task.estimatedHours > 10) taskScore += 1;
      
      if (task.dependencies && Array.isArray(task.dependencies) && task.dependencies.length > 0) {
        taskScore += task.dependencies.length * 0.5;
      }
      
      score += taskScore;
    }
    
    return tasks.length > 0 ? score / tasks.length : 0;
  }

  private identifyTimelineRisks(tasks: any[], project: any): any[] {
    const risks = [];
    const now = new Date();
    const projectEndDate = new Date(project.endDate);
    
    // Check for overdue tasks
    const overdueTasks = tasks.filter(t => 
      t.dueDate && new Date(t.dueDate) < now && t.status !== 'COMPLETED'
    );
    
    if (overdueTasks.length > 0) {
      risks.push({
        type: 'overdue_tasks',
        severity: 'high',
        description: `${overdueTasks.length} tasks are overdue`,
        affectedTasks: overdueTasks.map(t => t.id)
      });
    }
    
    // Check for tasks due soon without progress
    const urgentTasks = tasks.filter(t => {
      if (!t.dueDate || t.status === 'COMPLETED') return false;
      const dueDate = new Date(t.dueDate);
      const daysUntilDue = (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysUntilDue <= 7 && t.status === 'TODO';
    });
    
    if (urgentTasks.length > 0) {
      risks.push({
        type: 'urgent_tasks',
        severity: 'medium',
        description: `${urgentTasks.length} tasks due within 7 days haven't been started`,
        affectedTasks: urgentTasks.map(t => t.id)
      });
    }
    
    return risks;
  }

  private async getRecentFeedback(userId: string, limit: number): Promise<any[]> {
    const submissions = await prisma.submission.findMany({
      where: {
        student: { userId }
      },
      include: {
        feedback: {
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    return submissions.flatMap(sub => sub.feedback);
  }

  private async getUserLearningAnalytics(userId: string): Promise<any> {
    // This would typically aggregate data from various sources
    // For now, return a basic structure
    return {
      recentPerformance: {
        averageGrade: 0,
        submissionTimeliness: 0,
        feedbackResponseRate: 0
      },
      activityPatterns: {
        mostActiveHours: [],
        preferredWorkDays: [],
        averageSessionLength: 0
      },
      skillAreas: {
        strengths: [],
        needsImprovement: []
      }
    };
  }

  private identifySkillGaps(feedback: any[], analytics: any): string[] {
    const gaps = [];
    
    // Analyze feedback for common issues
    const commonIssues = feedback
      .flatMap(f => f.content.toLowerCase().split(' '))
      .filter(word => ['grammar', 'structure', 'analysis', 'research', 'citation'].includes(word));
    
    const issueFrequency = commonIssues.reduce((acc, issue) => {
      acc[issue] = (acc[issue] || 0) + 1;
      return acc;
    }, {});
    
    // Add frequently mentioned issues as skill gaps
    Object.entries(issueFrequency)
      .filter(([_, count]) => count >= 2)
      .forEach(([issue, _]) => gaps.push(issue));
    
    return gaps;
  }

  private analyzeLearningPreferences(analytics: any): any {
    // Analyze user behavior to determine learning preferences
    return {
      preferredContentTypes: ['text', 'video', 'interactive'],
      learningPace: 'moderate',
      preferredSchedule: 'flexible',
      collaborationPreference: 'mixed'
    };
  }

  private determineResearchPhase(project: any, tasks: any[]): string {
    const progress = project.progressPercentage;
    
    if (progress < 25) return 'planning';
    if (progress < 50) return 'literature_review';
    if (progress < 75) return 'data_collection';
    return 'analysis_writing';
  }

  private analyzeExistingResources(citations: any[]): any {
    const types = citations.reduce((acc, citation) => {
      const type = citation.citationType;
      acc[type] = (acc[type] || 0) + 1;
      return acc;
    }, {});

    return {
      totalCitations: citations.length,
      typeDistribution: types,
      recentCitations: citations.slice(0, 5).map(c => c.title),
      needsMoreDiversity: Object.keys(types).length < 3
    };
  }
}