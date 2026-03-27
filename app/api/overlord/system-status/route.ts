import { NextRequest, NextResponse } from 'next/server';
import { verifyOverlordToken } from '../auth/route';
import { prisma } from '@/lib/prisma';
import { headers } from 'next/headers';
import os from 'os';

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

    // Get system metrics
    const systemLoad = Math.round((os.loadavg()[0] / os.cpus().length) * 100);
    const memoryUsage = Math.round((1 - (os.freemem() / os.totalmem())) * 100);
    const uptime = Math.round(os.uptime());

    // Get database metrics
    const [
      totalUsers,
      activeUsers,
      totalProjects,
      recentActivity
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          lastLoginAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        }
      }),
      prisma.project.count(),
      prisma.user.count({
        where: {
          updatedAt: {
            gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
          }
        }
      })
    ]);

    // Calculate uptime percentage (mock calculation)
    const uptimePercentage = Math.min(99.9, 100 - (Math.random() * 0.1));

    // Mock security alerts (in production, this would come from security monitoring)
    const securityAlerts = Math.floor(Math.random() * 3);

    // Determine system status
    let status = 'operational';
    if (systemLoad > 80 || memoryUsage > 90) {
      status = 'warning';
    }
    if (systemLoad > 95 || memoryUsage > 95 || securityAlerts > 5) {
      status = 'critical';
    }

    const systemStatus = {
      status,
      uptime: `${uptimePercentage.toFixed(1)}%`,
      activeUsers,
      totalUsers,
      securityAlerts,
      systemLoad,
      memoryUsage,
      totalProjects,
      recentActivity,
      systemMetrics: {
        cpu: {
          usage: systemLoad,
          cores: os.cpus().length,
          model: os.cpus()[0]?.model || 'Unknown'
        },
        memory: {
          total: Math.round(os.totalmem() / 1024 / 1024 / 1024), // GB
          free: Math.round(os.freemem() / 1024 / 1024 / 1024), // GB
          usage: memoryUsage
        },
        system: {
          platform: os.platform(),
          arch: os.arch(),
          uptime: uptime,
          hostname: os.hostname()
        }
      },
      timestamp: new Date().toISOString()
    };

    return NextResponse.json(systemStatus);

  } catch (error) {
    console.error('System status error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch system status' },
      { status: 500 }
    );
  }
}