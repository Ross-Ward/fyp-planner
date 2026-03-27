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

    // Get collaborative review data from system settings
    const collaborativeReviewKey = `collaborative_review_${submissionId}`;
    const collaborativeReviewSetting = await prisma.systemSetting.findUnique({
      where: { key: collaborativeReviewKey }
    });

    if (!collaborativeReviewSetting) {
      // Create default collaborative review structure
      const defaultReview = {
        id: submissionId,
        reviewers: [
          {
            id: lecturer.id,
            name: `${lecturer.user?.firstName || ''} ${lecturer.user?.lastName || ''}`,
            role: 'Primary Supervisor',
            status: 'in_progress',
            feedback: null,
            grade: null
          }
        ],
        consensus: {
          averageGrade: 0,
          agreementLevel: 1.0,
          finalDecision: 'pending'
        }
      };

      await prisma.systemSetting.create({
        data: {
          key: collaborativeReviewKey,
          value: defaultReview
        }
      });

      return NextResponse.json(defaultReview);
    }

    return NextResponse.json(collaborativeReviewSetting.value);
  } catch (error) {
    console.error('Error fetching collaborative review:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(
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

    const body = await request.json();
    const { action, data } = body;
    const submissionId = params.id;

    const collaborativeReviewKey = `collaborative_review_${submissionId}`;
    const collaborativeReviewSetting = await prisma.systemSetting.findUnique({
      where: { key: collaborativeReviewKey }
    });

    if (!collaborativeReviewSetting) {
      return NextResponse.json({ error: 'Collaborative review not found' }, { status: 404 });
    }

    const reviewData = collaborativeReviewSetting.value as any;

    switch (action) {
      case 'add_reviewer':
        // Add new reviewer to the collaborative review
        const newReviewer = {
          id: Date.now().toString(),
          name: data.name,
          email: data.email,
          role: data.role || 'Reviewer',
          status: 'pending',
          feedback: null,
          grade: null
        };
        
        reviewData.reviewers.push(newReviewer);
        break;

      case 'update_review':
        // Update reviewer's feedback and grade
        const reviewerIndex = reviewData.reviewers.findIndex((r: any) => r.id === data.reviewerId);
        if (reviewerIndex !== -1) {
          reviewData.reviewers[reviewerIndex] = {
            ...reviewData.reviewers[reviewerIndex],
            feedback: data.feedback,
            grade: data.grade,
            status: 'completed'
          };
          
          // Recalculate consensus
          const completedReviews = reviewData.reviewers.filter((r: any) => r.status === 'completed' && r.grade !== null);
          if (completedReviews.length > 0) {
            const averageGrade = completedReviews.reduce((sum: number, r: any) => sum + r.grade, 0) / completedReviews.length;
            const grades = completedReviews.map((r: any) => r.grade);
            const variance = grades.reduce((sum: number, grade: number) => sum + Math.pow(grade - averageGrade, 2), 0) / grades.length;
            const agreementLevel = Math.max(0, 1 - (variance / 100)); // Simplified agreement calculation
            
            reviewData.consensus = {
              averageGrade,
              agreementLevel,
              finalDecision: averageGrade >= 70 ? 'approved' : averageGrade >= 50 ? 'needs_revision' : 'rejected'
            };
          }
        }
        break;

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    // Update the collaborative review
    await prisma.systemSetting.update({
      where: { key: collaborativeReviewKey },
      data: { value: reviewData }
    });

    return NextResponse.json({
      message: 'Collaborative review updated successfully',
      review: reviewData
    });
  } catch (error) {
    console.error('Error updating collaborative review:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}