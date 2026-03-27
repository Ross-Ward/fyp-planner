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

    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'pdf';
    const reportId = params.id;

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

    // Check access permissions
    const hasAccess = 
      reportData.generatedBy === session.user.id ||
      reportData.recipients?.includes(session.user.email) ||
      session.user.role === 'ADMIN';

    if (!hasAccess) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    // Update download count
    await prisma.systemSetting.update({
      where: {
        key: `generated_report_${reportId}`
      },
      data: {
        value: {
          ...reportData,
          downloadCount: (reportData.downloadCount || 0) + 1,
          lastDownloaded: new Date().toISOString()
        }
      }
    });

    // Generate the export based on format
    const exportData = await generateExport(reportData, format);

    // Set appropriate headers based on format
    const headers = getExportHeaders(format, reportData.templateName);

    return new NextResponse(exportData.content, {
      headers
    });
  } catch (error) {
    console.error('Export report error:', error);
    return NextResponse.json(
      { error: 'Failed to export report' },
      { status: 500 }
    );
  }
}

async function generateExport(reportData: any, format: string) {
  switch (format) {
    case 'pdf':
      return generatePDFExport(reportData);
    case 'excel':
      return generateExcelExport(reportData);
    case 'csv':
      return generateCSVExport(reportData);
    case 'html':
      return generateHTMLExport(reportData);
    case 'png':
      return generateImageExport(reportData);
    default:
      throw new Error(`Unsupported export format: ${format}`);
  }
}

function getExportHeaders(format: string, templateName: string) {
  const sanitizedName = templateName.replace(/[^a-zA-Z0-9]/g, '_');
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `${sanitizedName}_${timestamp}`;

  switch (format) {
    case 'pdf':
      return {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}.pdf"`
      };
    case 'excel':
      return {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}.xlsx"`
      };
    case 'csv':
      return {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="${filename}.csv"`
      };
    case 'html':
      return {
        'Content-Type': 'text/html',
        'Content-Disposition': `attachment; filename="${filename}.html"`
      };
    case 'png':
      return {
        'Content-Type': 'image/png',
        'Content-Disposition': `attachment; filename="${filename}.png"`
      };
    default:
      return {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${filename}"`
      };
  }
}

async function generatePDFExport(reportData: any) {
  // In a real implementation, you would use a PDF generation library like puppeteer or jsPDF
  // For now, we'll return a simple text representation
  
  const content = `
# ${reportData.metadata.title}

Generated: ${new Date(reportData.metadata.generatedAt).toLocaleString()}
Description: ${reportData.metadata.description}

${reportData.sections.map((section: any) => `
## ${section.title}

${JSON.stringify(section.data, null, 2)}
`).join('\n')}
  `;

  return {
    content: Buffer.from(content, 'utf-8')
  };
}

async function generateExcelExport(reportData: any) {
  // In a real implementation, you would use a library like exceljs
  // For now, we'll return CSV-like content
  
  let csvContent = `Report: ${reportData.metadata.title}\n`;
  csvContent += `Generated: ${new Date(reportData.metadata.generatedAt).toLocaleString()}\n\n`;

  for (const section of reportData.sections) {
    csvContent += `${section.title}\n`;
    
    if (section.data.chartData) {
      // Convert chart data to CSV format
      const data = section.data.chartData;
      if (data.length > 0) {
        const headers = Object.keys(data[0]);
        csvContent += headers.join(',') + '\n';
        
        for (const row of data) {
          csvContent += headers.map(header => row[header]).join(',') + '\n';
        }
      }
    } else if (section.data.rows) {
      // Handle table data
      if (section.data.headers) {
        csvContent += section.data.headers.join(',') + '\n';
      }
      
      for (const row of section.data.rows) {
        csvContent += row.join(',') + '\n';
      }
    } else {
      // Handle metric data
      csvContent += JSON.stringify(section.data, null, 2) + '\n';
    }
    
    csvContent += '\n';
  }

  return {
    content: Buffer.from(csvContent, 'utf-8')
  };
}

