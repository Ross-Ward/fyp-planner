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

    // Mock security metrics (in production, this would come from security monitoring systems)
    const totalEvents = Math.floor(Math.random() * 1000) + 500;
    const criticalAlerts = Math.floor(Math.random() * 5);
    const blockedAttempts = Math.floor(Math.random() * 200) + 100;
    const activeThreats = Math.floor(Math.random() * 3);
    
    // Calculate security score based on metrics
    let securityScore = 100;
    securityScore -= criticalAlerts * 10;
    securityScore -= activeThreats * 15;
    securityScore = Math.max(0, securityScore);

    // Generate event history (last 24 hours)
    const eventHistory = Array.from({ length: 24 }, (_, i) => {
      const hour = new Date();
      hour.setHours(hour.getHours() - (23 - i));
      return {
        timestamp: hour.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        events: Math.floor(Math.random() * 50) + 10,
        blocked: Math.floor(Math.random() * 20) + 5
      };
    });

    // Top threats
    const threatTypes = [
      'SQL Injection Attempt',
      'Brute Force Attack',
      'Cross-Site Scripting',
      'Unauthorized Access',
      'DDoS Attack',
      'Malware Detection',
      'Phishing Attempt',
      'Data Exfiltration'
    ];

    const topThreats = threatTypes.slice(0, 5).map(type => ({
      type,
      count: Math.floor(Math.random() * 50) + 10,
      severity: ['low', 'medium', 'high', 'critical'][Math.floor(Math.random() * 4)]
    }));

    // Recent security events
    const recentEvents = Array.from({ length: 10 }, (_, i) => {
      const timestamp = new Date(Date.now() - i * 60000 * Math.random() * 60);
      const severities = ['low', 'medium', 'high', 'critical'];
      const eventTypes = [
        'Failed Login Attempt',
        'Suspicious IP Activity',
        'Malware Detection',
        'Unauthorized API Access',
        'SQL Injection Blocked',
        'XSS Attempt Blocked',
        'Rate Limit Exceeded',
        'Invalid Token Usage'
      ];
      
      return {
        id: `event_${i}`,
        timestamp: timestamp.toLocaleString(),
        type: eventTypes[Math.floor(Math.random() * eventTypes.length)],
        severity: severities[Math.floor(Math.random() * severities.length)] as 'low' | 'medium' | 'high' | 'critical',
        source: ['Web Application', 'API Gateway', 'Database', 'File System'][Math.floor(Math.random() * 4)],
        description: `Security event detected from ${['192.168.1.100', '10.0.0.50', '172.16.0.25'][Math.floor(Math.random() * 3)]}`,
        ip: ['192.168.1.100', '10.0.0.50', '172.16.0.25'][Math.floor(Math.random() * 3)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        resolved: Math.random() > 0.3
      };
    });

    const securityMetrics = {
      totalEvents,
      criticalAlerts,
      blockedAttempts,
      activeThreats,
      securityScore,
      eventHistory,
      topThreats,
      recentEvents
    };

    return NextResponse.json(securityMetrics);

  } catch (error) {
    console.error('Security metrics error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch security metrics' },
      { status: 500 }
    );
  }
}