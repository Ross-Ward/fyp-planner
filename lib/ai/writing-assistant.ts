import { AIService } from './ai-service';
import { prisma } from '../prisma';

export interface WritingAnalysis {
  grammarIssues: GrammarIssue[];
  styleIssues: StyleIssue[];
  clarityScore: number;
  readabilityScore: number;
  suggestions: WritingSuggestion[];
  overallScore: number;
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
}

export interface GrammarIssue {
  type: 'grammar' | 'spelling' | 'punctuation';
  message: string;
  startIndex: number;
  endIndex: number;
  suggestions: string[];
  severity: 'low' | 'medium' | 'high';
}

export interface StyleIssue {
  type: 'wordiness' | 'passive_voice' | 'repetition' | 'formality' | 'clarity';
  message: string;
  startIndex: number;
  endIndex: number;
  suggestions: string[];
  severity: 'low' | 'medium' | 'high';
}

export interface WritingSuggestion {
  type: 'improvement' | 'enhancement' | 'academic_style' | 'structure';
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  actionable: boolean;
}

export interface CitationSuggestion {
  text: string;
  suggestedCitations: Array<{
    title: string;
    authors: string[];
    year: number;
    relevanceScore: number;
    reason: string;
    doi?: string;
    url?: string;
  }>;
  confidence: number;
}

export class WritingAssistant {
  private aiService: AIService;

  constructor() {
    this.aiService = new AIService();
  }

  async analyzeWriting(
    content: string,
    userId: string,
    submissionId?: string,
    options: {
      useGrammarService?: 'free' | 'paid' | 'auto';
      includeStyleAnalysis?: boolean;
      includeCitationSuggestions?: boolean;
      academicLevel?: 'undergraduate' | 'graduate' | 'phd';
    } = {}
  ): Promise<WritingAnalysis> {
    const {
      useGrammarService = 'auto',
      includeStyleAnalysis = true,
      includeCitationSuggestions = false,
      academicLevel = 'undergraduate'
    } = options;

    // Basic text statistics
    const wordCount = this.countWords(content);
    const sentenceCount = this.countSentences(content);
    const avgWordsPerSentence = sentenceCount > 0 ? wordCount / sentenceCount : 0;

    // Determine which services to use based on user tier and preferences
    const userTier = await this.getUserTier(userId);
    const grammarService = this.selectGrammarService(useGrammarService, userTier);

    // Perform grammar and style analysis
    const [grammarIssues, styleIssues] = await Promise.all([
      this.analyzeGrammar(content, grammarService),
      includeStyleAnalysis ? this.analyzeStyle(content, academicLevel) : []
    ]);

    // Calculate scores
    const clarityScore = this.calculateClarityScore(content, styleIssues);
    const readabilityScore = this.calculateReadabilityScore(content);
    const overallScore = this.calculateOverallScore(grammarIssues, styleIssues, clarityScore, readabilityScore);

    // Generate improvement suggestions
    const suggestions = await this.generateWritingSuggestions(
      content,
      grammarIssues,
      styleIssues,
      academicLevel,
      userId
    );

    // Store analysis results
    await this.storeWritingAnalysis(userId, submissionId, {
      content,
      grammarIssues,
      styleIssues,
      clarityScore,
      readabilityScore,
      suggestions,
      service: grammarService
    });

    return {
      grammarIssues,
      styleIssues,
      clarityScore,
      readabilityScore,
      suggestions,
      overallScore,
      wordCount,
      sentenceCount,
      avgWordsPerSentence
    };
  }

