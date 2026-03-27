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

    // Only admins can view archival policies
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Get archival policies from system settings
    const policySettings = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'archival_policy_'
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    const policies = policySettings.map(setting => {
      const policyData = setting.value as any;
      return {
        id: setting.key.replace('archival_policy_', ''),
        ...policyData,
        createdAt: setting.createdAt.toISOString(),
        updatedAt: setting.updatedAt.toISOString()
      };
    });

    // Add default policies if none exist
    if (policies.length === 0) {
      const defaultPolicies = getDefaultArchivalPolicies();
      return NextResponse.json({ policies: defaultPolicies });
    }

    return NextResponse.json({ policies });
  } catch (error) {
    console.error('Archival policies error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch archival policies' },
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

    // Only admins can create archival policies
    if (session.user.role !== UserRole.ADMIN) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const policyData = await request.json();
    
    // Create archival policy
    const policy = await createArchivalPolicy(policyData, session.user.id);
    
    return NextResponse.json({ policy });
  } catch (error) {
    console.error('Create archival policy error:', error);
    return NextResponse.json(
      { error: 'Failed to create archival policy' },
      { status: 500 }
    );
  }
}

async function createArchivalPolicy(policyData: any, userId: string) {
  const policyId = `policy_${Date.now()}`;
  
  // Calculate next run date if auto-archive is enabled
  let nextRun = null;
  if (policyData.autoArchive) {
    nextRun = new Date();
    nextRun.setDate(nextRun.getDate() + 1); // Run daily
  }

  const policy = {
    id: policyId,
    name: policyData.name,
    description: policyData.description,
    dataTypes: policyData.dataTypes,
    retentionPeriod: policyData.retentionPeriod,
    archiveAfter: policyData.archiveAfter,
    deleteAfter: policyData.deleteAfter,
    compressionLevel: policyData.compressionLevel,
    encryptionEnabled: policyData.encryptionEnabled,
    autoArchive: policyData.autoArchive,
    status: 'active',
    nextRun: nextRun?.toISOString(),
    createdBy: userId
  };

  await prisma.systemSetting.create({
    data: {
      key: `archival_policy_${policyId}`,
      value: policy
    }
  });

  return {
    ...policy,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

function getDefaultArchivalPolicies() {
  const now = new Date();
  
  return [
    {
      id: 'student-data-policy',
      name: 'Student Data Retention',
      description: 'Retention policy for student academic records and personal data',
      dataTypes: ['users', 'projects', 'submissions', 'feedback'],
      retentionPeriod: 2555, // 7 years
      archiveAfter: 365, // 1 year
      deleteAfter: 2555, // 7 years
      compressionLevel: 'high',
      encryptionEnabled: true,
      autoArchive: true,
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lastRun: new Date(now.getTime() - (24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'communication-policy',
      name: 'Communication Data Retention',
      description: 'Retention policy for messages, meetings, and notifications',
      dataTypes: ['communications'],
      retentionPeriod: 1095, // 3 years
      archiveAfter: 180, // 6 months
      deleteAfter: 1095, // 3 years
      compressionLevel: 'medium',
      encryptionEnabled: true,
      autoArchive: true,
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lastRun: new Date(now.getTime() - (24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'analytics-policy',
      name: 'Analytics Data Retention',
      description: 'Retention policy for usage analytics and performance metrics',
      dataTypes: ['analytics', 'system_logs'],
      retentionPeriod: 730, // 2 years
      archiveAfter: 90, // 3 months
      deleteAfter: 730, // 2 years
      compressionLevel: 'high',
      encryptionEnabled: false,
      autoArchive: true,
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lastRun: new Date(now.getTime() - (24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (24 * 60 * 60 * 1000)).toISOString()
    },
    {
      id: 'file-storage-policy',
      name: 'File Storage Retention',
      description: 'Retention policy for uploaded files and documents',
      dataTypes: ['files'],
      retentionPeriod: 1825, // 5 years
      archiveAfter: 365, // 1 year
      deleteAfter: 1825, // 5 years
      compressionLevel: 'high',
      encryptionEnabled: true,
      autoArchive: false, // Manual archival for files
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    },
    {
      id: 'system-config-policy',
      name: 'System Configuration Retention',
      description: 'Retention policy for system settings and configurations',
      dataTypes: ['configurations'],
      retentionPeriod: 1095, // 3 years
      archiveAfter: 365, // 1 year
      deleteAfter: 1095, // 3 years
      compressionLevel: 'low',
      encryptionEnabled: true,
      autoArchive: true,
      status: 'active',
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      lastRun: new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000)).toISOString(),
      nextRun: new Date(now.getTime() + (7 * 24 * 60 * 60 * 1000)).toISOString()
    }
  ];
}