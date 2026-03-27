// Test External Integration Connection

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../auth/[...nextauth]/route';
import { prisma } from '../../../../../lib/prisma';
import { GoogleCalendarClient } from '../../../../../lib/integrations/calendar/google-calendar';
import { ZoomClient } from '../../../../../lib/integrations/video/zoom-client';
import { EmailService } from '../../../../../lib/integrations/email/email-service';
import { CloudStorageService } from '../../../../../lib/integrations/storage/cloud-storage-service';
import { LibraryService } from '../../../../../lib/integrations/library/library-service';

// POST /api/integrations/[id]/test - Test integration connection
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const integration = await prisma.externalIntegration.findFirst({
      where: {
        id: params.id,
        userId: session.user.id
      }
    });

    if (!integration) {
      return NextResponse.json({ error: 'Integration not found' }, { status: 404 });
    }

    const startTime = Date.now();
    let isHealthy = false;
    let error: string | null = null;
    let details: any = {};

    try {
      switch (`${integration.provider}-${integration.type}`) {
        case 'google-calendar':
          const googleCalendar = new GoogleCalendarClient({
            id: integration.id,
            name: integration.name,
            type: 'google',
            credentials: integration.credentials as any
          });
          isHealthy = await googleCalendar.testConnection();
          if (isHealthy) {
            const calendars = await googleCalendar.getCalendars();
            details.calendarCount = calendars.length;
          }
          break;

        case 'zoom-video':
          const zoom = new ZoomClient({
            provider: 'zoom',
            credentials: integration.credentials as any
          });
          isHealthy = await zoom.testConnection();
          if (isHealthy) {
            const meetings = await zoom.listMeetings();
            details.meetingCount = meetings.length;
          }
          break;

        case 'sendgrid-email':
        case 'ses-email':
        case 'smtp-email':
          const email = new EmailService({
            provider: integration.provider as any,
            credentials: integration.credentials as any
          });
          isHealthy = await email.testConnection();
          break;

        case 'google-drive-storage':
          const storage = new CloudStorageService({
            provider: 'google-drive',
            credentials: integration.credentials as any
          });
          isHealthy = await storage.testConnection();
          if (isHealthy) {
            const files = await storage.listFiles();
            details.fileCount = files.length;
          }
          break;

        case 'crossref-library':
        case 'pubmed-library':
        case 'ieee-library':
          const library = new LibraryService({
            provider: integration.provider as any,
            credentials: integration.credentials as any
          });
          isHealthy = await library.testConnection();
          break;

        default:
          throw new Error(`Unsupported integration: ${integration.provider}-${integration.type}`);
      }
    } catch (e) {
      error = e.message;
      isHealthy = false;
    }

    const responseTime = Date.now() - startTime;

    // Log the test result
    await prisma.integrationSyncLog.create({
      data: {
        integrationId: params.id,
        operation: 'connectionTest',
        status: isHealthy ? 'completed' : 'failed',
        recordsProcessed: 0,
        recordsSucceeded: isHealthy ? 1 : 0,
        recordsFailed: isHealthy ? 0 : 1,
        startedAt: new Date(startTime),
        completedAt: new Date(),
        errorMessage: error,
        details: {
          responseTime,
          ...details
        }
      }
    });

    return NextResponse.json({
      isHealthy,
      responseTime,
      error,
      details,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Integration connection test failed:', error);
    return NextResponse.json(
      { error: 'Connection test failed' },
      { status: 500 }
    );
  }
}