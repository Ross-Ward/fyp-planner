import { NextRequest, NextResponse } from 'next/server';
import { verifyOverlordToken } from '../auth/route';
import { prisma } from '@/lib/prisma';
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

    // Get database connection status
    let connectionStatus: 'connected' | 'disconnected' | 'error' = 'connected';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      connectionStatus = 'error';
    }

    // Get table statistics
    const tableStats = await Promise.all([
      // Users table
      prisma.user.count().then(count => ({
        name: 'users',
        records: count,
        size: count * 1024, // Mock size calculation
        lastUpdated: new Date().toISOString()
      })),
      // Projects table
      prisma.project.count().then(count => ({
        name: 'projects',
        records: count,
        size: count * 2048,
        lastUpdated: new Date().toISOString()
      })),
      // Tasks table
      prisma.task.count().then(count => ({
        name: 'tasks',
        records: count,
        size: count * 512,
        lastUpdated: new Date().toISOString()
      })),
      // Files table
      prisma.file.count().then(count => ({
        name: 'files',
        records: count,
        size: count * 4096,
        lastUpdated: new Date().toISOString()
      })),
      // Messages table
      prisma.message.count().then(count => ({
        name: 'messages',
        records: count,
        size: count * 256,
        lastUpdated: new Date().toISOString()
      }))
    ]);

    const totalRecords = tableStats.reduce((sum, table) => sum + table.records, 0);
    const usedSize = tableStats.reduce((sum, table) => sum + table.size, 0);
    const totalSize = usedSize * 2; // Mock total size
    const freeSize = totalSize - usedSize;

    // Mock query performance metrics
    const queryPerformance = {
      avgResponseTime: Math.floor(Math.random() * 50) + 10, // 10-60ms
      slowQueries: Math.floor(Math.random() * 5),
      totalQueries: Math.floor(Math.random() * 10000) + 5000
    };

    // Mock recent backups
    const recentBackups = Array.from({ length: 5 }, (_, i) => {
      const timestamp = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const statuses = ['completed', 'failed', 'in_progress'];
      const types = ['full', 'incremental'];
      
      return {
        id: `backup_${i}`,
        timestamp: timestamp.toLocaleString(),
        size: Math.floor(Math.random() * 1000000000) + 100000000, // 100MB - 1GB
        status: statuses[Math.floor(Math.random() * statuses.length)] as 'completed' | 'failed' | 'in_progress',
        type: types[Math.floor(Math.random() * types.length)] as 'full' | 'incremental'
      };
    });

    // Mock maintenance tasks
    const maintenanceTasks = [
      {
        id: 'optimize_tables',
        name: 'Optimize Database Tables',
        status: 'completed' as const,
        lastRun: new Date(Date.now() - 2 * 60 * 60 * 1000).toLocaleString(),
        nextRun: new Date(Date.now() + 22 * 60 * 60 * 1000).toLocaleString()
      },
      {
        id: 'cleanup_logs',
        name: 'Clean Up Old Logs',
        status: 'pending' as const,
        lastRun: new Date(Date.now() - 25 * 60 * 60 * 1000).toLocaleString(),
        nextRun: new Date(Date.now() + 60 * 60 * 1000).toLocaleString()
      },
      {
        id: 'update_statistics',
        name: 'Update Table Statistics',
        status: 'running' as const,
        lastRun: new Date(Date.now() - 30 * 60 * 1000).toLocaleString(),
        nextRun: new Date(Date.now() + 5.5 * 60 * 60 * 1000).toLocaleString()
      },
      {
        id: 'backup_database',
        name: 'Automated Database Backup',
        status: 'completed' as const,
        lastRun: new Date(Date.now() - 6 * 60 * 60 * 1000).toLocaleString(),
        nextRun: new Date(Date.now() + 18 * 60 * 60 * 1000).toLocaleString()
      }
    ];

    const databaseMetrics = {
      connectionStatus,
      totalSize,
      usedSize,
      freeSize,
      totalTables: tableStats.length,
      totalRecords,
      queryPerformance,
      tableStats,
      recentBackups,
      maintenanceTasks
    };

    return NextResponse.json(databaseMetrics);

  } catch (error) {
    console.error('Database metrics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch database metrics' },
      { status: 500 }
    );
  }
}