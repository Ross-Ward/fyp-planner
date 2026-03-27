import { prisma } from '../prisma';
import { UsageLimit, AIModel } from './types';
import { DEFAULT_USAGE_LIMITS } from './config';

export class UsageManager {
  async checkUsageLimit(userId: string, model: AIModel, tokensRequested: number): Promise<boolean> {
    const usage = await this.getUserUsage(userId, model.id);
    const limits = DEFAULT_USAGE_LIMITS[model.tier];

    // Check daily limits
    if (usage.dailyUsed + tokensRequested > limits.dailyTokens) {
      return false;
    }

    // Check monthly limits
    if (usage.monthlyUsed + tokensRequested > limits.monthlyTokens) {
      return false;
    }

    // Check cost limits for paid models
    if (model.tier === 'paid' && model.costPerToken) {
      const additionalCost = tokensRequested * model.costPerToken;
      const currentDailyCost = await this.getDailyCost(userId);
      const currentMonthlyCost = await this.getMonthlyCost(userId);

      if (currentDailyCost + additionalCost > limits.dailyCost) {
        return false;
      }

      if (currentMonthlyCost + additionalCost > limits.monthlyCost) {
        return false;
      }
    }

    return true;
  }

  async recordUsage(userId: string, modelId: string, tokensUsed: number, cost: number = 0): Promise<void> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    try {
      await prisma.aIUsage.upsert({
        where: {
          userId_modelId_date: {
            userId,
            modelId,
            date: today
          }
        },
        update: {
          tokensUsed: {
            increment: tokensUsed
          },
          cost: {
            increment: cost
          },
          requestCount: {
            increment: 1
          }
        },
        create: {
          userId,
          modelId,
          date: today,
          tokensUsed,
          cost,
          requestCount: 1
        }
      });
    } catch (error) {
      console.error('Failed to record AI usage:', error);
      throw new Error('Usage recording failed');
    }
  }

  async getUserUsage(userId: string, modelId: string): Promise<UsageLimit> {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [dailyUsage, monthlyUsage] = await Promise.all([
      prisma.aIUsage.findFirst({
        where: {
          userId,
          modelId,
          date: today
        }
      }),
      prisma.aIUsage.aggregate({
        where: {
          userId,
          modelId,
          date: {
            gte: monthStart
          }
        },
        _sum: {
          tokensUsed: true
        }
      })
    ]);

    return {
      userId,
      model: modelId,
      dailyLimit: DEFAULT_USAGE_LIMITS.free.dailyTokens, // This should be dynamic based on user tier
      monthlyLimit: DEFAULT_USAGE_LIMITS.free.monthlyTokens,
      dailyUsed: dailyUsage?.tokensUsed || 0,
      monthlyUsed: monthlyUsage._sum.tokensUsed || 0,
      lastReset: today
    };
  }

  async getDailyCost(userId: string): Promise<number> {
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    const result = await prisma.aIUsage.aggregate({
      where: {
        userId,
        date: todayStart
      },
      _sum: {
        cost: true
      }
    });

    return result._sum.cost || 0;
  }

  async getMonthlyCost(userId: string): Promise<number> {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const result = await prisma.aIUsage.aggregate({
      where: {
        userId,
        date: {
          gte: monthStart
        }
      },
      _sum: {
        cost: true
      }
    });

    return result._sum.cost || 0;
  }

  async getUsageStats(userId: string, days: number = 30): Promise<any> {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const usage = await prisma.aIUsage.findMany({
      where: {
        userId,
        date: {
          gte: startDate
        }
      },
      orderBy: {
        date: 'asc'
      }
    });

    const totalTokens = usage.reduce((sum, record) => sum + record.tokensUsed, 0);
    const totalCost = usage.reduce((sum, record) => sum + record.cost, 0);
    const totalRequests = usage.reduce((sum, record) => sum + record.requestCount, 0);

    return {
      totalTokens,
      totalCost,
      totalRequests,
      dailyUsage: usage,
      averageTokensPerRequest: totalRequests > 0 ? totalTokens / totalRequests : 0,
      averageCostPerRequest: totalRequests > 0 ? totalCost / totalRequests : 0
    };
  }

  async resetDailyUsage(userId: string): Promise<void> {
    // This would typically be called by a cron job
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    // Archive old usage data if needed
    // For now, we just rely on the date-based queries
  }

  async upgradeUserTier(userId: string, tier: 'free' | 'paid'): Promise<void> {
    // Update user's AI tier in the database
    await prisma.user.update({
      where: { id: userId },
      data: {
        aiTier: tier
      }
    });
  }

  async getUserTier(userId: string): Promise<'free' | 'paid'> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { aiTier: true }
    });

    return (user?.aiTier as 'free' | 'paid') || 'free';
  }
}