import { NextRequest, NextResponse } from 'next/server';
import { verifyOverlordToken } from '../auth/route';
import { headers } from 'next/headers';

export async function GET(request: NextRequest) {
  try {
    const headersList = headers();
    const authorization = headersList.get('authorization');
    
    if (!authorization || !authorization.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const token = authorization.substring(7);
    const isValidToken = await verifyOverlordToken(token);
    
    if (!isValidToken) {
      return NextResponse.json(
        { error: 'Invalid overlord token' },
        { status: 401 }
      );
    }

    // Mock log data (in production, this would come from actual log files/database)
    const logLevels = ['error', 'warn', 'info', 'debug'] as const;
    const categories = ['Authentication', 'Database', 'API', 'Security', 'System', 'User Activity'];
    const sources = ['Web Server', 'Database', 'Auth Service', 'File System', 'Background Jobs'];

    // Generate mock log entries
    const recentLogs = Array.from({ length: 50 }, (_, i) => {
      const timestamp = new Date(Date.now() - i * 60000 * Math.random() * 10);
      const level = logLevels[Math.floor(Math.random() * logLevels.length)];
      const category = categories[Math.floor(Math.random() * categories.length)];
      const source = sources[Math.floor(Math.random() * sources.length)];
      
      const messages = {
        error: [
          'Database connection failed',
          'Authentication service unavailable',
          'File upload failed for user',
          'API rate limit exceeded',
          'Memory allocation error'
        ],
        warn: [
          'High memory usage detected',
          'Slow query performance',
          'Deprecated API endpoint used',
          'SSL certificate expires soon',
          'Disk space running low'
        ],
        info: [
          'User logged in successfully',
          'Database backup completed',
          'New user registration',
          'File uploaded successfully',
          'System maintenance completed'
        ],
        debug: [
          'Cache miss for user session',
          'Database query executed',
          'API request processed',
          'Background job started',
          'Configuration loaded'
        ]
      };

      return {
        id: `log_${i}`,
        timestamp: timestamp.toLocaleString(),
        level,
        category,
        message: messages[level][Math.floor(Math.random() * messages[level].length)],
        source,
        metadata: level === 'error' ? {
          stackTrace: 'Error: Connection timeout\n    at Database.connect (/app/lib/db.js:45:12)',
          userId: Math.random() > 0.5 ? `user_${Math.floor(Math.random() * 1000)}` : undefined
        } : undefined
      };
    });

    // Calculate log counts by level
    const errorCount = recentLogs.filter(log => log.level === 'error').length;
    const warningCount = recentLogs.filter(log => log.level === 'warn').length;
    const infoCount = recentLogs.filter(log => log.level === 'info').length;
    const debugCount = recentLogs.filter(log => log.level === 'debug').length;
    const totalLogs = recentLogs.length;

    const logMetrics = {
      totalLogs,
      errorCount,
      warningCount,
      infoCount,
      debugCount,
      categories,
      sources,
      recentLogs
    };

    return NextResponse.json(logMetrics);

  } catch (error) {
    console.error('System logs error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch system logs' },
      { status: 500 }
    );
  }
}