// OAuth2 SSO Callback Handler

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';
import { SSOService } from '../../../../../lib/sso/sso-service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    if (error) {
      return NextResponse.redirect(
        new URL(`/auth/signin?error=${encodeURIComponent(error)}`, request.url)
      );
    }

    if (!code) {
      return NextResponse.json({ error: 'Authorization code not provided' }, { status: 400 });
    }

    // Find SSO provider by state or domain
    const domain = new URL(request.url).hostname;
    const ssoProvider = await prisma.sSOProvider.findFirst({
      where: {
        domain,
        isActive: true,
        type: 'oauth2'
      }
    });

    if (!ssoProvider) {
      return NextResponse.json({ error: 'SSO provider not found' }, { status: 404 });
    }

    // Initialize SSO service
    const ssoService = new SSOService({
      id: ssoProvider.id,
      name: ssoProvider.name,
      type: 'oauth2',
      domain: ssoProvider.domain,
      settings: {
        clientId: ssoProvider.clientId,
        clientSecret: ssoProvider.clientSecret,
        ssoUrl: ssoProvider.ssoUrl,
        scope: ssoProvider.scope
      }
    });

    // Exchange code for tokens
    const redirectUri = new URL('/api/sso/oauth2/callback', request.url).toString();
    const tokens = await ssoService.exchangeOAuth2Code(code, redirectUri);

    // Get user info
    const ssoUser = await ssoService.getOAuth2UserInfo(tokens.accessToken);

    // Create or update user
    const user = await ssoService.createOrUpdateUser(ssoUser);

    // Create session or redirect to sign-in
    const callbackUrl = new URL('/api/auth/callback/credentials', request.url);
    callbackUrl.searchParams.set('email', user.email);
    callbackUrl.searchParams.set('sso', 'true');
    callbackUrl.searchParams.set('redirect', '/dashboard');

    return NextResponse.redirect(callbackUrl.toString());
  } catch (error) {
    console.error('OAuth2 SSO callback error:', error);
    return NextResponse.redirect(
      new URL(`/auth/signin?error=${encodeURIComponent('SSO authentication failed')}`, request.url)
    );
  }
}