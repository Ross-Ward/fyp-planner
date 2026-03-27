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

    // Get report templates based on user role and access permissions
    const templates = await getReportTemplates(session.user.id, session.user.role);
    
    return NextResponse.json({ templates });
  } catch (error) {
    console.error('Report templates error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch report templates' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const templateData = await request.json();
    
    // Save report template
    const template = await saveReportTemplate(templateData, session.user.id);
    
    return NextResponse.json({ template });
  } catch (error) {
    console.error('Save report template error:', error);
    return NextResponse.json(
      { error: 'Failed to save report template' },
      { status: 500 }
    );
  }
}

async function getReportTemplates(userId: string, userRole: UserRole) {
  // Get templates from system settings
  const templateSettings = await prisma.systemSetting.findMany({
    where: {
      key: {
        startsWith: 'report_template_'
      }
    },
    orderBy: {
      updatedAt: 'desc'
    }
  });

  // Parse and filter templates based on user access
  const templates = templateSettings.map(setting => {
    const templateData = setting.value as any;
    return {
      id: setting.key.replace('report_template_', ''),
      ...templateData,
      createdAt: setting.createdAt.toISOString(),
      updatedAt: setting.updatedAt.toISOString()
    };
  }).filter(template => {
    // Filter based on user role and access permissions
    if (template.access?.isPublic) return true;
    if (template.access?.viewers?.includes(userId)) return true;
    if (template.access?.editors?.includes(userId)) return true;
    if (userRole === UserRole.ADMIN) return true;
    return false;
  });

  // Add default templates if none exist
  if (templates.length === 0) {
    return getDefaultTemplates();
  }

  return templates;
}

async function saveReportTemplate(templateData: any, userId: string) {
  const templateId = templateData.id || `template_${Date.now()}`;
  
  await prisma.systemSetting.upsert({
    where: {
      key: `report_template_${templateId}`
    },
    update: {
      value: {
        name: templateData.name,
        description: templateData.description,
        category: templateData.category,
        stakeholders: templateData.stakeholders,
        sections: templateData.sections,
        schedule: templateData.schedule,
        access: templateData.access
      }
    },
    create: {
      key: `report_template_${templateId}`,
      value: {
        name: templateData.name,
        description: templateData.description,
        category: templateData.category,
        stakeholders: templateData.stakeholders,
        sections: templateData.sections,
        schedule: templateData.schedule,
        access: templateData.access,
        createdBy: userId
      }
    }
  });

  return {
    id: templateId,
    ...templateData,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function getDefaultTemplates() {
  return [
    {
      id: 'student-performance-summary',
      name: 'Student Performance Summary',
      description: 'Comprehensive overview of student academic performance and progress',
      category: 'academic',
      stakeholders: ['Lecturers', 'Department Heads', 'Academic Coordinators'],
      sections: [
        {
          id: 'overview-metrics',
          type: 'metric',
          title: 'Performance Overview',
          dataSource: 'student_performance',
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 0 }
        },
        {
          id: 'grade-distribution',
          type: 'chart',
          title: 'Grade Distribution',
          dataSource: 'student_performance',
          visualization: { chartType: 'bar', xAxis: 'grade_range', yAxis: 'student_count' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 1 }
        },
        {
          id: 'progress-trends',
          type: 'chart',
          title: 'Progress Trends',
          dataSource: 'project_progress',
          visualization: { chartType: 'line', xAxis: 'week', yAxis: 'completion_rate' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 2 }
        },
        {
          id: 'submission-analytics',
          type: 'table',
          title: 'Submission Analytics',
          dataSource: 'submission_analytics',
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 3 }
        }
      ],
      access: { viewers: [], editors: [], isPublic: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'supervision-effectiveness',
      name: 'Supervision Effectiveness Report',
      description: 'Analysis of supervision quality and student outcomes correlation',
      category: 'supervision',
      stakeholders: ['Lecturers', 'Department Heads', 'Quality Assurance'],
      sections: [
        {
          id: 'supervision-overview',
          type: 'metric',
          title: 'Supervision Overview',
          dataSource: 'supervision_analytics',
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 0 }
        },
        {
          id: 'meeting-frequency',
          type: 'chart',
          title: 'Meeting Frequency Analysis',
          dataSource: 'meeting_analytics',
          visualization: { chartType: 'bar', xAxis: 'lecturer', yAxis: 'meeting_count' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 1 }
        },
        {
          id: 'feedback-effectiveness',
          type: 'chart',
          title: 'Feedback Effectiveness',
          dataSource: 'feedback_analysis',
          visualization: { chartType: 'line', xAxis: 'week', yAxis: 'response_time' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 2 }
        },
        {
          id: 'student-outcomes',
          type: 'chart',
          title: 'Student Outcome Correlation',
          dataSource: 'supervision_analytics',
          visualization: { chartType: 'scatter', xAxis: 'supervision_hours', yAxis: 'student_grade' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 3 }
        }
      ],
      access: { viewers: [], editors: [], isPublic: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'engagement-analytics',
      name: 'Student Engagement Analytics',
      description: 'Detailed analysis of student engagement patterns and platform usage',
      category: 'academic',
      stakeholders: ['Lecturers', 'Academic Coordinators', 'Senior Management'],
      sections: [
        {
          id: 'engagement-overview',
          type: 'metric',
          title: 'Engagement Overview',
          dataSource: 'engagement_metrics',
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 0 }
        },
        {
          id: 'activity-patterns',
          type: 'chart',
          title: 'Daily Activity Patterns',
          dataSource: 'engagement_metrics',
          visualization: { chartType: 'area', xAxis: 'hour', yAxis: 'activity_count' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 1 }
        },
        {
          id: 'feature-usage',
          type: 'chart',
          title: 'Feature Usage Distribution',
          dataSource: 'system_usage',
          visualization: { chartType: 'pie', groupBy: 'feature' },
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 2 }
        },
        {
          id: 'time-tracking',
          type: 'chart',
          title: 'Time Spent on Platform',
          dataSource: 'time_tracking',
          visualization: { chartType: 'bar', xAxis: 'student', yAxis: 'hours' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 3 }
        }
      ],
      access: { viewers: [], editors: [], isPublic: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    },
    {
      id: 'administrative-summary',
      name: 'Administrative Summary Report',
      description: 'High-level overview for administrative decision making',
      category: 'administrative',
      stakeholders: ['Department Heads', 'Senior Management', 'Quality Assurance'],
      sections: [
        {
          id: 'system-overview',
          type: 'metric',
          title: 'System Overview',
          dataSource: 'system_usage',
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 0 }
        },
        {
          id: 'user-statistics',
          type: 'chart',
          title: 'User Statistics',
          dataSource: 'system_usage',
          visualization: { chartType: 'bar', xAxis: 'user_type', yAxis: 'count' },
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 1 }
        },
        {
          id: 'project-completion',
          type: 'chart',
          title: 'Project Completion Rates',
          dataSource: 'project_progress',
          visualization: { chartType: 'line', xAxis: 'month', yAxis: 'completion_rate' },
          formatting: { showTitle: true, showDescription: true, size: 'large', position: 2 }
        },
        {
          id: 'resource-utilization',
          type: 'table',
          title: 'Resource Utilization',
          dataSource: 'system_usage',
          formatting: { showTitle: true, showDescription: true, size: 'medium', position: 3 }
        }
      ],
      access: { viewers: [], editors: [], isPublic: false },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }
  ];
}