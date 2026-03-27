import { BasePlagiarismService } from '../base-service';
import { 
  PlagiarismService, 
  ServiceTier, 
  WritingAssistanceResult,
  GrammarIssue,
  StyleIssue
} from '../types';

export class LanguageToolService extends BasePlagiarismService {
  constructor(tier: ServiceTier = ServiceTier.FREE, apiKey?: string) {
    super(
      PlagiarismService.LANGUAGETOOL,
      tier,
      apiKey,
      tier === ServiceTier.FREE 
        ? 'https://api.languagetool.org/v2'
        : 'https://api.languagetoolplus.com/v2'
    );
  }

  protected getDefaultRateLimits() {
    return {
      requestsPerMinute: this.tier === ServiceTier.FREE ? 20 : 200,
      requestsPerDay: this.tier === ServiceTier.FREE ? 500 : 50000,
      maxContentLength: this.tier === ServiceTier.FREE ? 20000 : 200000,
    };
  }

  async checkGrammar(
    content: string,
    userId: string,
    language: string = 'en-US'
  ): Promise<WritingAssistanceResult> {
    if (!(await this.checkRateLimit(userId))) {
      throw new Error('Rate limit exceeded');
    }

    if (content.length > this.rateLimits.maxContentLength) {
      throw new Error(`Content too long. Maximum ${this.rateLimits.maxContentLength} characters allowed.`);
    }

    try {
      const response = await this.makeRequest('/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          text: content,
          language: language,
          enabledOnly: 'false',
          level: this.tier === ServiceTier.PREMIUM ? 'picky' : 'default',
        }),
      });

      const data = await response.json();
      const result = this.parseLanguageToolResponse(data, content);
      
      const cost = this.calculateCost('grammar_check', content.length);
      await this.logUsage(userId, 'grammar_check', 1, cost);

      return result;
    } catch (error) {
      console.error('LanguageTool grammar check failed:', error);
      throw new Error('Grammar check failed');
    }
  }

  private parseLanguageToolResponse(
    data: any,
    originalContent: string
  ): WritingAssistanceResult {
    const grammarIssues: GrammarIssue[] = [];
    const styleIssues: StyleIssue[] = [];

    data.matches?.forEach((match: any) => {
      const issue = {
        message: match.message,
        shortMessage: match.shortMessage || match.message,
        offset: match.offset,
        length: match.length,
        replacements: match.replacements?.map((r: any) => r.value) || [],
        rule: match.rule?.id || 'unknown',
        category: match.rule?.category?.name || 'general',
      };

      if (match.rule?.category?.name === 'STYLE') {
        styleIssues.push({
          message: issue.message,
          offset: issue.offset,
          length: issue.length,
          suggestions: issue.replacements,
          type: issue.rule,
        });
      } else {
        grammarIssues.push(issue);
      }
    });

    // Calculate readability scores
    const sentences = originalContent.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const words = originalContent.split(/\s+/).filter(w => w.length > 0);
    const avgWordsPerSentence = words.length / sentences.length;
    
    // Simple readability calculation (Flesch Reading Ease approximation)
    const readabilityScore = Math.max(0, Math.min(100, 
      206.835 - (1.015 * avgWordsPerSentence) - (84.6 * (this.countSyllables(originalContent) / words.length))
    ));

    const clarityScore = Math.max(0, 100 - (grammarIssues.length * 2) - (styleIssues.length * 1));

    return {
      grammarIssues,
      styleIssues,
      clarityScore,
      readabilityScore,
      suggestions: this.generateSuggestions(grammarIssues, styleIssues),
    };
  }

  private countSyllables(text: string): number {
    // Simple syllable counting approximation
    const words = text.toLowerCase().split(/\s+/);
    let syllableCount = 0;

    words.forEach(word => {
      const cleanWord = word.replace(/[^a-z]/g, '');
      if (cleanWord.length === 0) return;

      const vowels = cleanWord.match(/[aeiouy]+/g);
      let count = vowels ? vowels.length : 1;
      
      // Adjust for silent e
      if (cleanWord.endsWith('e')) count--;
      
      // Ensure at least 1 syllable
      syllableCount += Math.max(1, count);
    });

    return syllableCount;
  }

  private generateSuggestions(
    grammarIssues: GrammarIssue[],
    styleIssues: StyleIssue[]
  ): string[] {
    const suggestions: string[] = [];

    if (grammarIssues.length > 0) {
      suggestions.push(`Fix ${grammarIssues.length} grammar issue${grammarIssues.length > 1 ? 's' : ''} to improve clarity`);
    }

    if (styleIssues.length > 0) {
      suggestions.push(`Address ${styleIssues.length} style suggestion${styleIssues.length > 1 ? 's' : ''} to enhance readability`);
    }

    const commonIssues = grammarIssues.reduce((acc, issue) => {
      acc[issue.category] = (acc[issue.category] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    Object.entries(commonIssues).forEach(([category, count]) => {
      if (count > 2) {
        suggestions.push(`Focus on ${category.toLowerCase()} rules - ${count} issues found`);
      }
    });

    if (suggestions.length === 0) {
      suggestions.push('Your writing looks good! Consider reviewing for clarity and flow.');
    }

    return suggestions;
  }
}