import { prisma } from './prisma';

export interface StudyGroupData {
  name: string;
  description?: string;
  courseId?: string;
  maxMembers?: number;
  isPublic?: boolean;
  createdById: string;
}

export interface ForumTopicData {
  title: string;
  description?: string;
  groupId?: string;
  authorId: string;
  tags?: string[];
  isPinned?: boolean;
}

export interface ForumPostData {
  topicId: string;
  authorId: string;
  content: string;
  parentId?: string;
}

export interface GroupResourceData {
  groupId: string;
  uploaderId: string;
  title: string;
  description?: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  tags?: string[];
  isPublic?: boolean;
}

export class CollaborativeLearningService {
  // Study Group Management
  static async createStudyGroup(data: StudyGroupData) {
    const group = await prisma.studyGroup.create({
      data: {
        ...data,
        maxMembers: data.maxMembers || 10,
        isPublic: data.isPublic ?? true,
      },
    });

    // Add creator as admin member
    await prisma.studyGroupMember.create({
      data: {
        groupId: group.id,
        userId: data.createdById,
        role: 'admin',
      },
    });

    return group;
  }

  static async getStudyGroups(userId?: string, isPublic?: boolean) {
    const where: any = {};
    if (isPublic !== undefined) where.isPublic = isPublic;

    const groups = await prisma.studyGroup.findMany({
      where,
      include: {
        members: {
          include: {
            group: false,
          },
        },
        _count: {
          select: {
            members: true,
            discussions: true,
            resources: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // If userId provided, add membership info
    if (userId) {
      return groups.map(group => ({
        ...group,
        isMember: group.members.some(member => member.userId === userId),
        userRole: group.members.find(member => member.userId === userId)?.role,
      }));
    }

    return groups;
  }

  static async joinStudyGroup(groupId: string, userId: string) {
    const group = await prisma.studyGroup.findUnique({
      where: { id: groupId },
      include: { _count: { select: { members: true } } },
    });

    if (!group) throw new Error('Study group not found');
    if (group._count.members >= group.maxMembers) {
      throw new Error('Study group is full');
    }

    return await prisma.studyGroupMember.create({
      data: {
        groupId,
        userId,
        role: 'member',
      },
    });
  }

  static async leaveStudyGroup(groupId: string, userId: string) {
    return await prisma.studyGroupMember.delete({
      where: {
        groupId_userId: {
          groupId,
          userId,
        },
      },
    });
  }

  static async getStudyGroupMembers(groupId: string) {
    return await prisma.studyGroupMember.findMany({
      where: { groupId },
      orderBy: { joinedAt: 'asc' },
    });
  }

  // Forum Management
  static async createForumTopic(data: ForumTopicData) {
    return await prisma.forumTopic.create({
      data: {
        ...data,
        tags: data.tags || [],
      },
      include: {
        group: true,
      },
    });
  }

  static async getForumTopics(groupId?: string, authorId?: string) {
    const where: any = {};
    if (groupId) where.groupId = groupId;
    if (authorId) where.authorId = authorId;

    return await prisma.forumTopic.findMany({
      where,
      include: {
        group: true,
        _count: {
          select: {
            posts: true,
          },
        },
      },
      orderBy: [
        { isPinned: 'desc' },
        { updatedAt: 'desc' },
      ],
    });
  }

  static async createForumPost(data: ForumPostData) {
    const post = await prisma.forumPost.create({
      data,
    });

    // Update topic's updatedAt
    await prisma.forumTopic.update({
      where: { id: data.topicId },
      data: { updatedAt: new Date() },
    });

    return post;
  }

  static async getForumPosts(topicId: string) {
    return await prisma.forumPost.findMany({
      where: { 
        topicId,
        isDeleted: false,
      },
      include: {
        replies: {
          where: { isDeleted: false },
          orderBy: { createdAt: 'asc' },
        },
        votes: true,
        _count: {
          select: {
            replies: true,
            votes: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  static async voteOnPost(postId: string, userId: string, value: number) {
    // Remove existing vote if any
    await prisma.postVote.deleteMany({
      where: { postId, userId },
    });

    // Add new vote
    return await prisma.postVote.create({
      data: {
        postId,
        userId,
        value,
      },
    });
  }

  // Group Resources
  static async addGroupResource(data: GroupResourceData) {
    return await prisma.groupResource.create({
      data: {
        ...data,
        tags: data.tags || [],
      },
    });
  }

  static async getGroupResources(groupId: string, isPublic?: boolean) {
    const where: any = { groupId };
    if (isPublic !== undefined) where.isPublic = isPublic;

    return await prisma.groupResource.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
  }

  static async downloadResource(resourceId: string) {
    await prisma.groupResource.update({
      where: { id: resourceId },
      data: {
        downloads: {
          increment: 1,
        },
      },
    });
  }

  // Knowledge Sharing
  static async createKnowledgeArticle(data: {
    authorId: string;
    title: string;
    content: string;
    summary?: string;
    category: string;
    tags?: string[];
    difficulty?: string;
    isPublished?: boolean;
  }) {
    return await prisma.knowledgeArticle.create({
      data: {
        ...data,
        tags: data.tags || [],
        difficulty: data.difficulty || 'beginner',
        isPublished: data.isPublished ?? false,
      },
    });
  }

  static async getKnowledgeArticles(filters?: {
    category?: string;
    difficulty?: string;
    authorId?: string;
    isPublished?: boolean;
  }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.difficulty) where.difficulty = filters.difficulty;
    if (filters?.authorId) where.authorId = filters.authorId;
    if (filters?.isPublished !== undefined) where.isPublished = filters.isPublished;

    return await prisma.knowledgeArticle.findMany({
      where,
      include: {
        _count: {
          select: {
            comments: true,
            likes: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async likeArticle(articleId: string, userId: string) {
    try {
      await prisma.articleLike.create({
        data: { articleId, userId },
      });

      // Update like count
      await prisma.knowledgeArticle.update({
        where: { id: articleId },
        data: {
          likeCount: {
            increment: 1,
          },
        },
      });
    } catch (error) {
      // If already liked, unlike
      await prisma.articleLike.delete({
        where: {
          articleId_userId: {
            articleId,
            userId,
          },
        },
      });

      await prisma.knowledgeArticle.update({
        where: { id: articleId },
        data: {
          likeCount: {
            decrement: 1,
          },
        },
      });
    }
  }

  static async addArticleComment(data: {
    articleId: string;
    authorId: string;
    content: string;
    parentId?: string;
  }) {
    return await prisma.articleComment.create({
      data,
      include: {
        replies: true,
      },
    });
  }

  // Q&A System
  static async createQuestion(data: {
    authorId: string;
    title: string;
    content: string;
    category: string;
    tags?: string[];
  }) {
    return await prisma.qAQuestion.create({
      data: {
        ...data,
        tags: data.tags || [],
      },
    });
  }

  static async getQuestions(filters?: {
    category?: string;
    authorId?: string;
    isAnswered?: boolean;
  }) {
    const where: any = {};
    if (filters?.category) where.category = filters.category;
    if (filters?.authorId) where.authorId = filters.authorId;
    if (filters?.isAnswered !== undefined) where.isAnswered = filters.isAnswered;

    return await prisma.qAQuestion.findMany({
      where,
      include: {
        acceptedAnswer: true,
        _count: {
          select: {
            answers: true,
            votes: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  static async createAnswer(data: {
    questionId: string;
    authorId: string;
    content: string;
  }) {
    return await prisma.qAAnswer.create({
      data,
    });
  }

  static async acceptAnswer(questionId: string, answerId: string) {
    // Mark answer as accepted
    await prisma.qAAnswer.update({
      where: { id: answerId },
      data: { isAccepted: true },
    });

    // Update question
    await prisma.qAQuestion.update({
      where: { id: questionId },
      data: {
        isAnswered: true,
        acceptedAnswerId: answerId,
      },
    });
  }

  static async voteOnQuestion(questionId: string, userId: string, value: number) {
    // Remove existing vote if any
    await prisma.questionVote.deleteMany({
      where: { questionId, userId },
    });

    // Add new vote
    const vote = await prisma.questionVote.create({
      data: {
        questionId,
        userId,
        value,
      },
    });

    // Update vote score
    const votes = await prisma.questionVote.findMany({
      where: { questionId },
    });

    const voteScore = votes.reduce((sum, v) => sum + v.value, 0);

    await prisma.qAQuestion.update({
      where: { id: questionId },
      data: { voteScore },
    });

    return vote;
  }

  static async voteOnAnswer(answerId: string, userId: string, value: number) {
    // Remove existing vote if any
    await prisma.answerVote.deleteMany({
      where: { answerId, userId },
    });

    // Add new vote
    const vote = await prisma.answerVote.create({
      data: {
        answerId,
        userId,
        value,
      },
    });

    // Update vote score
    const votes = await prisma.answerVote.findMany({
      where: { answerId },
    });

    const voteScore = votes.reduce((sum, v) => sum + v.value, 0);

    await prisma.qAAnswer.update({
      where: { id: answerId },
      data: { voteScore },
    });

    return vote;
  }
}