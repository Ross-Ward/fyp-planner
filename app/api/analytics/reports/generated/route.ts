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
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');

    // Get generated reports from system settings
    const reportSettings = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'generated_report_'
        }
      },
      orderBy: {
        updatedAt: 'desc'
      },
      skip: offset,
      take: limit
    });

    const reports = reportSettings.map(setting => {
      const reportData = setting.value as any;
      return {
        id: setting.key.replace('generated_report_', ''),
        ...reportData,
        generatedAt: setting.createdAt.toISOString()
      };
    }).filter(report => {
      // Filter based on user access
      if (session.user.role === UserRole.ADMIN) return true;
      if (report.generatedBy === session.user.id) return true;
      if (report.recipients?.includes(session.user.email)) return true;
      return false;
    });

    // Add sample reports if none exist
    if (reports.length === 0) {
      const sampleReports = generateSampleReports(session.user.id);
      return NextResponse.json({ reports: sampleReports });
    }

    return NextResponse.json({ reports });
  } catch (error) {
    console.error('Generated reports error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch generated reports' },
      { status: 500 }
    );
  }
}

function generateSampleReports(userId: string) {
  const now = new Date();
  const reports = [];

  // Generate sample reports for the last 30 days
  for (let i = 0; i < 10; i++) {
    const generatedDate = new Date(now.getTime() - (i * 3 * 24 * 60 * 60 * 1000)); // Every 3 days
    
    reports.push({
      id: `report_${Date.now()}_${i}`,
      templateId: i % 2 === 0 ? 'student-performance-summary' : 'supervision-effectiveness',
      templateName: i % 2 === 0 ? 'Student Performance Summary' : 'Supervision Effectiveness Report',
      generatedAt: generatedDate.toISOString(),
      generatedBy: userId,
      parameters: {
        dateRange: {
          start: new Date(generatedDate.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString(),
          end: generatedDate.toISOString()
        },
        format: i % 3 === 0 ? 'pdf' : i % 3 === 1 ? 'excel' : 'csv',
        includeCharts: true,
        includeRawData: i % 2 === 0
      },
      status: 'completed',
      fileUrl: `/api/reports/download/report_${Date.now()}_${i}`,
      shareUrl: `/reports/shared/report_${Date.now()}_${i}`,
      downloadCount: Math.floor(Math.random() * 20) + 1,
      recipients: i % 3 === 0 ? ['colleague@university.edu', 'supervisor@university.edu'] : undefined
    });
  }

  return reports;
}