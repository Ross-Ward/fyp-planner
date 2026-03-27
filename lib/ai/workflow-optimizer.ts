import { AIService } from './ai-service';
import { prisma } from '../prisma';

export interface WorkflowOptimization {
  taskPrioritization: TaskPriority[];
  deadlineAdjustments: DeadlineAdjustment[];
  notificationOptimization: NotificationRule[];
  interventionAlerts: InterventionAlert[];
  qualityChecks: QualityCheck[];
  automationSuggestions: AutomationSuggestion[];
}

export interface TaskPriority {
  taskId: string;
  currentPriority: string;
  suggestedPriority: string;
  reasoning: string;
  confidence: number;
  urgencyScore: number;
  impactScore: number;
}

export interface DeadlineAdjustment {
  taskId: string;
  currentDeadline: Date;
  suggestedDeadline: Date;
  reasoning: string;
  riskLevel: 'low' | 'medium' | 'high';
  bufferDays: number;
}

export interface NotificationRule {
  type: 'deadline_reminder' | 'progress_update' | 'feedback_request' | 'meeting_reminder';
  condition: string;
  timing: string;
  priority: 'low' | 'medium' | 'high';
  enabled: boolean;
  customMessage?: string;
}

export interface InterventionAlert {
  studentId: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskFactors: string[];
  suggestedActions: string[];
  confidence: number;
  urgency: 'immediate' | 'within_week' | 'within_month';
  autoTrigger: boolean;
}

export interface QualityCheck {
  type: 'submission_completeness' | 'citation_format' | 'word_count' | 'plagiarism_threshold';
  criteria: Record<string, any>;
  autoFix: boolean;
  severity: 'warning' | 'error' | 'info';
  message: string;
}

export interface AutomationSuggestion {
  type: 'task_creation' | 'deadline_extension' | 'reminder_scheduling' | 'feedback_template';
  description: string;
  trigger: string;
  action: string;
  estimatedTimeSaving: number; // in minutes
  implementationComplexity: 'low' | 'medium' | 'high';
}

export class WorkflowOptimizer {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  async optimizeProjectWorkflow(
    projectId: string,
    userId: string,
    options: {
      includePrioritization?: boolean;
      includeDeadlineOptimization?: boolean;
      includeNotificationOptimization?: boolean;
      includeInterventionAnalysis?: boolean;
      includeQualityChecks?: boolean;
      includeAutomationSuggestions?: boolean;
    } = {}
  ): Promise<WorkflowOptimization> {
    const {
      includePrioritization = true,
      includeDeadlineOptimization = true,
      includeNotificationOptimization = true,
      includeInterventionAnalysis = true,
      includeQualityChecks = true,
      includeAutomationSuggestions = true
    } = options;

    // Fetch project data
    const projectData = await this.getProjectData(projectId);
    const userRole = await this.getUserRole(userId);

    const optimizations = await Promise.all([
      includePrioritization ? this.optimizeTaskPrioritization(projectData, userId) : [],
      includeDeadlineOptimization ? this.optimizeDeadlines(projectData, userId) : [],
      includeNotificationOptimization ? this.optimizeNotifications(projectData, userRole, userId) : [],
      includeInterventionAnalysis ? this.analyzeInterventionNeeds(projectData, userId) : [],
      includeQualityChecks ? this.generateQualityChecks(projectData, userId) : [],
      includeAutomationSuggestions ? this.suggestAutomations(projectData, userRole, userId) : []
    ]);

    return {
      taskPrioritization: optimizations[0] as TaskPriority[],
      deadlineAdjustments: optimizations[1] as DeadlineAdjustment[],
      notificationOptimization: optimizations[2] as NotificationRule[],
      interventionAlerts: optimizations[3] as InterventionAlert[],
      qualityChecks: optimizations[4] as QualityCheck[],
      automationSuggestions: optimizations[5] as AutomationSuggestion[]
    };
  }

