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

    const { templateId, schedule } = await request.json();

    if (!templateId || !schedule) {
      return NextResponse.json({ error: 'Template ID and schedule required' }, { status: 400 });
    }

    // Get the template
    const templateSetting = await prisma.systemSetting.findUnique({
      where: {
        key: `report_template_${templateId}`
      }
    });

    if (!templateSetting) {
      return NextResponse.json({ error: 'Template not found' }, { status: 404 });
    }

    const templateData = templateSetting.value as any;

    // Update template with schedule
    await prisma.systemSetting.update({
      where: {
        key: `report_template_${templateId}`
      },
      data: {
        value: {
          ...templateData,
          schedule: {
            ...schedule,
            updatedBy: session.user.id,
            updatedAt: new Date().toISOString()
          }
        }
      }
    });

    // Create a scheduled job record
    if (schedule.enabled) {
      await prisma.systemSetting.upsert({
        where: {
          key: `scheduled_report_${templateId}`
        },
        update: {
          value: {
            templateId,
            templateName: templateData.name,
            schedule,
            createdBy: session.user.id,
            nextRun: calculateNextRun(schedule),
            status: 'active'
          }
        },
        create: {
          key: `scheduled_report_${templateId}`,
          value: {
            templateId,
            templateName: templateData.name,
            schedule,
            createdBy: session.user.id,
            nextRun: calculateNextRun(schedule),
            status: 'active'
          }
        }
      });
    } else {
      // Remove scheduled job if disabled
      await prisma.systemSetting.deleteMany({
        where: {
          key: `scheduled_report_${templateId}`
        }
      });
    }

    return NextResponse.json({ 
      success: true, 
      message: schedule.enabled ? 'Report scheduled successfully' : 'Report schedule disabled'
    });
  } catch (error) {
    console.error('Schedule report error:', error);
    return NextResponse.json(
      { error: 'Failed to schedule report' },
      { status: 500 }
    );
  }
}

function calculateNextRun(schedule: any): string {
  const now = new Date();
  let nextRun = new Date(now);

  switch (schedule.frequency) {
    case 'daily':
      nextRun.setDate(now.getDate() + 1);
      if (schedule.time) {
        const [hours, minutes] = schedule.time.split(':');
        nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }
      break;

    case 'weekly':
      const daysUntilNext = (schedule.dayOfWeek - now.getDay() + 7) % 7;
      nextRun.setDate(now.getDate() + (daysUntilNext || 7));
      if (schedule.time) {
        const [hours, minutes] = schedule.time.split(':');
        nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }
      break;

    case 'monthly':
      nextRun.setMonth(now.getMonth() + 1);
      if (schedule.dayOfMonth) {
        nextRun.setDate(schedule.dayOfMonth);
      }
      if (schedule.time) {
        const [hours, minutes] = schedule.time.split(':');
        nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }
      break;

    case 'quarterly':
      nextRun.setMonth(now.getMonth() + 3);
      if (schedule.dayOfMonth) {
        nextRun.setDate(schedule.dayOfMonth);
      }
      if (schedule.time) {
        const [hours, minutes] = schedule.time.split(':');
        nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }
      break;

    case 'annually':
      nextRun.setFullYear(now.getFullYear() + 1);
      if (schedule.dayOfMonth) {
        nextRun.setDate(schedule.dayOfMonth);
      }
      if (schedule.time) {
        const [hours, minutes] = schedule.time.split(':');
        nextRun.setHours(parseInt(hours), parseInt(minutes), 0, 0);
      }
      break;

    default:
      // For custom schedules, set to next day by default
      nextRun.setDate(now.getDate() + 1);
  }

  return nextRun.toISOString();
}