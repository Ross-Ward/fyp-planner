import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import prisma from '@/lib/prisma';
import { UserRole } from '@/lib/generated/prisma';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== UserRole.LECTURER) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const lecturer = await prisma.lecturer.findUnique({
      where: { userId: session.user.id }
    });

    if (!lecturer) {
      return NextResponse.json({ error: 'Lecturer not found' }, { status: 404 });
    }

    const submissionId = params.id;

    // Get submission and related data
    const submission = await prisma.submission.findFirst({
      where: {
        id: submissionId,
        project: {
          lecturerId: lecturer.id
        }
      },
      include: {
        feedback: {
          include: {
            lecturer: true
          }
        },
        project: {
          include: {
            student: {
              include: {
                user: true
              }
            }
          }
        }
      }
    });

    if (!submission) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    // Calculate analytics (simplified for demonstration)
    const feedbackCount = submission.feedback.length;
    const hasStudentResponse = feedbackCount > 1; // Assuming student might respond
    
    // Mock analytics data - in production, this would be calculated from real data
    const analytics = {
      responseRate: hasStudentResponse ? 85 : 0,
      averageResponseTime: Math.round(Math.random() * 48 + 12), // 12-60 hours
      improvementScore: Math.round(Math.random() * 20 + 70), // 70-90
      clarityScore: Math.round(Math.random() * 3 + 7), // 7-10
      feedbackLength: submission.feedback.reduce((sum, f) => sum + f.content.length, 0),
      sentimentScore: 0.7, // Positive sentiment
      actionableItems: Math.floor(Math.random() * 5 + 3), // 3-7 items
      studentEngagement: Math.round(Math.random() * 30 + 60), // 60-90%
      
      // Comparative metrics
      comparedToAverage: {
        responseTime: 'faster',
        clarity: 'higher',
        helpfulness: 'above average'
      },
      
      // Trends
      trends: {
        clarityImprovement: 15,
        responseTimeImprovement: -8, // 8% faster
        studentSatisfaction: 12
      },
      
      // Suggestions
      suggestions: [
        'Consider providing more specific examples in your feedback',
        'Students respond better to feedback that includes actionable steps',
        'Your feedback clarity has improved by 15% this semester'
      ]
    };

    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Error fetching feedback analytics:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}