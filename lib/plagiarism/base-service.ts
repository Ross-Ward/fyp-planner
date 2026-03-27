import { PlagiarismService, ServiceTier } from './types';

export abstract class BasePlagiarismService {
  protected service: PlagiarismService;
  protected tier: ServiceTier;
  protected apiKey?: string;
  protected baseUrl: string;
  protected rateLimits: {
    requestsPerMinute: number;
    requestsPerDay: number;
    maxContentLength: number;
  };

  constructor(
    service: PlagiarismService,
    tier: ServiceTier,
    apiKey?: string,
    baseUrl?: string
  ) {
    this.service = service;
    this.tier = tier;
    this.apiKey = apiKey;
    this.baseUrl = baseUrl || '';
    this.rateLimits = this.getDefaultRateLimits();
  }

  protected abstract getDefaultRateLimits(): {
    requestsPerMinute: number;
    requestsPerDay: number;
    maxContentLength: number;
  };

  protected async makeRequest(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<Response> {
    const url = `${this.baseUrl}${endpoint}`;
    
    const defaultHeaders: HeadersInit = {
      'Content-Type': 'application/json',
      'User-Agent': 'FYP-Planner/1.0',
    };

    if (this.apiKey) {
      defaultHeaders['Authorization'] = `Bearer ${this.apiKey}`;
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return response;
  }

  protected calculateCost(operation: string, contentLength: number): number {
    // Base cost calculation - can be overridden by specific services
    if (this.tier === ServiceTier.FREE) {
      return 0;
    }

    const baseCost = {
      plagiarism_check: 0.01,
      citation_verification: 0.005,
      grammar_check: 0.002,
    };

    const operationCost = baseCost[operation as keyof typeof baseCost] || 0.01;
    const lengthMultiplier = Math.ceil(contentLength / 1000);
    
    return operationCost * lengthMultiplier;
  }

  protected async checkRateLimit(userId: string): Promise<boolean> {
    // Implementation would check against database or cache
    // For now, return true (no rate limiting)
    return true;
  }

  protected async logUsage(
    userId: string,
    operation: string,
    creditsUsed: number,
    cost?: number
  ): Promise<void> {
    // Log usage to database for tracking and billing
    // Implementation would use Prisma to create ServiceUsage record
  }
}