  async suggestCitations(
    text: string,
    context: {
      subject?: string;
      academicLevel?: string;
      existingCitations?: any[];
    },
    userId: string
  ): Promise<CitationSuggestion[]> {
    const prompt = `
Analyze the following academic text and suggest relevant citations that would strengthen the arguments and claims made:

Text: "${text}"

Context:
- Subject: ${context.subject || 'General'}
- Academic Level: ${context.academicLevel || 'Undergraduate'}
- Existing Citations: ${context.existingCitations?.length || 0} citations already present

Please identify:
1. Claims that need citation support
2. Statements that would benefit from authoritative sources
3. Areas where additional evidence would strengthen the argument

For each suggestion, provide:
- The specific text that needs citation
- Recommended citation types (empirical studies, theoretical works, reviews, etc.)
- Keywords for finding relevant sources
- Explanation of why citation is needed

Format as JSON:
{
  "suggestions": [
    {
      "text": "specific text needing citation",
      "suggestedCitations": [
        {
          "title": "Suggested paper/book title",
          "authors": ["Author Name"],
          "year": 2023,
          "relevanceScore": 0.9,
          "reason": "Why this citation is relevant",
          "searchKeywords": ["keyword1", "keyword2"]
        }
      ],
      "confidence": 0.8
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 1000,
        temperature: 0.3,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.suggestions || [];
    } catch (error) {
      console.error('Error generating citation suggestions:', error);
      return [];
    }
  }

  async improveText(
    content: string,
    improvementType: 'grammar' | 'style' | 'clarity' | 'academic_tone' | 'conciseness',
    userId: string
  ): Promise<string> {
    const prompts = {
      grammar: `Please correct any grammar, spelling, and punctuation errors in the following text while preserving the original meaning and style:\n\n${content}`,
      style: `Please improve the writing style of the following text to make it more engaging and professional while maintaining academic standards:\n\n${content}`,
      clarity: `Please rewrite the following text to improve clarity and readability while preserving all key information:\n\n${content}`,
      academic_tone: `Please revise the following text to use a more formal, academic tone appropriate for scholarly writing:\n\n${content}`,
      conciseness: `Please make the following text more concise while preserving all important information and maintaining clarity:\n\n${content}`
    };

    const response = await this.aiService.generateText({
      prompt: prompts[improvementType],
      maxTokens: Math.min(content.length * 2, 2000),
      temperature: 0.3,
      userId
    });

    return response.content;
  }

  private async analyzeGrammar(content: string, service: 'free' | 'paid'): Promise<GrammarIssue[]> {
    if (service === 'free') {
      return this.analyzeGrammarFree(content);
    } else {
      return this.analyzeGrammarPaid(content);
    }
  }

  private async analyzeGrammarFree(content: string): Promise<GrammarIssue[]> {
    // Use LanguageTool API (free service)
    try {
      const response = await fetch('https://api.languagetool.org/v2/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          text: content,
          language: 'en-US',
          enabledOnly: 'false'
        })
      });

      if (!response.ok) {
        throw new Error('LanguageTool API request failed');
      }

      const data = await response.json();
      
      return data.matches.map((match: any) => ({
        type: this.categorizeIssueType(match.rule.category.id),
        message: match.message,
        startIndex: match.offset,
        endIndex: match.offset + match.length,
        suggestions: match.replacements.map((r: any) => r.value).slice(0, 3),
        severity: this.mapSeverity(match.rule.category.id)
      }));
    } catch (error) {
      console.error('Free grammar analysis failed:', error);
      return [];
    }
  }

  private async analyzeGrammarPaid(content: string): Promise<GrammarIssue[]> {
    // This would integrate with Grammarly API or similar paid service
    // For now, return enhanced analysis using AI
    const prompt = `
Analyze the following text for grammar, spelling, and punctuation errors. Provide detailed feedback in JSON format:

Text: "${content}"

Return JSON with this structure:
{
  "issues": [
    {
      "type": "grammar|spelling|punctuation",
      "message": "Description of the issue",
      "startIndex": 0,
      "endIndex": 5,
      "suggestions": ["correction1", "correction2"],
      "severity": "low|medium|high"
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 1000,
        temperature: 0.1
      });

      const parsed = JSON.parse(response.content);
      return parsed.issues || [];
    } catch (error) {
      console.error('Paid grammar analysis failed:', error);
      return [];
    }
  }

