// Google Calendar OAuth Callback

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../auth/[...nextauth]/route';
import { GoogleCalendarClient } from '../../../../../../lib/integrations/calendar/google-calendar';
import { prisma } from '../../../../../../lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(
        new URL(`/dashboard/integrations?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    if (!code) {
      return NextResponse.json({ error: 'Authorization code not provided' }, { status: 400 });
    }

    // Create temporary client to exchange code for tokens
    const tempClient = new GoogleCalendarClient({
      id: 'temp',
      name: 'temp',
      type: 'google',
      credentials: {
        clientId: process.env.GOOGLE_CLIENT_ID!,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!
      }
    });

    const tokens = await tempClient.exchangeCodeForTokens(code);

    // Store the integration in database
    const integration = await prisma.externalIntegration.upsert({
      where: {
        userId_provider_type: {
          userId: session.user.id,
          provider: 'google',
          type: 'calendar'
        }
      },
      create: {
        userId: session.user.id,
        provider: 'google',
        type: 'calendar',
        name: 'Google Calendar',
        credentials: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken
        },
        isActive: true
      },
      update: {
        credentials: {
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken
        },
        isActive: true,
        lastSyncAt: new Date()
      }
    });

    return NextResponse.redirect(
      new URL('/dashboard/integrations?success=google-calendar-connected', request.url)
    );
  } catch (error) {
    console.error('Google Calendar OAuth callback error:', error);
    return NextResponse.redirect(
      new URL(`/dashboard/integrations?error=${encodeURIComponent('Failed to connect Google Calendar')}`, request.url)
    );
  }
}