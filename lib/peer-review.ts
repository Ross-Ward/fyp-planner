import { prisma } from './prisma';
import { PeerReviewStatus, ReviewQuality } from '@prisma/client';

export interface PeerReviewAssignmentData {
  title: string;
  description: string;
  lecturerId: string;
  courseId?: string;
  dueDate: Date;
  maxReviews?: number;
  minReviews?: number;
  isAnonymous?: boolean;
  rubricId?: string;
  instructions?: string;
}

export interface PeerReviewSubmissionData {
  assignmentId: string;
  studentId: string;
  title: string;
  content?: string;
  files?: any[];
}

export interface PeerReviewData {
  assignmentId: string;
  submissionId: string;
  reviewerId: string;
  score?: number;
  feedback?: string;
  rubricScores?: any;
  dueDate: Date;
}

export class PeerReviewService {
  // Create a new peer review assignment
  static async createAssignment(data: PeerReviewAssignmentData) {
    return await prisma.peerReviewAssignment.create({
      data: {
        ...data,
        maxReviews: data.maxReviews || 3,
        minReviews: data.minReviews || 2,
        isAnonymous: data.isAnonymous ?? true,
      },
      include: {
        rubric: true,
      },
    });
  }

  // Get assignments for a lecturer
  static async getAssignmentsByLecturer(lecturerId: string) {
    return await prisma.peerReviewAssignment.findMany({
      where: { lecturerId },
      include: {
        rubric: true,
        submissions: {
          include: {
            reviewsReceived: true,
          },
        },
        _count: {
          select: {
            submissions: true,
            reviews: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Submit work for peer review
  static async submitForReview(data: PeerReviewSubmissionData) {
    const submission = await prisma.peerReviewSubmission.create({
      data,
    });

    // Automatically assign peer reviewers
    await this.assignPeerReviewers(submission.assignmentId, submission.id);

    return submission;
  }

  // Assign peer reviewers using anonymous distribution algorithm
  static async assignPeerReviewers(assignmentId: string, submissionId: string) {
    const assignment = await prisma.peerReviewAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        submissions: true,
      },
    });

    if (!assignment) throw new Error('Assignment not found');

    // Get all other submissions in this assignment (excluding current one)
    const otherSubmissions = assignment.submissions.filter(s => s.id !== submissionId);
    
    // Randomly select reviewers from other submissions
    const shuffled = otherSubmissions.sort(() => 0.5 - Math.random());
    const selectedReviewers = shuffled.slice(0, assignment.maxReviews);

    // Create peer review assignments
    const reviews = await Promise.all(
      selectedReviewers.map(reviewer => 
        prisma.peerReview.create({
          data: {
            assignmentId,
            submissionId,
            reviewerId: reviewer.studentId,
            dueDate: assignment.dueDate,
            status: PeerReviewStatus.ASSIGNED,
          },
        })
      )
    );

    return reviews;
  }

  // Submit a peer review
  static async submitReview(reviewId: string, data: {
    score?: number;
    feedback?: string;
    rubricScores?: any;
  }) {
    return await prisma.peerReview.update({
      where: { id: reviewId },
      data: {
        ...data,
        status: PeerReviewStatus.COMPLETED,
        submittedAt: new Date(),
      },
    });
  }

  // Get reviews assigned to a student
  static async getAssignedReviews(reviewerId: string) {
    return await prisma.peerReview.findMany({
      where: { reviewerId },
      include: {
        assignment: true,
        submission: {
          select: {
            id: true,
            title: true,
            content: true,
            files: true,
            submittedAt: true,
            // Don't include student info for anonymous reviews
          },
        },
        rubric: true,
      },
      orderBy: { dueDate: 'asc' },
    });
  }

  // Get reviews received for a submission
  static async getReceivedReviews(submissionId: string) {
    return await prisma.peerReview.findMany({
      where: { submissionId },
      include: {
        rubric: true,
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  // Assess review quality and provide calibration
  static async assessReviewQuality(reviewId: string, expertScore: number) {
    const review = await prisma.peerReview.findUnique({
      where: { id: reviewId },
    });

    if (!review || !review.score) {
      throw new Error('Review not found or not completed');
    }

    const difference = Math.abs(expertScore - review.score);
    const isAcceptable = difference <= 10; // Within 10 points is acceptable
    
    let quality: ReviewQuality;
    if (difference <= 5) quality = ReviewQuality.EXCELLENT;
    else if (difference <= 10) quality = ReviewQuality.GOOD;
    else if (difference <= 20) quality = ReviewQuality.FAIR;
    else quality = ReviewQuality.POOR;

    // Update review quality
    await prisma.peerReview.update({
      where: { id: reviewId },
      data: {
        quality,
        qualityScore: 100 - difference,
        isCalibrated: true,
      },
    });

    // Record calibration data
    await prisma.peerReviewCalibration.create({
      data: {
        assignmentId: review.assignmentId,
        reviewerId: review.reviewerId,
        expertScore,
        peerScore: review.score,
        difference,
        isAcceptable,
      },
    });

    return { quality, difference, isAcceptable };
  }

  // Get analytics for peer review assignment
  static async getAssignmentAnalytics(assignmentId: string) {
    const assignment = await prisma.peerReviewAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        submissions: {
          include: {
            reviewsReceived: true,
          },
        },
        reviews: {
          include: {
            submission: true,
          },
        },
      },
    });

    if (!assignment) throw new Error('Assignment not found');

    const totalSubmissions = assignment.submissions.length;
    const totalReviews = assignment.reviews.length;
    const completedReviews = assignment.reviews.filter(r => r.status === PeerReviewStatus.COMPLETED).length;
    const averageScore = assignment.reviews
      .filter(r => r.score !== null)
      .reduce((sum, r) => sum + (r.score || 0), 0) / completedReviews || 0;

    const qualityDistribution = assignment.reviews
      .filter(r => r.quality)
      .reduce((acc, r) => {
        acc[r.quality!] = (acc[r.quality!] || 0) + 1;
        return acc;
      }, {} as Record<ReviewQuality, number>);

    return {
      totalSubmissions,
      totalReviews,
      completedReviews,
      completionRate: (completedReviews / totalReviews) * 100,
      averageScore,
      qualityDistribution,
    };
  }

  // Create a peer review rubric
  static async createRubric(data: {
    name: string;
    description?: string;
    criteria: any[];
    maxScore?: number;
  }) {
    return await prisma.peerReviewRubric.create({
      data: {
        ...data,
        maxScore: data.maxScore || 100,
      },
    });
  }

  // Get all rubrics
  static async getRubrics() {
    return await prisma.peerReviewRubric.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }
}