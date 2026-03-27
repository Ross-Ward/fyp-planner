import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const jobId = params.id;

    // Get the export job
    const jobSetting = await prisma.systemSetting.findUnique({
      where: {
        key: `export_job_${jobId}`
      }
    });

    if (!jobSetting) {
      return NextResponse.json({ error: 'Export job not found' }, { status: 404 });
    }

    const jobData = jobSetting.value as any;

    // Check access permissions
    const hasAccess = 
      jobData.requestedBy === session.user.id ||
      session.user.role === 'ADMIN';

    if (!hasAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Check if job is completed
    if (jobData.status !== 'completed') {
      return NextResponse.json({ error: 'Export job not completed' }, { status: 400 });
    }

    // Check if export has expired
    if (jobData.expiresAt && new Date(jobData.expiresAt) < new Date()) {
      return NextResponse.json({ error: 'Export has expired' }, { status: 410 });
    }

    // Generate the export data based on job configuration
    const exportData = await generateExportData(jobData);

    // Update download count
    await prisma.systemSetting.update({
      where: {
        key: `export_job_${jobId}`
      },
      data: {
        value: {
          ...jobData,
          downloadCount: (jobData.downloadCount || 0) + 1,
          lastDownloaded: new Date().toISOString()
        }
      }
    });

    // Set appropriate headers based on format
    const headers = getExportHeaders(jobData.format, jobData.name);

    return new NextResponse(exportData.content, {
      headers
    });
  } catch (error) {
    console.error('Download export error:', error);
    return NextResponse.json(
      { error: 'Failed to download export' },
      { status: 500 }
    );
  }
}

async function generateExportData(jobData: any) {
  const exportData: any = {
    metadata: {
      jobId: jobData.id,
      jobName: jobData.name,
      description: jobData.description,
      dataTypes: jobData.dataTypes,
      format: jobData.format,
      dateRange: jobData.dateRange,
      generatedAt: new Date().toISOString(),
      requestedBy: jobData.requestedBy
    },
    data: {}
  };

  // Generate data for each requested data type
  for (const dataType of jobData.dataTypes) {
    exportData.data[dataType] = await generateDataForType(dataType, jobData);
  }

  // Format the data according to the requested format
  return formatExportData(exportData, jobData.format);
}

async function generateDataForType(dataType: string, jobData: any) {
  const startDate = new Date(jobData.dateRange.start);
  const endDate = new Date(jobData.dateRange.end);

  switch (dataType) {
    case 'users':
      return await generateUserData(startDate, endDate);
    case 'projects':
      return await generateProjectData(startDate, endDate);
    case 'submissions':
      return await generateSubmissionData(startDate, endDate);
    case 'feedback':
      return await generateFeedbackData(startDate, endDate);
    case 'communications':
      return await generateCommunicationData(startDate, endDate);
    case 'analytics':
      return await generateAnalyticsData(startDate, endDate);
    case 'files':
      return await generateFileData(startDate, endDate);
    case 'system_logs':
      return await generateSystemLogData(startDate, endDate);
    case 'configurations':
      return await generateConfigurationData(startDate, endDate);
    default:
      return { message: `Data type ${dataType} not supported` };
  }
}

async function generateUserData(startDate: Date, endDate: Date) {
  // In a real implementation, this would query the actual database
  // For now, return sample data
  return [
    {
      id: 'user_001',
      email: 'student1@university.edu',
      firstName: 'John',
      lastName: 'Doe',
      role: 'STUDENT',
      createdAt: '2024-01-15T10:00:00Z',
      lastLoginAt: '2024-06-15T14:30:00Z',
      preferences: {
        theme: 'light',
        notifications: true
      }
    },
    {
      id: 'user_002',
      email: 'lecturer1@university.edu',
      firstName: 'Dr. Jane',
      lastName: 'Smith',
      role: 'LECTURER',
      createdAt: '2024-01-10T09:00:00Z',
      lastLoginAt: '2024-06-15T16:45:00Z',
      preferences: {
        theme: 'dark',
        notifications: true
      }
    }
  ];
}

async function generateProjectData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'project_001',
      title: 'Machine Learning in Healthcare',
      description: 'Research project on ML applications in medical diagnosis',
      status: 'IN_PROGRESS',
      studentId: 'user_001',
      lecturerId: 'user_002',
      startDate: '2024-02-01T00:00:00Z',
      endDate: '2024-12-01T00:00:00Z',
      progressPercentage: 65,
      createdAt: '2024-02-01T10:00:00Z'
    }
  ];
}

async function generateSubmissionData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'submission_001',
      title: 'Literature Review',
      projectId: 'project_001',
      studentId: 'user_001',
      status: 'GRADED',
      submittedAt: '2024-03-15T14:00:00Z',
      grade: 85,
      maxGrade: 100,
      feedback: 'Excellent work on the literature review. Good analysis of current research.'
    }
  ];
}

async function generateFeedbackData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'feedback_001',
      submissionId: 'submission_001',
      lecturerId: 'user_002',
      content: 'Excellent work on the literature review. Good analysis of current research.',
      score: 85,
      createdAt: '2024-03-16T10:00:00Z'
    }
  ];
}

async function generateCommunicationData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'message_001',
      senderId: 'user_001',
      receiverId: 'user_002',
      content: 'Hi Dr. Smith, I have a question about the methodology section.',
      sentAt: '2024-03-10T15:30:00Z',
      read: true
    }
  ];
}

async function generateAnalyticsData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'analytics_001',
      userId: 'user_001',
      event: 'project_viewed',
      timestamp: '2024-06-15T14:30:00Z',
      data: {
        projectId: 'project_001',
        duration: 1800
      }
    }
  ];
}

