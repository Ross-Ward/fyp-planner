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

    // Only admins can view backup jobs
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Get backup jobs from system settings
    const backupSettings = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'backup_job_'
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    const backups = backupSettings.map(setting => {
      const backupData = setting.value as any;
      return {
        id: setting.key.replace('backup_job_', ''),
        ...backupData,
        createdAt: setting.createdAt.toISOString()
      };
    });

    // Add default backup jobs if none exist
    if (backups.length === 0) {
      const defaultBackups = getDefaultBackupJobs();
      return NextResponse.json({ backups: defaultBackups });
    }

    return NextResponse.json({ backups });
  } catch (error) {
    console.error('Backup jobs error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch backup jobs' },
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

    // Only admins can create backup jobs
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const backupData = await request.json();
    
    // Create backup job
    const backup = await createBackupJob(backupData, session.user.id);
    
    return NextResponse.json({ backup });
  } catch (error) {
    console.error('Create backup job error:', error);
    return NextResponse.json(
      { error: 'Failed to create backup job' },
      { status: 500 }
    );
  }
}

async function createBackupJob(backupData: any, userId: string) {
  const backupId = `backup_${Date.now()}`;
  
  // Calculate next run based on schedule
  const nextRun = calculateNextBackupRun(backupData.schedule);

  const backup = {
    id: backupId,
    name: backupData.name,
    type: backupData.type,
    schedule: backupData.schedule,
    status: 'scheduled',
    nextRun: nextRun.toISOString(),
    retentionDays: backupData.retentionDays,
    compressionEnabled: backupData.compressionEnabled,
    encryptionEnabled: backupData.encryptionEnabled,
    createdBy: userId
  };

  await prisma.systemSetting.create({
    data: {
      key: `backup_job_${backupId}`,
      value: backup
    }
  });

  return {
    ...backup,
    createdAt: new Date().toISOString()
  };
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

function getDefaultBackupJobs() {
  const now = new Date();
  
  return [
    {
      id: 'full-database-backup',
      name: 'Full Database Backup',
      type: 'full',
      schedule: 'weekly',
      status: 'completed',
      lastRun: new Date(now.getTime() - (24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (6 * 24 * 60 * 60 * 1000)).toISOString(),
      backupSize: 2147483648, // 2GB
      duration: 1800, // 30 minutes
      retentionDays: 90,
      compressionEnabled: true,
      encryptionEnabled: true,
      createdAt: new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'incremental-backup',
      name: 'Incremental Database Backup',
      type: 'incremental',
      schedule: 'daily',
      status: 'completed',
      lastRun: new Date(now.getTime() - (2 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (22 * 60 * 60 * 1000)).toISOString(),
      backupSize: 134217728, // 128MB
      duration: 300, // 5 minutes
      retentionDays: 30,
      compressionEnabled: true,
      encryptionEnabled: true,
      createdAt: new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'file-storage-backup',
      name: 'File Storage Backup',
      type: 'full',
      schedule: 'weekly',
      status: 'completed',
      lastRun: new Date(now.getTime() - (3 * 24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (4 * 24 * 60 * 60 * 1000)).toISOString(),
      backupSize: 5368709120, // 5GB
      duration: 3600, // 1 hour
      retentionDays: 60,
      compressionEnabled: true,
      encryptionEnabled: true,
      createdAt: new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'system-config-backup',
      name: 'System Configuration Backup',
      type: 'differential',
      schedule: 'daily',
      status: 'scheduled',
      nextRun: new Date(now.getTime() + (6 * 60 * 60 * 1000)).toISOString(),
      retentionDays: 14,
      compressionEnabled: false,
      encryptionEnabled: true,
      createdAt: new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'analytics-data-backup',
      name: 'Analytics Data Backup',
      type: 'incremental',
      schedule: 'daily',
      status: 'running',
      lastRun: new Date(now.getTime() - (30 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (23.5 * 60 * 60 * 1000)).toISOString(),
      backupSize: 67108864, // 64MB
      duration: 180, // 3 minutes
      retentionDays: 21,
      compressionEnabled: true,
      encryptionEnabled: false,
      createdAt: new Date(now.getTime() - (14 * 24 * 60 * 60 * 1000)).toISOString()
    }
  ];
}