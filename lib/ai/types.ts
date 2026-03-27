export interface AIModel {
  id: string;
  name: string;
  provider: 'openai' | 'huggingface' | 'local';
  tier: 'free' | 'paid';
  capabilities: AICapability[];
  costPerToken?: number;
  maxTokens: number;
  description: string;
}

export interface AICapability {
  type: 'text-generation' | 'text-analysis' | 'recommendation' | 'summarization' | 'classification';
  quality: 'basic' | 'good' | 'excellent';
  speed: 'slow' | 'medium' | 'fast';
}

export interface AIRequest {
  prompt: string;
  maxTokens?: number;
  temperature?: number;
  context?: Record<string, any>;
  userId?: string;
  projectId?: string;
}

export interface AIResponse {
  content: string;
  model: string;
  tokensUsed: number;
  cost?: number;
  confidence?: number;
  metadata?: Record<string, any>;
}

export interface UsageLimit {
  userId: string;
  model: string;
  dailyLimit: number;
  monthlyLimit: number;
  dailyUsed: number;
  monthlyUsed: number;
  lastReset: Date;
}

export interface RecommendationRequest {
  type: 'research-direction' | 'timeline-optimization' | 'learning-path' | 'resource-suggestion';
  projectData?: any;
  studentProfile?: any;
  context?: Record<string, any>;
}

export interface RecommendationResponse {
  recommendations: Recommendation[];
  confidence: number;
  reasoning: string;
  sources?: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  actionable: boolean;
  estimatedImpact: number;
  resources?: Resource[];
}

export interface Resource {
  type: 'article' | 'book' | 'tool' | 'dataset' | 'course';
  title: string;
  url?: string;
  description: string;
  relevanceScore: number;
}