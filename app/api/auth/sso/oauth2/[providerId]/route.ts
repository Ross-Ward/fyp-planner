import { NextRequest, NextResponse } from 'next/server';
import SSOIntegrationService from '../../../../../../lib/security/sso-integration';
import logger from '../../../../../../lib/logger';

export async function GET(
  request: NextRequest,
  { params }: { params: { providerId: string } }
) {
  try {
    const { providerId } = params;
    const { searchParams } = new URL(request.url);
    const state = searchParams.get('state');

    // Initiate OAuth2 authentication
    const authUrl = await SSOIntegrationService.initiateOAuth2Auth(providerId, state || undefined);

    return NextResponse.redirect(authUrl);
  } catch (error) {
    logger.error('OAuth2 initiation error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate OAuth2 authentication' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { providerId: string } }
) {
  try {
    const { providerId } = params;
    const { code, state } = await request.json();

    if (!code || !state) {
      return NextResponse.json(
        { error: 'Authorization code and state are required' },
        { status: 400 }
      );
    }

    // Handle OAuth2 callback
    const result = await SSOIntegrationService.handleOAuth2Callback(
      providerId,
      code,
      state
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    // Process SSO user
    const user = await SSOIntegrationService.processSSOUser(result.user!);

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
        },
      },
    });
  } catch (error) {
    logger.error('OAuth2 callback error:', error);
    return NextResponse.json(
      { error: 'Failed to process OAuth2 callback' },
      { status: 500 }
    );
  }
}