async function generateFileData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'file_001',
      filename: 'literature_review.pdf',
      originalName: 'Literature Review - Final.pdf',
      mimeType: 'application/pdf',
      size: 2048576,
      uploaderId: 'user_001',
      projectId: 'project_001',
      uploadedAt: '2024-03-15T13:45:00Z'
    }
  ];
}

async function generateSystemLogData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'log_001',
      level: 'INFO',
      message: 'User login successful',
      userId: 'user_001',
      timestamp: '2024-06-15T14:30:00Z',
      metadata: {
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      }
    }
  ];
}

async function generateConfigurationData(startDate: Date, endDate: Date) {
  return [
    {
      id: 'config_001',
      key: 'notification_settings',
      value: {
        emailEnabled: true,
        pushEnabled: false,
        frequency: 'daily'
      },
      updatedAt: '2024-06-01T10:00:00Z'
    }
  ];
}

function formatExportData(exportData: any, format: string) {
  switch (format) {
    case 'json':
      return {
        content: Buffer.from(JSON.stringify(exportData, null, 2), 'utf-8')
      };
    
    case 'csv':
      return {
        content: Buffer.from(convertToCSV(exportData), 'utf-8')
      };
    
    case 'xml':
      return {
        content: Buffer.from(convertToXML(exportData), 'utf-8')
      };
    
    case 'excel':
      // In a real implementation, you would use a library like exceljs
      return {
        content: Buffer.from(convertToCSV(exportData), 'utf-8')
      };
    
    case 'sql':
      return {
        content: Buffer.from(convertToSQL(exportData), 'utf-8')
      };
    
    default:
      return {
        content: Buffer.from(JSON.stringify(exportData, null, 2), 'utf-8')
      };
  }
}

function convertToCSV(exportData: any): string {
  let csvContent = `Export: ${exportData.metadata.jobName}\n`;
  csvContent += `Generated: ${exportData.metadata.generatedAt}\n\n`;

  for (const [dataType, data] of Object.entries(exportData.data)) {
    csvContent += `${dataType.toUpperCase()}\n`;
    
    if (Array.isArray(data) && data.length > 0) {
      const headers = Object.keys(data[0]);
      csvContent += headers.join(',') + '\n';
      
      for (const row of data) {
        csvContent += headers.map(header => {
          const value = row[header];
          return typeof value === 'object' ? JSON.stringify(value) : value;
        }).join(',') + '\n';
      }
    }
    
    csvContent += '\n';
  }

  return csvContent;
}

function convertToXML(exportData: any): string {
  let xmlContent = '<?xml version="1.0" encoding="UTF-8"?>\n';
  xmlContent += '<export>\n';
  xmlContent += `  <metadata>\n`;
  xmlContent += `    <jobName>${exportData.metadata.jobName}</jobName>\n`;
  xmlContent += `    <generatedAt>${exportData.metadata.generatedAt}</generatedAt>\n`;
  xmlContent += `  </metadata>\n`;
  xmlContent += `  <data>\n`;

  for (const [dataType, data] of Object.entries(exportData.data)) {
    xmlContent += `    <${dataType}>\n`;
    
    if (Array.isArray(data)) {
      for (const item of data) {
        xmlContent += `      <item>\n`;
        for (const [key, value] of Object.entries(item)) {
          xmlContent += `        <${key}>${typeof value === 'object' ? JSON.stringify(value) : value}</${key}>\n`;
        }
        xmlContent += `      </item>\n`;
      }
    }
    
    xmlContent += `    </${dataType}>\n`;
  }

  xmlContent += `  </data>\n`;
  xmlContent += '</export>';

  return xmlContent;
}

function convertToSQL(exportData: any): string {
  let sqlContent = `-- Export: ${exportData.metadata.jobName}\n`;
  sqlContent += `-- Generated: ${exportData.metadata.generatedAt}\n\n`;

  for (const [dataType, data] of Object.entries(exportData.data)) {
    if (Array.isArray(data) && data.length > 0) {
      const tableName = dataType;
      const columns = Object.keys(data[0]);
      
      sqlContent += `-- Table: ${tableName}\n`;
      sqlContent += `CREATE TABLE IF NOT EXISTS ${tableName} (\n`;
      sqlContent += columns.map(col => `  ${col} TEXT`).join(',\n');
      sqlContent += '\n);\n\n';
      
      for (const row of data) {
        const values = columns.map(col => {
          const value = row[col];
          return typeof value === 'string' ? `'${value.replace(/'/g, "''")}'` : 
                 typeof value === 'object' ? `'${JSON.stringify(value).replace(/'/g, "''")}'` : 
                 value;
        });
        
        sqlContent += `INSERT INTO ${tableName} (${columns.join(', ')}) VALUES (${values.join(', ')});\n`;
      }
      
      sqlContent += '\n';
    }
  }

  return sqlContent;
}

function getExportHeaders(format: string, jobName: string) {
  const sanitizedName = jobName.replace(/[^a-zA-Z0-9]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `${sanitizedName}_${timestamp}`;

  switch (format) {
    case 'json':
      return {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="${filename}.json"`
      };
    case 'csv':
      return {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}.csv"`
      };
    case 'xml':
      return {
        'Content-Type': 'application/xml',
        'Content-Disposition': `attachment; filename="${filename}.xml"`
      };
    case 'excel':
      return {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}.xlsx"`
      };
    case 'sql':
      return {
        'Content-Type': 'application/sql',
        'Content-Disposition': `attachment; filename="${filename}.sql"`
      };
    default:
      return {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${filename}"`
      };
  }
}