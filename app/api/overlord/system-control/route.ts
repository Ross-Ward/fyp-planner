import { NextRequest, NextResponse } from 'next/server';
import { verifyOverlordToken } from '../auth/route';
import { headers } from 'next/headers';

// Mock system state (in production, this would be stored in Redis or database)
let systemState = {
  maintenanceMode: false,
  debugMode: false,
  registrationEnabled: true,
  systemHealth: 'healthy' as 'healthy' | 'warning' | 'critical',
  activeConnections: 0,
  systemLoad: 0
};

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

    // Update dynamic values
    systemState.activeConnections = Math.floor(Math.random() * 100) + 50;
    systemState.systemLoad = Math.floor(Math.random() * 80) + 10;
    
    // Determine system health based on load
    if (systemState.systemLoad > 90) {
      systemState.systemHealth = 'critical';
    } else if (systemState.systemLoad > 70) {
      systemState.systemHealth = 'warning';
    } else {
      systemState.systemHealth = 'healthy';
    }

    // Define system controls
    const controls = [
      // System Controls
      {
        id: 'maintenance_mode',
        name: 'Maintenance Mode',
        description: 'Enable/disable system maintenance mode',
        status: systemState.maintenanceMode ? 'enabled' : 'disabled',
        category: 'system',
        critical: true,
        type: 'toggle'
      },
      {
        id: 'debug_mode',
        name: 'Debug Mode',
        description: 'Enable/disable debug logging',
        status: systemState.debugMode ? 'enabled' : 'disabled',
        category: 'system',
        critical: false,
        type: 'toggle'
      },
      {
        id: 'registration',
        name: 'User Registration',
        description: 'Allow new user registrations',
        status: systemState.registrationEnabled ? 'enabled' : 'disabled',
        category: 'users',
        critical: false,
        type: 'toggle'
      },
      
      // Security Controls
      {
        id: 'rate_limiting',
        name: 'API Rate Limiting',
        description: 'Control API request rate limits',
        status: 'enabled',
        category: 'security',
        critical: true,
        type: 'toggle'
      },
      {
        id: 'ssl_enforcement',
        name: 'SSL Enforcement',
        description: 'Force HTTPS connections',
        status: 'enabled',
        category: 'security',
        critical: true,
        type: 'toggle'
      },
      {
        id: 'session_timeout',
        name: 'Session Timeout',
        description: 'User session timeout in minutes',
        status: 'enabled',
        category: 'security',
        critical: false,
        type: 'input',
        value: '30'
      },
      
      // Database Controls
      {
        id: 'db_backup',
        name: 'Database Backup',
        description: 'Create immediate database backup',
        status: 'enabled',
        category: 'database',
        critical: false,
        type: 'action'
      },
      {
        id: 'db_optimize',
        name: 'Database Optimization',
        description: 'Optimize database tables',
        status: 'enabled',
        category: 'database',
        critical: false,
        type: 'action'
      },
      
      // Network Controls
      {
        id: 'cdn_cache',
        name: 'CDN Cache',
        description: 'Enable/disable CDN caching',
        status: 'enabled',
        category: 'network',
        critical: false,
        type: 'toggle'
      },
      {
        id: 'compression',
        name: 'Response Compression',
        description: 'Enable gzip compression',
        status: 'enabled',
        category: 'network',
        critical: false,
        type: 'toggle'
      }
    ];

    const systemStatus = {
      ...systemState,
      controls
    };

    return NextResponse.json(systemStatus);

  } catch (error) {
    console.error('System control error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch system control status' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const { controlId, action, value } = await request.json();

    // Handle system control actions
    switch (controlId) {
      case 'maintenance_mode':
        systemState.maintenanceMode = value;
        break;
      case 'debug_mode':
        systemState.debugMode = value;
        break;
      case 'registration':
        systemState.registrationEnabled = value;
        break;
      case 'system':
        // Handle system-level operations
        switch (action) {
          case 'maintenance':
            systemState.maintenanceMode = !systemState.maintenanceMode;
            break;
          case 'restart':
            // In production, this would trigger a graceful restart
            console.log('System restart initiated');
            break;
          case 'emergency_shutdown':
            // In production, this would trigger emergency shutdown
            console.log('Emergency shutdown initiated');
            break;
          case 'backup':
            // Trigger system backup
            console.log('System backup initiated');
            break;
          case 'restore':
            // Trigger system restore
            console.log('System restore initiated');
            break;
          case 'cleanup':
            // Trigger system cleanup
            console.log('System cleanup initiated');
            break;
          case 'optimize':
            // Trigger system optimization
            console.log('System optimization initiated');
            break;
        }
        break;
      default:
        // Handle other control actions
        console.log(`Control action: ${controlId} - ${action}`, value);
    }

    return NextResponse.json({ 
      success: true, 
      message: 'System control action completed',
      controlId,
      action,
      value
    });

  } catch (error) {
    console.error('System control action error:', error);
    return NextResponse.json(
      { error: 'Failed to execute system control action' },
      { status: 500 }
    );
  }
}