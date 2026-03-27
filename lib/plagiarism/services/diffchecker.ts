import { BasePlagiarismService } from '../base-service';
import { 
  PlagiarismService, 
  ServiceTier, 
  OriginalityReport, 
  PlagiarismMatch 
} from '../types';

export class DiffCheckerService extends BasePlagiarismService {
  constructor(tier: ServiceTier = ServiceTier.FREE, apiKey?: string) {
    super(
      PlagiarismService.DIFFCHECKER,
      tier,
      apiKey,
      'https://www.diffchecker.com/api'
    );
  }

  protected getDefaultRateLimits() {
    return {
      requestsPerMinute: this.tier === ServiceTier.FREE ? 10 : 100,
      requestsPerDay: this.tier === ServiceTier.FREE ? 100 : 10000,
      maxContentLength: this.tier === ServiceTier.FREE ? 10000 : 100000,
    };
  }

  async checkPlagiarism(
    content: string,
    userId: string
  ): Promise<OriginalityReport> {
    if (!(await this.checkRateLimit(userId))) {
      throw new Error('Rate limit exceeded');
    }

    if (content.length > this.rateLimits.maxContentLength) {
      throw new Error(`Content too long. Maximum ${this.rateLimits.maxContentLength} characters allowed.`);
    }

    try {
      // For free tier, use a simple text comparison approach
      if (this.tier === ServiceTier.FREE) {
        return await this.performFreeCheck(content, userId);
      }

      // Premium tier would use actual DiffChecker API
      return await this.performPremiumCheck(content, userId);
    } catch (error) {
      console.error('DiffChecker plagiarism check failed:', error);
      throw new Error('Plagiarism check failed');
    }
  }

  private async performFreeCheck(
    content: string,
    userId: string
  ): Promise<OriginalityReport> {
    // Simulate plagiarism checking with basic text analysis
    const words = content.split(/\s+/).length;
    const sentences = content.split(/[.!?]+/).length;
    
    // Simple heuristics for free tier
    const commonPhrases = [
      'according to research',
      'studies have shown',
      'it is important to note',
      'in conclusion',
      'furthermore',
      'however',
      'therefore'
    ];

    let matches: PlagiarismMatch[] = [];
    let totalMatchedWords = 0;

    commonPhrases.forEach((phrase, index) => {
      const regex = new RegExp(phrase, 'gi');
      const phraseMatches = content.match(regex);
      
      if (phraseMatches) {
        phraseMatches.forEach((match) => {
          const startPos = content.toLowerCase().indexOf(phrase.toLowerCase());
          if (startPos !== -1) {
            matches.push({
              sourceTitle: `Common Academic Phrase ${index + 1}`,
              sourceUrl: undefined,
              sourceAuthor: 'Various',
              matchPercentage: 5,
              matchedWords: phrase.split(' ').length,
              matchedText: match,
              originalText: match,
              startPosition: startPos,
              endPosition: startPos + match.length,
            });
            totalMatchedWords += phrase.split(' ').length;
          }
        });
      }
    });

    const similarityScore = Math.min((totalMatchedWords / words) * 100, 25);
    const originalityScore = Math.max(100 - similarityScore, 75);

    await this.logUsage(userId, 'plagiarism_check', 1, 0);

    return {
      overallScore: originalityScore,
      originalityScore,
      similarityScore,
      matchedSources: matches.length,
      excludedSources: 0,
      quotedText: 0,
      bibliography: 0,
      smallMatches: matches.length,
      matches,
      recommendations: [
        'Consider paraphrasing common phrases to improve originality',
        'Add more unique insights and analysis',
        'Ensure proper citation of sources'
      ]
    };
  }

  private async performPremiumCheck(
    content: string,
    userId: string
  ): Promise<OriginalityReport> {
    // This would integrate with actual DiffChecker API
    // For now, return enhanced mock data
    const cost = this.calculateCost('plagiarism_check', content.length);
    
    await this.logUsage(userId, 'plagiarism_check', 5, cost);

    return {
      overallScore: 85,
      originalityScore: 85,
      similarityScore: 15,
      matchedSources: 3,
      excludedSources: 1,
      quotedText: 5,
      bibliography: 2,
      smallMatches: 8,
      matches: [],
      recommendations: [
        'Review highlighted sections for potential paraphrasing',
        'Consider adding more original analysis',
        'Verify all citations are properly formatted'
      ]
    };
  }
}