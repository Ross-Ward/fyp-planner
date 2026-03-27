import { prisma } from '../prisma';
import { DiffCheckerService } from './services/diffchecker';
import { LanguageToolService } from './services/languagetool';
import { TurnitinService, CopyscapeService, GrammarlyService } from './services/premium-services';
import { 
  PlagiarismService, 
  ServiceTier, 
  PlagiarismCheckRequest,
  OriginalityReport,
  WritingAssistanceResult,
  CitationVerificationResult
} from './types';

export class PlagiarismManager {
  private services: Map<string, any> = new Map();

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // Free services
    this.services.set('DIFFCHECKER_FREE', new DiffCheckerService(ServiceTier.FREE));
    this.services.set('LANGUAGETOOL_FREE', new LanguageToolService(ServiceTier.FREE));

    // Premium services (if API keys are available)
    if (process.env.TURNITIN_API_KEY) {
      this.services.set('TURNITIN_PREMIUM', new TurnitinService(process.env.TURNITIN_API_KEY));
    }
    
    if (process.env.COPYSCAPE_API_KEY) {
      this.services.set('COPYSCAPE_PREMIUM', new CopyscapeService(process.env.COPYSCAPE_API_KEY));
    }
    
    if (process.env.GRAMMARLY_API_KEY) {
      this.services.set('GRAMMARLY_PREMIUM', new GrammarlyService(process.env.GRAMMARLY_API_KEY));
    }
    
