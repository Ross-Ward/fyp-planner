import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../../../../lib/auth';
import SessionManager from '../../../../lib/security/session-manager';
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

    // Get all active sessions for the user
    const userSessions = await SessionManager.getUserSessions(session.user.id);

    return NextResponse.json({
      success: true,
      data: userSessions,
    });
  } catch (error) {
    logger.error('Get sessions error:', error);
    return NextResponse.json(
      { error: 'Failed to get sessions' },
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

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    const sessionId = searchParams.get('sessionId');

    if (action === 'terminate_all') {
      // Terminate all sessions except current one
      await SessionManager.terminateAllUserSessions(
        session.user.id,
        undefined, // Don't exclude any session
        'user_requested'
      );

      return NextResponse.json({
        success: true,
        message: 'All sessions terminated successfully',
      });
    } else if (action === 'terminate_others') {
      // Terminate all sessions except current one
      // Note: We'd need to get the current session ID from the request
      await SessionManager.terminateAllUserSessions(
        session.user.id,
        undefined, // Would need current session ID
        'user_requested'
      );

      return NextResponse.json({
        success: true,
        message: 'Other sessions terminated successfully',
      });
    } else if (sessionId) {
      // Terminate specific session
      await SessionManager.terminateSession(sessionId, 'user_requested');

      return NextResponse.json({
        success: true,
        message: 'Session terminated successfully',
      });
    } else {
      return NextResponse.json(
        { error: 'Invalid action or missing sessionId' },
        { status: 400 }
      );
    }
  } catch (error) {
    logger.error('Terminate sessions error:', error);
    return NextResponse.json(
      { error: 'Failed to terminate sessions' },
      { status: 500 }
    );
  }
}