async function generateCSVExport(reportData: any) {
  let csvContent = `Report,${reportData.metadata.title}\n`;
  csvContent += `Generated,${new Date(reportData.metadata.generatedAt).toLocaleString()}\n\n`;

  for (const section of reportData.sections) {
    csvContent += `Section,${section.title}\n`;
    
    if (section.data.chartData) {
      const data = section.data.chartData;
      if (data.length > 0) {
        const headers = Object.keys(data[0]);
        csvContent += headers.join(',') + '\n';
        
        for (const row of data) {
          csvContent += headers.map(header => row[header]).join(',') + '\n';
        }
      }
    } else if (section.data.rows) {
      if (section.data.headers) {
        csvContent += section.data.headers.join(',') + '\n';
      }
      
      for (const row of section.data.rows) {
        csvContent += row.join(',') + '\n';
      }
    }
    
    csvContent += '\n';
  }

  return {
    content: Buffer.from(csvContent, 'utf-8')
  };
}

async function generateHTMLExport(reportData: any) {
  const htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${reportData.metadata.title}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; }
        h1 { color: #333; border-bottom: 2px solid #007bff; padding-bottom: 10px; }
        h2 { color: #555; margin-top: 30px; }
        .metadata { background: #f8f9fa; padding: 15px; border-radius: 5px; margin-bottom: 30px; }
        table { border-collapse: collapse; width: 100%; margin: 20px 0; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        .metric { display: inline-block; margin: 10px; padding: 15px; background: #e9ecef; border-radius: 5px; }
    </style>
</head>
<body>
    <h1>${reportData.metadata.title}</h1>
    
    <div class="metadata">
        <p><strong>Generated:</strong> ${new Date(reportData.metadata.generatedAt).toLocaleString()}</p>
        <p><strong>Description:</strong> ${reportData.metadata.description}</p>
    </div>

    ${reportData.sections.map((section: any) => `
        <h2>${section.title}</h2>
        ${renderSectionHTML(section)}
    `).join('')}
</body>
</html>
  `;

  return {
    content: Buffer.from(htmlContent, 'utf-8')
  };
}

function renderSectionHTML(section: any) {
  if (section.data.chartData) {
    // Render chart data as table
    const data = section.data.chartData;
    if (data.length > 0) {
      const headers = Object.keys(data[0]);
      return `
        <table>
          <thead>
            <tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${data.map((row: any) => `
              <tr>${headers.map(h => `<td>${row[h]}</td>`).join('')}</tr>
            `).join('')}
          </tbody>
        </table>
      `;
    }
  } else if (section.data.rows) {
    // Render table data
    return `
      <table>
        ${section.data.headers ? `
          <thead>
            <tr>${section.data.headers.map((h: string) => `<th>${h}</th>`).join('')}</tr>
          </thead>
        ` : ''}
        <tbody>
          ${section.data.rows.map((row: any[]) => `
            <tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } else {
    // Render metrics
    return `
      <div>
        ${Object.entries(section.data).map(([key, value]) => `
          <div class="metric">
            <strong>${key}:</strong> ${value}
          </div>
        `).join('')}
      </div>
    `;
  }
}

async function generateImageExport(reportData: any) {
  // In a real implementation, you would use a library like puppeteer to generate images
  // For now, we'll return a placeholder
  
  const svgContent = `
    <svg width="800" height="600" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="white"/>
      <text x="400" y="50" text-anchor="middle" font-size="24" font-family="Arial">
        ${reportData.metadata.title}
      </text>
      <text x="400" y="100" text-anchor="middle" font-size="14" font-family="Arial" fill="gray">
        Generated: ${new Date(reportData.metadata.generatedAt).toLocaleString()}
      </text>
      <text x="50" y="150" font-size="16" font-family="Arial">
        Report sections: ${reportData.sections.length}
      </text>
    </svg>
  `;

  return {
    content: Buffer.from(svgContent, 'utf-8')
  };
}