  private async optimizeTaskPrioritization(
    projectData: any,
    userId: string
  ): Promise<TaskPriority[]> {
    const prompt = `
Analyze the following project tasks and optimize their prioritization:

Project: ${projectData.title}
Current Progress: ${projectData.progressPercentage}%
End Date: ${projectData.endDate}

Tasks:
${projectData.tasks.map((task: any, index: number) => `
${index + 1}. ${task.title}
   Status: ${task.status}
   Current Priority: ${task.priority}
   Due Date: ${task.dueDate || 'Not set'}
   Estimated Hours: ${task.estimatedHours || 'Not estimated'}
   Dependencies: ${task.dependencies?.length || 0} tasks
`).join('\n')}

For each task, analyze:
1. Urgency based on deadline proximity
2. Impact on project completion
3. Dependencies and blocking relationships
4. Current progress and complexity
5. Resource requirements

Provide prioritization recommendations in JSON format:
{
  "priorities": [
    {
      "taskId": "task_id",
      "currentPriority": "current_priority",
      "suggestedPriority": "HIGH|MEDIUM|LOW",
      "reasoning": "explanation for priority change",
      "confidence": 0.85,
      "urgencyScore": 0.9,
      "impactScore": 0.8
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 1000,
        temperature: 0.3,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.priorities || [];
    } catch (error) {
      console.error('Error optimizing task prioritization:', error);
      return [];
    }
  }

  private async optimizeDeadlines(
    projectData: any,
    userId: string
  ): Promise<DeadlineAdjustment[]> {
    const prompt = `
Analyze project deadlines and suggest optimizations:

Project End Date: ${projectData.endDate}
Current Progress: ${projectData.progressPercentage}%

Tasks with Deadlines:
${projectData.tasks
  .filter((task: any) => task.dueDate)
  .map((task: any) => `
- ${task.title}: Due ${task.dueDate} (${task.status})
  Estimated: ${task.estimatedHours || 'Unknown'} hours
  Dependencies: ${task.dependencies?.length || 0}
`).join('\n')}

Consider:
1. Task complexity and estimated time
2. Dependencies between tasks
3. Buffer time for revisions
4. Student workload distribution
5. Critical path analysis

Suggest deadline adjustments in JSON:
{
  "adjustments": [
    {
      "taskId": "task_id",
      "currentDeadline": "2024-01-15",
      "suggestedDeadline": "2024-01-20",
      "reasoning": "explanation for adjustment",
      "riskLevel": "medium",
      "bufferDays": 5
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 800,
        temperature: 0.3,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.adjustments?.map((adj: any) => ({
        ...adj,
        currentDeadline: new Date(adj.currentDeadline),
        suggestedDeadline: new Date(adj.suggestedDeadline)
      })) || [];
    } catch (error) {
      console.error('Error optimizing deadlines:', error);
      return [];
    }
  }

  private async optimizeNotifications(
    projectData: any,
    userRole: string,
    userId: string
  ): Promise<NotificationRule[]> {
    const baseRules: NotificationRule[] = [
      {
        type: 'deadline_reminder',
        condition: 'task_due_in_3_days',
        timing: '3_days_before',
        priority: 'high',
        enabled: true,
        customMessage: 'Your task "{task_title}" is due in 3 days. Please ensure you\'re on track to complete it.'
      },
      {
        type: 'deadline_reminder',
        condition: 'task_due_in_1_day',
        timing: '1_day_before',
        priority: 'high',
        enabled: true,
        customMessage: 'Urgent: Your task "{task_title}" is due tomorrow. Please complete and submit it.'
      },
      {
        type: 'progress_update',
        condition: 'no_progress_7_days',
        timing: 'weekly',
        priority: 'medium',
        enabled: true,
        customMessage: 'You haven\'t updated your progress on "{project_title}" in 7 days. Please log your recent work.'
      },
      {
        type: 'feedback_request',
        condition: 'submission_pending_feedback_3_days',
        timing: '3_days_after_submission',
        priority: 'medium',
        enabled: userRole === 'LECTURER',
        customMessage: 'Student submission "{submission_title}" is awaiting your feedback for 3 days.'
      },
      {
        type: 'meeting_reminder',
        condition: 'meeting_in_24_hours',
        timing: '24_hours_before',
        priority: 'high',
        enabled: true,
        customMessage: 'Reminder: You have a meeting "{meeting_title}" scheduled for tomorrow at {meeting_time}.'
      }
    ];

    // Customize rules based on project characteristics
    const customRules = await this.generateCustomNotificationRules(projectData, userRole, userId);
    
    return [...baseRules, ...customRules];
  }

  private async generateCustomNotificationRules(
    projectData: any,
    userRole: string,
    userId: string
  ): Promise<NotificationRule[]> {
    const prompt = `
Generate custom notification rules for this project:

Project: ${projectData.title}
User Role: ${userRole}
Project Phase: ${this.determineProjectPhase(projectData)}
Risk Level: ${this.assessProjectRisk(projectData)}

Suggest 2-3 custom notification rules that would be most beneficial:

{
  "customRules": [
    {
      "type": "deadline_reminder|progress_update|feedback_request|meeting_reminder",
      "condition": "specific_condition",
      "timing": "when_to_trigger",
      "priority": "low|medium|high",
      "enabled": true,
      "customMessage": "personalized message template"
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 400,
        temperature: 0.4,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.customRules || [];
    } catch (error) {
      console.error('Error generating custom notification rules:', error);
      return [];
    }
  }

  private async analyzeInterventionNeeds(
    projectData: any,
    userId: string
  ): Promise<InterventionAlert[]> {
    const riskFactors = this.identifyRiskFactors(projectData);
    
    if (riskFactors.length === 0) {
      return [];
    }

    const prompt = `
Analyze student project for intervention needs:

Project: ${projectData.title}
Student: ${projectData.student?.user?.firstName} ${projectData.student?.user?.lastName}
Progress: ${projectData.progressPercentage}%
Days until deadline: ${this.calculateDaysUntilDeadline(projectData.endDate)}

Risk Factors Identified:
${riskFactors.map((factor, index) => `${index + 1}. ${factor}`).join('\n')}

Recent Activity:
- Last task update: ${this.getLastTaskUpdate(projectData.tasks)}
- Overdue tasks: ${this.countOverdueTasks(projectData.tasks)}
- Submission frequency: ${this.calculateSubmissionFrequency(projectData)}

Determine intervention level and suggest actions:

{
  "interventions": [
    {
      "studentId": "${projectData.studentId}",
      "riskLevel": "low|medium|high|critical",
      "riskFactors": ["factor1", "factor2"],
      "suggestedActions": ["action1", "action2"],
      "confidence": 0.8,
      "urgency": "immediate|within_week|within_month",
      "autoTrigger": false
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 600,
        temperature: 0.2,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.interventions || [];
    } catch (error) {
      console.error('Error analyzing intervention needs:', error);
      return [];
    }
  }

  private async generateQualityChecks(
    projectData: any,
    userId: string
  ): Promise<QualityCheck[]> {
    const baseChecks: QualityCheck[] = [
      {
        type: 'submission_completeness',
        criteria: {
          minWordCount: 500,
          requiredSections: ['introduction', 'methodology', 'conclusion'],
          attachmentRequired: true
        },
        autoFix: false,
        severity: 'error',
        message: 'Submission appears incomplete. Please ensure all required sections are included.'
      },
      {
        type: 'citation_format',
        criteria: {
          style: 'APA',
          minCitations: 5,
          checkFormat: true
        },
        autoFix: true,
        severity: 'warning',
        message: 'Citation format issues detected. Auto-correction available.'
      },
      {
        type: 'word_count',
        criteria: {
          minWords: 1000,
          maxWords: 5000,
          tolerance: 0.1
        },
        autoFix: false,
        severity: 'warning',
        message: 'Word count is outside the recommended range.'
      },
      {
        type: 'plagiarism_threshold',
        criteria: {
          maxSimilarity: 0.15,
          excludeQuotes: true,
          excludeBibliography: true
        },
        autoFix: false,
        severity: 'error',
        message: 'Plagiarism threshold exceeded. Please review and revise content.'
      }
    ];

    // Customize checks based on project type and academic level
    const customChecks = await this.generateCustomQualityChecks(projectData, userId);
    
    return [...baseChecks, ...customChecks];
  }

  private async generateCustomQualityChecks(
    projectData: any,
    userId: string
  ): Promise<QualityCheck[]> {
    const prompt = `
Generate custom quality checks for this academic project:

Project Type: ${projectData.metadata?.projectType || 'Research Project'}
Academic Level: ${projectData.student?.program || 'Undergraduate'}
Department: ${projectData.student?.department || 'General'}

Suggest 2-3 specific quality checks relevant to this project:

{
  "customChecks": [
    {
      "type": "custom_check_type",
      "criteria": {"key": "value"},
      "autoFix": false,
      "severity": "warning|error|info",
      "message": "descriptive message"
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 300,
        temperature: 0.3,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.customChecks || [];
    } catch (error) {
      console.error('Error generating custom quality checks:', error);
      return [];
    }
  }

  private async suggestAutomations(
    projectData: any,
    userRole: string,
    userId: string
  ): Promise<AutomationSuggestion[]> {
    const prompt = `
Suggest workflow automations for this academic project:

User Role: ${userRole}
Project Progress: ${projectData.progressPercentage}%
Task Count: ${projectData.tasks?.length || 0}
Submission Count: ${projectData.submissions?.length || 0}

Common workflow patterns observed:
- Frequent manual deadline extensions
- Repetitive feedback patterns
- Regular reminder scheduling
- Standard task creation sequences

Suggest 3-5 automation opportunities:

{
  "automations": [
    {
      "type": "task_creation|deadline_extension|reminder_scheduling|feedback_template",
      "description": "what this automation does",
      "trigger": "when it activates",
      "action": "what action it performs",
      "estimatedTimeSaving": 15,
      "implementationComplexity": "low|medium|high"
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 500,
        temperature: 0.4,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.automations || [];
    } catch (error) {
      console.error('Error suggesting automations:', error);
      return [];
    }
  }

  private async getProjectData(projectId: string): Promise<any> {
    return prisma.project.findUnique({
      where: { id: projectId },
      include: {
        student: {
          include: { user: true }
        },
        lecturer: {
          include: { user: true }
        },
        tasks: {
          orderBy: { createdAt: 'desc' }
        },
        submissions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });
  }

  private async getUserRole(userId: string): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true }
    });
    return user?.role || 'STUDENT';
  }

  private identifyRiskFactors(projectData: any): string[] {
    const factors = [];
    const now = new Date();
    const endDate = new Date(projectData.endDate);
    const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // Progress vs time remaining
    const expectedProgress = Math.max(0, 100 - (daysRemaining / 90) * 100); // Assuming 90-day project
    if (projectData.progressPercentage < expectedProgress - 20) {
      factors.push('Progress significantly behind schedule');
    }

    // Overdue tasks
    const overdueTasks = this.countOverdueTasks(projectData.tasks);
    if (overdueTasks > 0) {
      factors.push(`${overdueTasks} overdue tasks`);
    }

    // No recent activity
    const lastUpdate = this.getLastTaskUpdate(projectData.tasks);
    if (lastUpdate && (now.getTime() - new Date(lastUpdate).getTime()) > 7 * 24 * 60 * 60 * 1000) {
      factors.push('No activity in past 7 days');
    }

    // Low submission frequency
    if (projectData.submissions?.length === 0 && daysRemaining < 30) {
      factors.push('No submissions with deadline approaching');
    }

    return factors;
  }

  private determineProjectPhase(projectData: any): string {
    const progress = projectData.progressPercentage;
    if (progress < 25) return 'Planning';
    if (progress < 50) return 'Research';
    if (progress < 75) return 'Development';
    return 'Finalization';
  }

  private assessProjectRisk(projectData: any): string {
    const riskFactors = this.identifyRiskFactors(projectData);
    if (riskFactors.length >= 3) return 'High';
    if (riskFactors.length >= 1) return 'Medium';
    return 'Low';
  }

  private calculateDaysUntilDeadline(endDate: string): number {
    const now = new Date();
    const deadline = new Date(endDate);
    return Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  private getLastTaskUpdate(tasks: any[]): string | null {
    const sortedTasks = tasks
      .filter(task => task.updatedAt)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    
    return sortedTasks.length > 0 ? sortedTasks[0].updatedAt : null;
  }

  private countOverdueTasks(tasks: any[]): number {
    const now = new Date();
    return tasks.filter(task => 
      task.dueDate && 
      new Date(task.dueDate) < now && 
      task.status !== 'COMPLETED'
    ).length;
  }

  private calculateSubmissionFrequency(projectData: any): string {
    const submissions = projectData.submissions || [];
    if (submissions.length === 0) return 'No submissions';
    
    const now = new Date();
    const projectStart = new Date(projectData.startDate);
    const projectDays = Math.ceil((now.getTime() - projectStart.getTime()) / (1000 * 60 * 60 * 24));
    
    const frequency = submissions.length / Math.max(1, projectDays / 7); // submissions per week
    
    if (frequency >= 1) return 'High';
    if (frequency >= 0.5) return 'Medium';
    return 'Low';
  }
}