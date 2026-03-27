import { NextRequest, NextResponse } from 'next/server';
import { initializeSocket } from '@/lib/socket';
import { Server as HTTPServer } from 'http';

export async function GET(req: NextRequest) {
  try {
    // This endpoint is used to initialize the socket server
    // In a real deployment, the socket server would be initialized
    // when the Next.js server starts up
    
    return NextResponse.json({ 
      message: 'Socket.IO server endpoint ready',
      path: '/api/socket'
    });
  } catch (error) {
    console.error('Socket initialization error:', error);
    return NextResponse.json(
      { error: 'Failed to initialize socket server' },
      { status: 500 }
    );
  }
}