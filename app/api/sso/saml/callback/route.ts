// SAML SSO Callback Handler

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '../../../../../lib/prisma';
import { SSOService } from '../../../../../lib/sso/sso-service';
import { signIn } from 'next-auth/react';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const samlResponse = formData.get('SAMLResponse') as string;
    const relayState = formData.get('RelayState') as string;

    if (!samlResponse) {
      return NextResponse.json({ error: 'SAML response not provided' }, { status: 400 });
    }

    // Find SSO provider by domain or entity ID
    // This is simplified - in practice, you'd identify the provider more robustly
    const domain = new URL(request.url).hostname;
    const ssoProvider = await prisma.sSOProvider.findFirst({
      where: {
        domain,
        isActive: true,
        type: 'saml'
      }
    });

    if (!ssoProvider) {
      return NextResponse.json({ error: 'SSO provider not found' }, { status: 404 });
    }

    // Initialize SSO service
    const ssoService = new SSOService({
      id: ssoProvider.id,
      name: ssoProvider.name,
      type: 'saml',
      domain: ssoProvider.domain,
      settings: {
        entityId: ssoProvider.entityId,
        ssoUrl: ssoProvider.ssoUrl,
        sloUrl: ssoProvider.sloUrl,
        certificate: ssoProvider.certificate
      }
    });

    // Validate SAML response
    const ssoUser = await ssoService.validateSAMLResponse(samlResponse, relayState);

    // Create or update user
    const user = await ssoService.createOrUpdateUser(ssoUser);

    // Create session or redirect to sign-in
    const redirectUrl = relayState || '/dashboard';
    
    // In a real implementation, you'd create a session here
    // For now, redirect with user info
    const callbackUrl = new URL('/api/auth/callback/credentials', request.url);
    callbackUrl.searchParams.set('email', user.email);
    callbackUrl.searchParams.set('sso', 'true');
    callbackUrl.searchParams.set('redirect', redirectUrl);

    return NextResponse.redirect(callbackUrl.toString());
  } catch (error) {
    console.error('SAML SSO callback error:', error);
    return NextResponse.redirect(
      new URL(`/auth/signin?error=${encodeURIComponent('SSO authentication failed')}`, request.url)
    );
  }
}

export async function GET(request: NextRequest) {
  // Handle SAML logout response
  try {
    const { searchParams } = new URL(request.url);
    const samlResponse = searchParams.get('SAMLResponse');
    
    if (samlResponse) {
      // Handle logout response
      return NextResponse.redirect(new URL('/auth/signin?message=logged-out', request.url));
    }

    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    console.error('SAML logout error:', error);
    return NextResponse.redirect(new URL('/auth/signin', request.url));
  }
}