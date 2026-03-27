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
    const relayState = searchParams.get('RelayState');

    // Initiate SAML authentication
    const authUrl = await SSOIntegrationService.initiateSAMLAuth(
      providerId,
      relayState || undefined
    );

    return NextResponse.redirect(authUrl);
  } catch (error) {
    logger.error('SAML initiation error:', error);
    return NextResponse.json(
      { error: 'Failed to initiate SAML authentication' },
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
    const formData = await request.formData();
    const samlResponse = formData.get('SAMLResponse') as string;
    const relayState = formData.get('RelayState') as string;

    if (!samlResponse) {
      return NextResponse.json(
        { error: 'SAML response is required' },
        { status: 400 }
      );
    }

    // Handle SAML response
    const result = await SSOIntegrationService.handleSAMLResponse(
      providerId,
      samlResponse,
      relayState
    );

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      );
    }

    // Process SSO user
    const user = await SSOIntegrationService.processSSOUser(result.user!);

    // Redirect to dashboard or return user data
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  } catch (error) {
    logger.error('SAML callback error:', error);
    return NextResponse.json(
      { error: 'Failed to process SAML response' },
      { status: 500 }
    );
  }
}