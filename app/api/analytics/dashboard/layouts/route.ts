import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get user's dashboard layouts
    const layouts = await prisma.systemSetting.findMany({
      where: {
        key: {
          startsWith: `dashboard_layout_${session.user.id}_`
        }
      },
      orderBy: {
        updatedAt: 'desc'
      }
    });

    const parsedLayouts = layouts.map(layout => ({
      id: layout.key.replace(`dashboard_layout_${session.user.id}_`, ''),
      ...layout.value as any,
      createdAt: layout.createdAt.toISOString(),
      updatedAt: layout.updatedAt.toISOString()
    }));

    // If no layouts exist, create a default one
    if (parsedLayouts.length === 0) {
      const defaultLayout = await createDefaultLayout(session.user.id);
      parsedLayouts.push(defaultLayout);
    }

    return NextResponse.json({ layouts: parsedLayouts });
  } catch (error) {
    console.error('Dashboard layouts error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard layouts' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const layout = await request.json();
    
    // Save or update the layout
    await prisma.systemSetting.upsert({
      where: {
        key: `dashboard_layout_${session.user.id}_${layout.id}`
      },
      update: {
        value: {
          name: layout.name,
          widgets: layout.widgets,
          isDefault: layout.isDefault
        }
      },
      create: {
        key: `dashboard_layout_${session.user.id}_${layout.id}`,
        value: {
          name: layout.name,
          widgets: layout.widgets,
          isDefault: layout.isDefault
        }
      }
    });

    // If this is set as default, unset other defaults
    if (layout.isDefault) {
      const otherLayouts = await prisma.systemSetting.findMany({
        where: {
          key: {
            startsWith: `dashboard_layout_${session.user.id}_`,
            not: `dashboard_layout_${session.user.id}_${layout.id}`
          }
        }
      });

      for (const otherLayout of otherLayouts) {
        const layoutData = otherLayout.value as any;
        if (layoutData.isDefault) {
          await prisma.systemSetting.update({
            where: { id: otherLayout.id },
            data: {
              value: {
                ...layoutData,
                isDefault: false
              }
            }
          });
        }
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Save dashboard layout error:', error);
    return NextResponse.json(
      { error: 'Failed to save dashboard layout' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const layoutId = searchParams.get('layoutId');

    if (!layoutId) {
      return NextResponse.json({ error: 'Layout ID required' }, { status: 400 });
    }

    await prisma.systemSetting.delete({
      where: {
        key: `dashboard_layout_${session.user.id}_${layoutId}`
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Delete dashboard layout error:', error);
    return NextResponse.json(
      { error: 'Failed to delete dashboard layout' },
      { status: 500 }
    );
  }
}

async function createDefaultLayout(userId: string) {
  const defaultLayout = {
    id: 'default',
    name: 'Default Dashboard',
    widgets: [
      {
        id: 'task-completion-default',
        type: 'metric',
        title: 'Task Completion Rate',
        size: 'small',
        position: { x: 0, y: 0 },
        visible: true,
        config: {
          dataSource: 'tasks',
          timeframe: '30d',
          refreshInterval: 300000
        }
      },
      {
        id: 'engagement-trend-default',
        type: 'chart',
        title: 'Engagement Trend',
        size: 'medium',
        position: { x: 1, y: 0 },
        visible: true,
        config: {
          dataSource: 'engagement',
          chartType: 'line',
          timeframe: '30d',
          refreshInterval: 300000
        }
      },
      {
        id: 'time-tracking-default',
        type: 'metric',
        title: 'Time Spent Today',
        size: 'small',
        position: { x: 3, y: 0 },
        visible: true,
        config: {
          dataSource: 'time',
          timeframe: '1d',
          refreshInterval: 60000
        }
      },
      {
        id: 'upcoming-deadlines-default',
        type: 'list',
        title: 'Upcoming Deadlines',
        size: 'medium',
        position: { x: 0, y: 1 },
        visible: true,
        config: {
          dataSource: 'deadlines',
          timeframe: '14d',
          refreshInterval: 300000
        }
      },
      {
        id: 'grade-distribution-default',
        type: 'chart',
        title: 'Grade Distribution',
        size: 'medium',
        position: { x: 2, y: 1 },
        visible: true,
        config: {
          dataSource: 'grades',
          chartType: 'bar',
          timeframe: '90d',
          refreshInterval: 300000
        }
      }
    ],
    isDefault: true
  };

  await prisma.systemSetting.create({
    data: {
      key: `dashboard_layout_${userId}_default`,
      value: {
        name: defaultLayout.name,
        widgets: defaultLayout.widgets,
        isDefault: defaultLayout.isDefault
      }
    }
  });

  return {
    ...defaultLayout,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}