import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { UserRole } from '@prisma/client';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Only admins can run backup jobs
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const backupId = params.id;

    // Get the backup job
    const backupSetting = await prisma.systemSetting.findUnique({
      where: {
        key: `backup_job_${backupId}`
      }
    });

    if (!backupSetting) {
      return NextResponse.json({ error: 'Backup job not found' }, { status: 404 });
    }

    const backupData = backupSetting.value as any;

    // Check if backup is already running
    if (backupData.status === 'running') {
      return NextResponse.json({ error: 'Backup job is already running' }, { status: 400 });
    }

    // Update backup status to running
    await prisma.systemSetting.update({
      where: {
        key: `backup_job_${backupId}`
      },
      data: {
        value: {
          ...backupData,
          status: 'running',
          lastRun: new Date().toISOString()
        }
      }
    });

    // Start the backup process (simulate)
    runBackupProcess(backupId);

    return NextResponse.json({ 
      success: true, 
      message: 'Backup job started successfully' 
    });
  } catch (error) {
    console.error('Run backup error:', error);
    return NextResponse.json(
      { error: 'Failed to run backup job' },
      { status: 500 }
    );
  }
}

async function runBackupProcess(backupId: string) {
  const startTime = Date.now();
  
  try {
    // Simulate backup process
    await new Promise(resolve => setTimeout(resolve, 5000)); // 5 second simulation

    // Get current backup data
    const backupSetting = await prisma.systemSetting.findUnique({
      where: { key: `backup_job_${backupId}` }
    });

    if (backupSetting) {
      const backupData = backupSetting.value as any;
      const duration = Math.floor((Date.now() - startTime) / 1000);
      const backupSize = generateBackupSize(backupData.type);
      const nextRun = calculateNextBackupRun(backupData.schedule);

      // Update backup job with completion status
      await prisma.systemSetting.update({
        where: { key: `backup_job_${backupId}` },
        data: {
          value: {
            ...backupData,
            status: 'completed',
            duration,
            backupSize,
            nextRun: nextRun.toISOString(),
            lastRun: new Date().toISOString()
          }
        }
      });

      // Create audit log entry
      await prisma.analytics.create({
        data: {
          userId: backupData.createdBy || 'system',
          event: 'audit_log',
          timestamp: new Date(),
          data: {
            action: 'backup_job_executed',
            entityType: 'backup_job',
            entityId: backupId,
            userEmail: 'system',
            details: {
              backupName: backupData.name,
              type: backupData.type,
              duration,
              backupSize,
              status: 'completed'
            },
            ipAddress: 'system',
            userAgent: 'backup-service'
          }
        }
      });
    }
  } catch (error) {
    console.error('Backup process error:', error);
    
    // Mark backup as failed
    const backupSetting = await prisma.systemSetting.findUnique({
      where: { key: `backup_job_${backupId}` }
    });

    if (backupSetting) {
      const backupData = backupSetting.value as any;
      
      await prisma.systemSetting.update({
        where: { key: `backup_job_${backupId}` },
        data: {
          value: {
            ...backupData,
            status: 'failed',
            error: 'Backup process failed',
            lastRun: new Date().toISOString()
          }
        }
      });

      // Create audit log entry for failure
      await prisma.analytics.create({
        data: {
          userId: backupData.createdBy || 'system',
          event: 'audit_log',
          timestamp: new Date(),
          data: {
            action: 'backup_job_failed',
            entityType: 'backup_job',
            entityId: backupId,
            userEmail: 'system',
            details: {
              backupName: backupData.name,
              type: backupData.type,
              error: 'Backup process failed',
              status: 'failed'
            },
            ipAddress: 'system',
            userAgent: 'backup-service'
          }
        }
      });
    }
  }
}

function generateBackupSize(backupType: string): number {
  // Generate realistic backup sizes based on type
  switch (backupType) {
    case 'full':
      return Math.floor(Math.random() * 5000000000) + 1000000000; // 1-5GB
    case 'incremental':
      return Math.floor(Math.random() * 500000000) + 50000000; // 50-500MB
    case 'differential':
      return Math.floor(Math.random() * 1000000000) + 100000000; // 100MB-1GB
    default:
      return Math.floor(Math.random() * 1000000000) + 100000000;
  }
}

function calculateNextBackupRun(schedule: string): Date {
  const now = new Date();
  const nextRun = new Date(now);

  switch (schedule) {
    case 'daily':
      nextRun.setDate(now.getDate() + 1);
      nextRun.setHours(2, 0, 0, 0); // 2 AM
      break;
    case 'weekly':
      nextRun.setDate(now.getDate() + (7 - now.getDay())); // Next Sunday
      nextRun.setHours(1, 0, 0, 0); // 1 AM
      break;
    case 'monthly':
      nextRun.setMonth(now.getMonth() + 1, 1); // First day of next month
      nextRun.setHours(0, 0, 0, 0); // Midnight
      break;
    default:
      nextRun.setDate(now.getDate() + 1);
      nextRun.setHours(2, 0, 0, 0);
  }

  return nextRun;
}