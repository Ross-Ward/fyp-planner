export interface PlagiarismCheckRequest {
  content: string;
  submissionId: string;
  userId: string;
  fileId?: string;
  service: PlagiarismService;
  serviceTier: ServiceTier;
}

export interface PlagiarismMatch {
  sourceTitle: string;
  sourceUrl?: string;
  sourceAuthor?: string;
  matchPercentage: number;
  matchedWords: number;
  matchedText: string;
  originalText: string;
  startPosition: number;
  endPosition: number;
}

export interface OriginalityReport {
  overallScore: number;
  originalityScore: number;
  similarityScore: number;
  matchedSources: number;
  excludedSources: number;
  quotedText: number;
  bibliography: number;
  smallMatches: number;
  matches: PlagiarismMatch[];
  recommendations?: string[];
}

export interface CitationVerificationResult {
  isValid: boolean;
  confidence: number;
  issues: string[];
  suggestions: string[];
}

export interface WritingAssistanceResult {
  grammarIssues: GrammarIssue[];
  styleIssues: StyleIssue[];
  clarityScore: number;
  readabilityScore: number;
  suggestions: string[];
}

export interface GrammarIssue {
  message: string;
  shortMessage: string;
  offset: number;
  length: number;
  replacements: string[];
  rule: string;
  category: string;
}

export interface StyleIssue {
  message: string;
  offset: number;
  length: number;
  suggestions: string[];
  type: string;
}

export enum PlagiarismService {
  DIFFCHECKER = 'DIFFCHECKER',
  TURNITIN = 'TURNITIN',
  COPYSCAPE = 'COPYSCAPE',
  GRAMMARLY = 'GRAMMARLY',
  LANGUAGETOOL = 'LANGUAGETOOL'
}

export enum ServiceTier {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM'
}