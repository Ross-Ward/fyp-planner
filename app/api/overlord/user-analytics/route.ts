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

    // Get user analytics data
    const [
      totalUsers,
      activeUsers,
      newUsersToday,
      usersByRole,
      topUsers
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({
        where: {
          lastLoginAt: {
            gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
          }
        }
      }),
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)) // Today
          }
        }
      }),
      prisma.user.groupBy({
        by: ['role'],
        _count: {
          id: true
        }
      }),
      prisma.user.findMany({
        take: 20,
        orderBy: {
          lastLoginAt: 'desc'
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          role: true,
          lastLoginAt: true,
          createdAt: true
        }
      })
    ]);

    // Generate user activity timeline (mock data for demo)
    const userActivity = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return {
        date: date.toLocaleDateString(),
        logins: Math.floor(Math.random() * 100) + 20,
        registrations: Math.floor(Math.random() * 10) + 1
      };
    });

    // Format users by role with colors
    const roleColors = {
      'student': '#10B981',
      'lecturer': '#06B6D4',
      'admin': '#EF4444'
    };

    const formattedUsersByRole = usersByRole.map(role => ({
      role: role.role,
      count: role._count.id,
      color: roleColors[role.role as keyof typeof roleColors] || '#8B5CF6'
    }));

    // Format top users
    const formattedTopUsers = topUsers.map(user => ({
      id: user.id,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      role: user.role,
      lastActive: user.lastLoginAt ? 
        new Date(user.lastLoginAt).toLocaleDateString() : 
        'Never',
      status: user.lastLoginAt && 
               new Date(user.lastLoginAt) > new Date(Date.now() - 24 * 60 * 60 * 1000) ? 
               'active' : 'inactive'
    }));

    // Mock geographic distribution
    const geographicDistribution = [
      { country: 'United States', users: Math.floor(totalUsers * 0.4) },
      { country: 'United Kingdom', users: Math.floor(totalUsers * 0.2) },
      { country: 'Canada', users: Math.floor(totalUsers * 0.15) },
      { country: 'Australia', users: Math.floor(totalUsers * 0.1) },
      { country: 'Germany', users: Math.floor(totalUsers * 0.08) },
      { country: 'Other', users: Math.floor(totalUsers * 0.07) }
    ];

    const analytics = {
      totalUsers,
      activeUsers,
      newUsersToday,
      usersByRole: formattedUsersByRole,
      userActivity,
      topUsers: formattedTopUsers,
      geographicDistribution
    };

    return NextResponse.json(analytics);

  } catch (error) {
    console.error('User analytics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user analytics' },
      { status: 500 }
    );
  }
}