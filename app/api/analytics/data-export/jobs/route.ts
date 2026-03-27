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

    // Get export jobs from system settings
    const jobSettings = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: 'export_job_'
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    const jobs = jobSettings.map(setting => {
      const jobData = setting.value as any;
      return {
        id: setting.key.replace('export_job_', ''),
        ...jobData,
        createdAt: setting.createdAt.toISOString()
      };
    }).filter(job => {
      // Filter based on user access
      if (session.user.role === UserRole.ADMIN) return true;
      if (job.requestedBy === session.user.id) return true;
      return false;
    });

    // Add sample jobs if none exist
    if (jobs.length === 0) {
      const sampleJobs = generateSampleExportJobs(session.user.id);
      return NextResponse.json({ jobs: sampleJobs });
    }

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error('Export jobs error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch export jobs' },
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

    const jobData = await request.json();
    
    // Create export job
    const job = await createExportJob(jobData, session.user.id);
    
    return NextResponse.json({ job });
  } catch (error) {
    console.error('Create export job error:', error);
    return NextResponse.json(
      { error: 'Failed to create export job' },
      { status: 500 }
    );
  }
}

async function createExportJob(jobData: any, userId: string) {
  const jobId = `job_${Date.now()}`;
  
  // Calculate expiration date (30 days from now)
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 30);

  const job = {
    id: jobId,
    name: jobData.name,
    description: jobData.description,
    dataTypes: jobData.dataTypes,
    format: jobData.format,
    dateRange: jobData.dateRange,
    filters: jobData.filters || {},
    status: 'pending',
    progress: 0,
    requestedBy: userId,
    expiresAt: expiresAt.toISOString(),
    downloadUrl: `/api/analytics/data-export/jobs/${jobId}/download`
  };

  await prisma.systemSetting.create({
    data: {
      key: `export_job_${jobId}`,
      value: job
    }
  });

  // Start processing the job (in a real implementation, this would be queued)
  processExportJob(jobId);

  return {
    ...job,
    createdAt: new Date().toISOString()
  };
}

async function processExportJob(jobId: string) {
  // Simulate job processing
  setTimeout(async () => {
    try {
      // Update job status to processing
      const jobSetting = await prisma.systemSetting.findUnique({
        where: { key: `export_job_${jobId}` }
      });

      if (jobSetting) {
        const jobData = jobSetting.value as any;
        
        // Simulate progress updates
        for (let progress = 10; progress <= 100; progress += 10) {
          await prisma.systemSetting.update({
            where: { key: `export_job_${jobId}` },
            data: {
              value: {
                ...jobData,
                status: progress === 100 ? 'completed' : 'processing',
                progress,
                ...(progress === 100 && {
                  completedAt: new Date().toISOString(),
                  fileSize: Math.floor(Math.random() * 10000000) + 1000000 // Random file size
                })
              }
            }
          });

          // Wait 2 seconds between updates
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    } catch (error) {
      console.error('Export job processing error:', error);
      
      // Mark job as failed
      await prisma.systemSetting.update({
        where: { key: `export_job_${jobId}` },
        data: {
          value: {
            status: 'failed',
            progress: 0,
            error: 'Processing failed'
          }
        }
      });
    }
  }, 1000);
}

function generateSampleExportJobs(userId: string) {
  const now = new Date();
  const jobs = [];

  for (let i = 0; i < 5; i++) {
    const createdDate = new Date(now.getTime() - (i * 2 * 24 * 60 * 60 * 1000));
    const status = i === 0 ? 'processing' : i === 1 ? 'pending' : 'completed';
    
    jobs.push({
      id: `job_${Date.now()}_${i}`,
      name: `Export Job ${i + 1}`,
      description: `Sample export job for ${['user data', 'project data', 'analytics data'][i % 3]}`,
      dataTypes: [['users', 'projects'], ['submissions', 'feedback'], ['analytics', 'system_logs']][i % 3],
      format: ['json', 'csv', 'excel'][i % 3],
      dateRange: {
        start: new Date(createdDate.getTime() - (30 * 24 * 60 * 60 * 1000)).toISOString(),
        end: createdDate.toISOString()
      },
      filters: {},
      status,
      progress: status === 'processing' ? 45 : status === 'completed' ? 100 : 0,
      createdAt: createdDate.toISOString(),
      completedAt: status === 'completed' ? createdDate.toISOString() : undefined,
      fileSize: status === 'completed' ? Math.floor(Math.random() * 10000000) + 1000000 : undefined,
      downloadUrl: `/api/analytics/data-export/jobs/job_${Date.now()}_${i}/download`,
      expiresAt: new Date(createdDate.getTime() + (30 * 24 * 60 * 60 * 1000)).toISOString(),
      requestedBy: userId
    });
  }

  return jobs;
}