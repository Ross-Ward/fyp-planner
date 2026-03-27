import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../../lib/auth';
import SSOIntegrationService from '../../../../../lib/security/sso-integration';
import RBACService from '../../../../../lib/security/rbac';
import logger from '../../../../../lib/logger';

export async function GET(request: NextRequest) {
  try {
    // Get all SSO providers (public endpoint for login page)
    const providers = await SSOIntegrationService.getSSOProviders();

    // Filter out sensitive configuration data for public access
    const publicProviders = providers.map(provider => ({
      id: provider.id,
      name: provider.name,
      type: provider.type,
      isActive: provider.isActive,
    }));

    return NextResponse.json({
      success: true,
      data: publicProviders,
    });
  } catch (error) {
    logger.error('Get SSO providers error:', error);
    return NextResponse.json(
      { error: 'Failed to get SSO providers' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user can manage SSO settings
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'system',
      action: 'write',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { providerId, name, type, config, isActive } = await request.json();

    if (!providerId || !name || !type || !config) {
      return NextResponse.json(
        { error: 'providerId, name, type, and config are required' },
        { status: 400 }
      );
    }

    // Configure SSO provider
    await SSOIntegrationService.configureSSOProvider(
      providerId,
      name,
      type,
      config,
      isActive
    );

    return NextResponse.json({
      success: true,
      message: 'SSO provider configured successfully',
    });
  } catch (error) {
    logger.error('Configure SSO provider error:', error);
    return NextResponse.json(
      { error: 'Failed to configure SSO provider' },
      { status: 500 }
    );
  }
}