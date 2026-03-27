import { prisma } from './prisma';

export interface PresentationData {
  presenterId: string;
  projectId?: string;
  title: string;
  description?: string;
  content: any; // Presentation slides/content
  isPublic?: boolean;
  scheduledAt?: Date;
  duration?: number;
  maxAudience?: number;
  thumbnailUrl?: string;
}

export interface ProjectShowcaseData {
  projectId: string;
  title: string;
  description: string;
  category: string;
  tags?: string[];
  mediaUrls?: string[];
  demoUrl?: string;
  repoUrl?: string;
  isPublic?: boolean;
  isFeatured?: boolean;
}

export interface PresentationSessionData {
  presentationId: string;
  isRecorded?: boolean;
  recordingUrl?: string;
  chatLog?: any[];
  pollResults?: any[];
}

export class PresentationShowcaseService {
  // Presentation Management
  static async createPresentation(data: PresentationData) {
    return await prisma.presentation.create({
      data: {
        ...data,
        isPublic: data.isPublic ?? false,
      },
    });
  }

  static async getPresentations(filters?: {
    presenterId?: string;
    projectId?: string;
    isPublic?: boolean;
  }) {
    const where: any = {};
    if (filters?.presenterId) where.presenterId = filters.presenterId;
    if (filters?.projectId) where.projectId = filters.projectId;
    if (filters?.isPublic !== undefined) where.isPublic = filters.isPublic;

    return await prisma.presentation.findMany({
      where,
      include: {
        sessions: {
          orderBy: { startedAt: 'desc' },
          take: 1,
        },
        _count: {
          select: {
            sessions: true,
            feedback: true,
            votes: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async getPresentation(id: string) {
    return await prisma.presentation.findUnique({
      where: { id },
      include: {
        sessions: {
          include: {
            attendees: true,
          },
          orderBy: { startedAt: 'desc' },
        },
        feedback: {
          orderBy: { createdAt: 'desc' },
        },
        votes: true,
      },
    });
  }

  static async updatePresentation(id: string, data: Partial<PresentationData>) {
    return await prisma.presentation.update({
      where: { id },
      data,
    });
  }

  static async deletePresentation(id: string) {
    return await prisma.presentation.delete({
      where: { id },
    });
  }

  // Presentation Sessions
  static async startPresentationSession(data: PresentationSessionData) {
    return await prisma.presentationSession.create({
      data: {
        ...data,
        startedAt: new Date(),
      },
    });
  }

  static async endPresentationSession(sessionId: string, data?: {
    recordingUrl?: string;
    chatLog?: any[];
    pollResults?: any[];
  }) {
    return await prisma.presentationSession.update({
      where: { id: sessionId },
      data: {
        ...data,
        endedAt: new Date(),
      },
    });
  }

  static async joinPresentationSession(sessionId: string, userId?: string) {
    const attendee = await prisma.presentationAttendee.create({
      data: {
        sessionId,
        userId,
        joinedAt: new Date(),
      },
    });

    // Update attendee count
    await prisma.presentationSession.update({
      where: { id: sessionId },
      data: {
        attendeeCount: {
          increment: 1,
        },
      },
    });

    return attendee;
  }

  static async leavePresentationSession(sessionId: string, userId?: string) {
    const attendee = await prisma.presentationAttendee.findFirst({
      where: {
        sessionId,
        userId,
        leftAt: null,
      },
    });

    if (attendee) {
      const duration = Math.floor((new Date().getTime() - attendee.joinedAt.getTime()) / 60000);
      
      await prisma.presentationAttendee.update({
        where: { id: attendee.id },
        data: {
          leftAt: new Date(),
          duration,
        },
      });
    }
  }

  // Presentation Feedback
  static async addPresentationFeedback(data: {
    presentationId: string;
    authorId?: string;
    rating: number;
    comment?: string;
    isPublic?: boolean;
  }) {
    return await prisma.presentationFeedback.create({
      data: {
        ...data,
        isPublic: data.isPublic ?? true,
      },
    });
  }

  static async getPresentationFeedback(presentationId: string) {
    return await prisma.presentationFeedback.findMany({
      where: { 
        presentationId,
        isPublic: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Presentation Voting
  static async voteOnPresentation(presentationId: string, userId: string, value: number) {
    // Remove existing vote if any
    await prisma.presentationVote.deleteMany({
      where: { presentationId, userId },
    });

    // Add new vote
    const vote = await prisma.presentationVote.create({
      data: {
        presentationId,
        userId,
        value,
      },
    });

    // Update like count
    if (value === 1) {
      await prisma.presentation.update({
        where: { id: presentationId },
        data: {
          likeCount: {
            increment: 1,
          },
        },
      });
    }

    return vote;
  }

  // Project Showcase Management
  static async createProjectShowcase(data: ProjectShowcaseData) {
    return await prisma.projectShowcase.create({
      data: {
        ...data,
        tags: data.tags || [],
        mediaUrls: data.mediaUrls || [],
        isPublic: data.isPublic ?? false,
        isFeatured: data.isFeatured ?? false,
      },
    });
  }

  static async getProjectShowcases(filters?: {
    category?: string;
    isPublic?: boolean;
    isFeatured?: boolean;
    search?: string;
  }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.isPublic !== undefined) where.isPublic = filters.isPublic;
    if (filters?.isFeatured !== undefined) where.isFeatured = filters.isFeatured;
    
    if (filters?.search) {
      where.OR = [
        { title: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
        { tags: { has: filters.search } },
      ];
    }

    return await prisma.projectShowcase.findMany({
      where,
      include: {
        _count: {
          select: {
            comments: true,
            votes: true,
          },
        },
      },
      orderBy: [
        { isFeatured: 'desc' },
        { createdAt: 'desc' },
      ],
    });
  }

  static async getProjectShowcase(id: string) {
    const showcase = await prisma.projectShowcase.findUnique({
      where: { id },
      include: {
        comments: {
          include: {
            replies: true,
          },
          where: { parentId: null },
          orderBy: { createdAt: 'desc' },
        },
        votes: true,
        _count: {
          select: {
            comments: true,
            votes: true,
          },
        },
      },
    });

    if (showcase) {
      // Increment view count
      await prisma.projectShowcase.update({
        where: { id },
        data: {
          viewCount: {
            increment: 1,
          },
        },
      });
    }

    return showcase;
  }

  static async updateProjectShowcase(id: string, data: Partial<ProjectShowcaseData>) {
    return await prisma.projectShowcase.update({
      where: { id },
      data: {
        ...data,
        tags: data.tags || undefined,
        mediaUrls: data.mediaUrls || undefined,
      },
    });
  }

  static async deleteProjectShowcase(id: string) {
    return await prisma.projectShowcase.delete({
      where: { id },
    });
  }

  // Showcase Comments
  static async addShowcaseComment(data: {
    showcaseId: string;
    authorId: string;
    content: string;
    parentId?: string;
  }) {
    return await prisma.showcaseComment.create({
      data,
      include: {
        replies: true,
      },
    });
  }

  static async getShowcaseComments(showcaseId: string) {
    return await prisma.showcaseComment.findMany({
      where: { 
        showcaseId,
        parentId: null,
      },
      include: {
        replies: {
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Showcase Voting
  static async voteOnShowcase(showcaseId: string, userId: string, value: number) {
    // Remove existing vote if any
    await prisma.showcaseVote.deleteMany({
      where: { showcaseId, userId },
    });

    // Add new vote
    const vote = await prisma.showcaseVote.create({
      data: {
        showcaseId,
        userId,
        value,
      },
    });

    // Update like count
    if (value === 1) {
      await prisma.projectShowcase.update({
        where: { id: showcaseId },
        data: {
          likeCount: {
            increment: 1,
          },
        },
      });
    }

    return vote;
  }

  // Analytics
  static async getPresentationAnalytics(presentationId: string) {
    const presentation = await prisma.presentation.findUnique({
      where: { id: presentationId },
      include: {
        sessions: {
          include: {
            attendees: true,
          },
        },
        feedback: true,
        votes: true,
      },
    });

    if (!presentation) throw new Error('Presentation not found');

    const totalSessions = presentation.sessions.length;
    const totalAttendees = presentation.sessions.reduce((sum, session) => sum + session.attendeeCount, 0);
    const averageAttendees = totalSessions > 0 ? totalAttendees / totalSessions : 0;
    const averageRating = presentation.feedback.length > 0 
      ? presentation.feedback.reduce((sum, f) => sum + f.rating, 0) / presentation.feedback.length 
      : 0;
    const totalDuration = presentation.sessions.reduce((sum, session) => {
      if (session.endedAt) {
        return sum + (session.endedAt.getTime() - session.startedAt.getTime()) / 60000;
      }
      return sum;
    }, 0);

    return {
      totalSessions,
      totalAttendees,
      averageAttendees,
      averageRating,
      totalDuration,
      viewCount: presentation.viewCount,
      likeCount: presentation.likeCount,
      feedbackCount: presentation.feedback.length,
    };
  }

  static async getShowcaseAnalytics(showcaseId: string) {
    const showcase = await prisma.projectShowcase.findUnique({
      where: { id: showcaseId },
      include: {
        comments: true,
        votes: true,
      },
    });

    if (!showcase) throw new Error('Showcase not found');

    const likeCount = showcase.votes.filter(v => v.value === 1).length;
    const dislikeCount = showcase.votes.filter(v => v.value === -1).length;

    return {
      viewCount: showcase.viewCount,
      likeCount,
      dislikeCount,
      commentCount: showcase.comments.length,
      engagementRate: showcase.viewCount > 0 ? ((likeCount + showcase.comments.length) / showcase.viewCount) * 100 : 0,
    };
  }

  // Featured Content Management
  static async featureShowcase(showcaseId: string, isFeatured: boolean) {
    return await prisma.projectShowcase.update({
      where: { id: showcaseId },
      data: { isFeatured },
    });
  }

  static async getFeaturedShowcases(limit = 6) {
    return await prisma.projectShowcase.findMany({
      where: { 
        isFeatured: true,
        isPublic: true,
      },
      include: {
        _count: {
          select: {
            comments: true,
            votes: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }
}