  private async analyzeStyle(content: string, academicLevel: string): Promise<StyleIssue[]> {
    const prompt = `
Analyze the following academic text for style issues and provide suggestions for improvement:

Text: "${content}"
Academic Level: ${academicLevel}

Look for:
1. Passive voice overuse
2. Wordiness and redundancy
3. Informal language
4. Unclear expressions
5. Repetitive phrases
6. Weak transitions

Return JSON:
{
  "issues": [
    {
      "type": "wordiness|passive_voice|repetition|formality|clarity",
      "message": "Description of the style issue",
      "startIndex": 0,
      "endIndex": 10,
      "suggestions": ["improvement1", "improvement2"],
      "severity": "low|medium|high"
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 800,
        temperature: 0.2
      });

      const parsed = JSON.parse(response.content);
      return parsed.issues || [];
    } catch (error) {
      console.error('Style analysis failed:', error);
      return [];
    }
  }

  private async generateWritingSuggestions(
    content: string,
    grammarIssues: GrammarIssue[],
    styleIssues: StyleIssue[],
    academicLevel: string,
    userId: string
  ): Promise<WritingSuggestion[]> {
    const issueCount = grammarIssues.length + styleIssues.length;
    const wordCount = this.countWords(content);

    const prompt = `
Based on the analysis of an academic text with ${issueCount} issues identified, provide improvement suggestions:

Text length: ${wordCount} words
Academic level: ${academicLevel}
Grammar issues: ${grammarIssues.length}
Style issues: ${styleIssues.length}

Provide 3-5 actionable suggestions for improving the overall quality of the writing:

{
  "suggestions": [
    {
      "type": "improvement|enhancement|academic_style|structure",
      "title": "Brief suggestion title",
      "description": "Detailed explanation of the improvement",
      "priority": "low|medium|high",
      "actionable": true
    }
  ]
}`;

    try {
      const response = await this.aiService.generateText({
        prompt,
        maxTokens: 600,
        temperature: 0.4,
        userId
      });

      const parsed = JSON.parse(response.content);
      return parsed.suggestions || [];
    } catch (error) {
      console.error('Failed to generate writing suggestions:', error);
      return [];
    }
  }

  private selectGrammarService(preference: string, userTier: string): 'free' | 'paid' {
    if (preference === 'free') return 'free';
    if (preference === 'paid') return 'paid';
    
    // Auto selection based on user tier
    return userTier === 'paid' ? 'paid' : 'free';
  }

  private async getUserTier(userId: string): Promise<string> {
    try {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { aiTier: true }
      });
      return user?.aiTier || 'free';
    } catch (error) {
      return 'free';
    }
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  private countSentences(text: string): number {
    return text.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0).length;
  }

  private calculateClarityScore(content: string, styleIssues: StyleIssue[]): number {
    const wordCount = this.countWords(content);
    const sentenceCount = this.countSentences(content);
    const avgWordsPerSentence = sentenceCount > 0 ? wordCount / sentenceCount : 0;
    
    // Base score from sentence length (ideal: 15-20 words per sentence)
    let clarityScore = 1.0;
    if (avgWordsPerSentence > 25) clarityScore -= 0.3;
    else if (avgWordsPerSentence > 20) clarityScore -= 0.1;
    else if (avgWordsPerSentence < 10) clarityScore -= 0.2;
    
    // Reduce score based on clarity-related style issues
    const clarityIssues = styleIssues.filter(issue => 
      issue.type === 'clarity' || issue.type === 'wordiness'
    );
    clarityScore -= clarityIssues.length * 0.05;
    
    return Math.max(0, Math.min(1, clarityScore));
  }

  private calculateReadabilityScore(content: string): number {
    // Simplified Flesch Reading Ease calculation
    const wordCount = this.countWords(content);
    const sentenceCount = this.countSentences(content);
    const syllableCount = this.estimateSyllables(content);
    
    if (sentenceCount === 0 || wordCount === 0) return 0;
    
    const avgWordsPerSentence = wordCount / sentenceCount;
    const avgSyllablesPerWord = syllableCount / wordCount;
    
    const fleschScore = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
    
    // Convert to 0-1 scale (Flesch scores typically range from 0-100)
    return Math.max(0, Math.min(1, fleschScore / 100));
  }

  private estimateSyllables(text: string): number {
    // Simple syllable estimation
    const words = text.toLowerCase().match(/\b\w+\b/g) || [];
    return words.reduce((total, word) => {
      const syllables = word.match(/[aeiouy]+/g)?.length || 1;
      return total + Math.max(1, syllables);
    }, 0);
  }

  private calculateOverallScore(
    grammarIssues: GrammarIssue[],
    styleIssues: StyleIssue[],
    clarityScore: number,
    readabilityScore: number
  ): number {
    // Weight different aspects
    const grammarWeight = 0.3;
    const styleWeight = 0.3;
    const clarityWeight = 0.2;
    const readabilityWeight = 0.2;
    
    // Calculate grammar score (1.0 - issue penalty)
    const grammarScore = Math.max(0, 1.0 - (grammarIssues.length * 0.05));
    
    // Calculate style score
    const styleScore = Math.max(0, 1.0 - (styleIssues.length * 0.03));
    
    return (
      grammarScore * grammarWeight +
      styleScore * styleWeight +
      clarityScore * clarityWeight +
      readabilityScore * readabilityWeight
    );
  }

  private categorizeIssueType(categoryId: string): 'grammar' | 'spelling' | 'punctuation' {
    if (categoryId.includes('SPELL') || categoryId.includes('TYPO')) return 'spelling';
    if (categoryId.includes('PUNCT') || categoryId.includes('COMMA')) return 'punctuation';
    return 'grammar';
  }

  private mapSeverity(categoryId: string): 'low' | 'medium' | 'high' {
    if (categoryId.includes('STYLE') || categoryId.includes('REDUNDANCY')) return 'low';
    if (categoryId.includes('GRAMMAR') || categoryId.includes('AGREEMENT')) return 'high';
    return 'medium';
  }

  private async storeWritingAnalysis(
    userId: string,
    submissionId: string | undefined,
    analysis: any
  ): Promise<void> {
    try {
      await prisma.writingAssistance.create({
        data: {
          userId,
          submissionId,
          content: analysis.content,
          service: analysis.service === 'free' ? 'LANGUAGETOOL' : 'GRAMMARLY',
          serviceTier: analysis.service === 'free' ? 'FREE' : 'PREMIUM',
          grammarIssues: analysis.grammarIssues,
          styleIssues: analysis.styleIssues,
          clarityScore: analysis.clarityScore,
          readabilityScore: analysis.readabilityScore,
          suggestions: analysis.suggestions,
          costCredits: analysis.service === 'paid' ? 10 : 0
        }
      });
    } catch (error) {
      console.error('Failed to store writing analysis:', error);
    }
  }
}