    if (process.env.LANGUAGETOOL_API_KEY) {
      this.services.set('LANGUAGETOOL_PREMIUM', new LanguageToolService(ServiceTier.PREMIUM, process.env.LANGUAGETOOL_API_KEY));
    }
  }

  async checkPlagiarism(request: PlagiarismCheckRequest): Promise<string> {
    const { content, submissionId, userId, fileId, service, serviceTier } = request;

    // Create plagiarism check record
    const plagiarismCheck = await prisma.plagiarismCheck.create({
      data: {
        submissionId,
        userId,
        fileId,
        content,
        service,
        serviceTier,
        status: 'PROCESSING',
        wordCount: content.split(/\s+/).length,
        checksum: this.generateChecksum(content),
      },
    });

    try {
      // Get appropriate service
      const serviceKey = `${service}_${serviceTier}`;
      const plagiarismService = this.services.get(serviceKey);

      if (!plagiarismService) {
        throw new Error(`Service ${serviceKey} not available`);
      }

      // Perform plagiarism check
      const report = await plagiarismService.checkPlagiarism(content, userId);

      // Update plagiarism check with results
      await prisma.plagiarismCheck.update({
        where: { id: plagiarismCheck.id },
        data: {
          status: 'COMPLETED',
          similarityScore: report.similarityScore,
          originalityScore: report.originalityScore,
          completedAt: new Date(),
        },
      });

      // Create originality report
      await prisma.originalityReport.create({
        data: {
          plagiarismCheckId: plagiarismCheck.id,
          overallScore: report.overallScore,
          originalityScore: report.originalityScore,
          similarityScore: report.similarityScore,
          matchedSources: report.matchedSources,
          excludedSources: report.excludedSources,
          quotedText: report.quotedText,
          bibliography: report.bibliography,
          smallMatches: report.smallMatches,
          reportData: report,
          recommendations: report.recommendations,
        },
      });

      // Create plagiarism matches
      if (report.matches && report.matches.length > 0) {
        await prisma.plagiarismMatch.createMany({
          data: report.matches.map(match => ({
            plagiarismCheckId: plagiarismCheck.id,
            sourceTitle: match.sourceTitle,
            sourceUrl: match.sourceUrl,
            sourceAuthor: match.sourceAuthor,
            matchPercentage: match.matchPercentage,
            matchedWords: match.matchedWords,
            matchedText: match.matchedText,
            originalText: match.originalText,
            startPosition: match.startPosition,
            endPosition: match.endPosition,
          })),
        });
      }

      return plagiarismCheck.id;
    } catch (error) {
      // Update plagiarism check with error status
      await prisma.plagiarismCheck.update({
        where: { id: plagiarismCheck.id },
        data: {
          status: 'FAILED',
        },
      });

      throw error;
    }
  }

  async checkGrammar(
    content: string,
    userId: string,
    submissionId?: string,
    service: PlagiarismService = PlagiarismService.LANGUAGETOOL,
    serviceTier: ServiceTier = ServiceTier.FREE
  ): Promise<string> {
    const serviceKey = `${service}_${serviceTier}`;
    const grammarService = this.services.get(serviceKey);

    if (!grammarService || !grammarService.checkGrammar) {
      throw new Error(`Grammar service ${serviceKey} not available`);
    }

    const result = await grammarService.checkGrammar(content, userId);

    // Create writing assistance record
    const writingAssistance = await prisma.writingAssistance.create({
      data: {
        userId,
        submissionId,
        content,
        service,
        serviceTier,
        grammarIssues: result.grammarIssues,
        styleIssues: result.styleIssues,
        clarityScore: result.clarityScore,
        readabilityScore: result.readabilityScore,
        suggestions: result.suggestions,
        costCredits: serviceTier === ServiceTier.FREE ? 0 : 1,
      },
    });

    return writingAssistance.id;
  }

  async verifyCitation(
    citationId: string,
    userId: string,
    service: PlagiarismService = PlagiarismService.LANGUAGETOOL
  ): Promise<CitationVerificationResult> {
    const citation = await prisma.citation.findUnique({
      where: { id: citationId },
    });

    if (!citation) {
      throw new Error('Citation not found');
    }

    // Simple citation verification logic
    const issues: string[] = [];
    const suggestions: string[] = [];
    let confidence = 100;

    // Check for required fields based on citation type
    if (!citation.title) {
      issues.push('Missing title');
      confidence -= 20;
    }

    if (!citation.authors || (citation.authors as any[]).length === 0) {
      issues.push('Missing authors');
      confidence -= 15;
    }

    if (!citation.year) {
      issues.push('Missing publication year');
      confidence -= 10;
    }

    if (citation.citationType === 'journal' && !citation.publication) {
      issues.push('Missing journal name');
      confidence -= 15;
    }

    if (issues.length > 0) {
      suggestions.push('Complete all required citation fields');
      suggestions.push('Verify information against original source');
    }

    const result: CitationVerificationResult = {
      isValid: issues.length === 0,
      confidence: Math.max(0, confidence),
      issues,
      suggestions,
    };

    // Save verification result
    await prisma.citationVerification.create({
      data: {
        citationId,
        userId,
        service,
        isValid: result.isValid,
        confidence: result.confidence,
        issues: result.issues,
        suggestions: result.suggestions,
        verifiedAt: new Date(),
      },
    });

    return result;
  }

  async generateIntegrityReport(
    userId: string,
    projectId?: string,
    submissionId?: string
  ): Promise<any> {
    // Get all plagiarism checks for the user/project/submission
    const checks = await prisma.plagiarismCheck.findMany({
      where: {
        userId,
        ...(submissionId && { submissionId }),
        status: 'COMPLETED',
      },
      include: {
        report: true,
      },
    });

    // Get citation verifications
    const verifications = await prisma.citationVerification.findMany({
      where: {
        userId,
        ...(projectId && {
          citation: {
            projectId,
          },
        }),
      },
    });

    // Calculate overall scores
    const avgOriginalityScore = checks.length > 0 
      ? checks.reduce((sum, check) => sum + (check.originalityScore || 0), 0) / checks.length
      : 100;

    const avgSimilarityScore = checks.length > 0
      ? checks.reduce((sum, check) => sum + (check.similarityScore || 0), 0) / checks.length
      : 0;

    const citationScore = verifications.length > 0
      ? verifications.reduce((sum, v) => sum + (v.confidence || 0), 0) / verifications.length
      : 100;

    const overallScore = (avgOriginalityScore + citationScore) / 2;

    // Determine risk level
    let riskLevel = 'LOW';
    if (overallScore < 60) riskLevel = 'CRITICAL';
    else if (overallScore < 75) riskLevel = 'HIGH';
    else if (overallScore < 85) riskLevel = 'MEDIUM';

    // Generate issues and recommendations
    const issues: string[] = [];
    const recommendations: string[] = [];

    if (avgSimilarityScore > 20) {
      issues.push('High similarity score detected');
      recommendations.push('Review flagged content for proper attribution');
    }

    if (citationScore < 80) {
      issues.push('Citation formatting issues found');
      recommendations.push('Verify and correct citation formatting');
    }

    const report = await prisma.academicIntegrityReport.create({
      data: {
        userId,
        projectId,
        submissionId,
        overallIntegrityScore: overallScore,
        plagiarismScore: avgOriginalityScore,
        citationScore,
        originalityScore: avgOriginalityScore,
        riskLevel,
        issues,
        recommendations,
      },
    });

    return report;
  }

  private generateChecksum(content: string): string {
    // Simple checksum for duplicate detection
    let hash = 0;
    for (let i = 0; i < content.length; i++) {
      const char = content.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(16);
  }

  async getUsageStats(userId: string, timeframe: 'day' | 'week' | 'month' = 'month') {
    const startDate = new Date();
    switch (timeframe) {
      case 'day':
        startDate.setDate(startDate.getDate() - 1);
        break;
      case 'week':
        startDate.setDate(startDate.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(startDate.getMonth() - 1);
        break;
    }

    const usage = await prisma.serviceUsage.findMany({
      where: {
        userId,
        createdAt: {
          gte: startDate,
        },
      },
    });

    const stats = usage.reduce((acc, record) => {
      const service = record.service;
      if (!acc[service]) {
        acc[service] = {
          requests: 0,
          creditsUsed: 0,
          totalCost: 0,
        };
      }
      acc[service].requests++;
      acc[service].creditsUsed += record.creditsUsed;
      acc[service].totalCost += record.cost || 0;
      return acc;
    }, {} as Record<string, any>);

    return stats;
  }
}

export const plagiarismManager = new PlagiarismManager();