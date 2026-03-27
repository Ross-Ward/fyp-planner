import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import RBACService from '../../../../lib/security/rbac';
import logger from '../../../../lib/logger';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || session.user.id;

    // Check if user can view permissions for the requested user
    if (userId !== session.user.id) {
      const accessResult = await RBACService.checkPermission({
        userId: session.user.id,
        userRole: session.user.role,
        resource: 'users',
        action: 'read',
        resourceId: userId,
      });

      if (!accessResult.granted) {
        return NextResponse.json(
          { error: 'Insufficient permissions' },
          { status: 403 }
        );
      }
    }

    // Get user permissions
    const permissions = await RBACService.getUserPermissions(userId, session.user.role);

    return NextResponse.json({
      success: true,
      data: permissions,
    });
  } catch (error) {
    logger.error('Get permissions error:', error);
    return NextResponse.json(
      { error: 'Failed to get permissions' },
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

    // Check if user can manage permissions
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'users',
      action: 'manage_roles',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { userId, resource, action, expiresAt } = await request.json();

    if (!userId || !resource || !action) {
      return NextResponse.json(
        { error: 'userId, resource, and action are required' },
        { status: 400 }
      );
    }

    // Grant permission
    await RBACService.grantPermission(
      userId,
      resource,
      action,
      session.user.id,
      expiresAt ? new Date(expiresAt) : undefined
    );

    return NextResponse.json({
      success: true,
      message: 'Permission granted successfully',
    });
  } catch (error) {
    logger.error('Grant permission error:', error);
    return NextResponse.json(
      { error: 'Failed to grant permission' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // Check if user can manage permissions
    const accessResult = await RBACService.checkPermission({
      userId: session.user.id,
      userRole: session.user.role,
      resource: 'users',
      action: 'manage_roles',
    });

    if (!accessResult.granted) {
      return NextResponse.json(
        { error: 'Insufficient permissions' },
        { status: 403 }
      );
    }

    const { userId, resource, action } = await request.json();

    if (!userId || !resource || !action) {
      return NextResponse.json(
        { error: 'userId, resource, and action are required' },
        { status: 400 }
      );
    }

    // Revoke permission
    await RBACService.revokePermission(
      userId,
      resource,
      action,
      session.user.id
    );

    return NextResponse.json({
      success: true,
      message: 'Permission revoked successfully',
    });
  } catch (error) {
    logger.error('Revoke permission error:', error);
    return NextResponse.json(
      { error: 'Failed to revoke permission' },
      { status: 500 }
    );
  }
}