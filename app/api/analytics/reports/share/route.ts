import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { reportId, recipients, message } = await request.json();

    if (!reportId || !recipients || recipients.length === 0) {
      return NextResponse.json({ error: 'Report ID and recipients required' }, { status: 400 });
    }

    // Get the report
    const reportSetting = await prisma.systemSetting.findUnique({
      where: {
        key: `generated_report_${reportId}`
      }
    });

    if (!reportSetting) {
      return NextResponse.json({ error: 'Report not found' }, { status: 404 });
    }

    const reportData = reportSetting.value as any;

    // Check if user has permission to share this report
    if (reportData.generatedBy !== session.user.id && session.user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Permission denied' }, { status: 403 });
    }

    // Update report with recipients
    await prisma.systemSetting.update({
      where: {
        key: `generated_report_${reportId}`
      },
      data: {
        value: {
          ...reportData,
          recipients: [...(reportData.recipients || []), ...recipients],
          sharedAt: new Date().toISOString(),
          sharedBy: session.user.id,
          shareMessage: message
        }
      }
    });

    // In a real implementation, you would send emails to recipients here
    // For now, we'll just simulate the sharing process
    
    // Create share notifications for each recipient
    for (const recipient of recipients) {
      // Create a notification record (simplified)
      await prisma.systemSetting.create({
        data: {
          key: `share_notification_${Date.now()}_${recipient}`,
          value: {
            type: 'report_shared',
            reportId,
            reportName: reportData.templateName,
            sharedBy: session.user.email,
            recipient,
            message,
            createdAt: new Date().toISOString()
          }
        }
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: `Report shared with ${recipients.length} recipient(s)` 
    });
  } catch (error) {
    console.error('Share report error:', error);
    return NextResponse.json(
      { error: 'Failed to share report' },
      { status: 500 }
    );
  }
}