import { BaseAIProvider } from './providers/base-provider';
import { OpenAIProvider } from './providers/openai-provider';
import { HuggingFaceProvider } from './providers/huggingface-provider';
import { LocalProvider } from './providers/local-provider';
import { UsageManager } from './usage-manager';
import { AI_MODELS, AI_CONFIG } from './config';
import { AIModel, AIRequest, AIResponse, RecommendationRequest, RecommendationResponse } from './types';
import { prisma } from '../prisma';

export class AIService {
  private providers: Map<string, BaseAIProvider> = new Map();
  private usageManager: UsageManager;
  private cache: Map<string, { response: AIResponse; timestamp: number }> = new Map();

  constructor() {
    this.usageManager = new UsageManager();
    this.initializeProviders();
  }

  private initializeProviders(): void {
    for (const model of AI_MODELS) {
      try {
        let provider: BaseAIProvider;

        switch (model.provider) {
          case 'openai':
            provider = new OpenAIProvider(model);
            break;
          case 'huggingface':
            provider = new HuggingFaceProvider(model);
            break;
          case 'local':
            provider = new LocalProvider(model);
            break;
          default:
            console.warn(`Unknown provider: ${model.provider}`);
            continue;
        }

        this.providers.set(model.id, provider);
      } catch (error) {
        console.error(`Failed to initialize provider for ${model.id}:`, error);
      }
    }
  }

  async generateText(request: AIRequest, preferredModels?: string[]): Promise<AIResponse> {
    const models = preferredModels || this.getDefaultModelsForCapability('text-generation');
    
    for (const modelId of models) {
      try {
        const provider = this.providers.get(modelId);
        if (!provider) continue;

        const model = provider.getModel();
        
        // Check usage limits
        if (request.userId) {
          const canUse = await this.usageManager.checkUsageLimit(
            request.userId,
            model,
            request.maxTokens || 100
          );
          
          if (!canUse) {
            console.log(`Usage limit exceeded for model ${modelId}, trying next model`);
            continue;
          }
        }

        // Check cache
        const cacheKey = this.getCacheKey(request, modelId);
        const cached = this.getFromCache(cacheKey);
        if (cached) {
          return cached;
        }

        // Check if provider is available
        const isAvailable = await provider.isAvailable();
        if (!isAvailable) {
          console.log(`Provider ${modelId} is not available, trying next model`);
          continue;
        }

        // Generate text
        const response = await provider.generateText(request);

        // Record usage
        if (request.userId) {
          await this.usageManager.recordUsage(
            request.userId,
            modelId,
            response.tokensUsed,
            response.cost || 0
          );
        }

        // Cache response
        this.setCache(cacheKey, response);

        return response;
      } catch (error) {
        console.error(`Error with model ${modelId}:`, error);
        
        if (AI_CONFIG.fallbackStrategy === 'strict') {
          throw error;
        }
        
        // Continue to next model in graceful fallback mode
        continue;
      }
    }

    throw new Error('All AI models failed or are unavailable');
  }

  async analyzeText(text: string, context?: Record<string, any>, userId?: string): Promise<AIResponse> {
    const models = this.getDefaultModelsForCapability('text-analysis');
    
    const request: AIRequest = {
      prompt: text,
      context,
      userId
    };

    return this.generateText(request, models);
  }

  async generateRecommendations(request: RecommendationRequest, userId?: string): Promise<RecommendationResponse> {
    const models = AI_CONFIG.preferredModels[request.type] || this.getDefaultModelsForCapability('recommendation');
    
    const prompt = this.buildRecommendationPrompt(request);
    
    const aiRequest: AIRequest = {
      prompt,
      maxTokens: 1000,
      temperature: 0.7,
      context: request.context,
      userId,
      projectId: request.projectData?.id
    };

    const response = await this.generateText(aiRequest, models);
    
    // Parse the AI response into structured recommendations
    const recommendations = await this.parseRecommendationResponse(response.content, request.type);
    
    // Store recommendations in database
    if (userId) {
      await this.storeRecommendations(recommendations, userId, request.projectData?.id, request.type);
    }

    return {
      recommendations: recommendations.recommendations,
      confidence: recommendations.confidence,
      reasoning: recommendations.reasoning,
      sources: recommendations.sources
    };
  }

  private buildRecommendationPrompt(request: RecommendationRequest): string {
    const basePrompt = `You are an AI assistant helping with academic project management. Generate specific, actionable recommendations for the following request:

Type: ${request.type}
`;

    let contextPrompt = '';
    
    switch (request.type) {
      case 'research-direction':
        contextPrompt = `
Project Data: ${JSON.stringify(request.projectData, null, 2)}
Student Profile: ${JSON.stringify(request.studentProfile, null, 2)}

Please provide 3-5 specific research direction recommendations including:
1. Research questions or hypotheses to explore
2. Methodological approaches to consider
3. Key literature areas to investigate
4. Potential challenges and mitigation strategies
5. Expected outcomes and impact

Format your response as a JSON object with the following structure:
{
  "recommendations": [
    {
      "title": "Research Direction Title",
      "description": "Detailed description of the research direction",
      "priority": "high|medium|low",
      "category": "methodology|literature|analysis|etc",
      "actionable": true,
      "estimatedImpact": 0.8,
      "resources": [
        {
          "type": "article|book|tool|dataset",
          "title": "Resource Title",
          "url": "optional URL",
          "description": "Why this resource is relevant",
          "relevanceScore": 0.9
        }
      ]
    }
  ],
  "confidence": 0.85,
  "reasoning": "Explanation of why these recommendations were made",
  "sources": ["source1", "source2"]
}`;
        break;

      case 'timeline-optimization':
        contextPrompt = `
Project Data: ${JSON.stringify(request.projectData, null, 2)}

Analyze the current project timeline and provide optimization recommendations:
1. Task prioritization and sequencing
2. Deadline adjustments based on complexity
3. Resource allocation optimization
4. Risk mitigation for critical path items
5. Buffer time recommendations

Provide timeline optimization suggestions in the same JSON format.`;
        break;

      case 'learning-path':
        contextPrompt = `
Student Profile: ${JSON.stringify(request.studentProfile, null, 2)}
Project Context: ${JSON.stringify(request.projectData, null, 2)}

Create a personalized learning path with:
1. Skill gaps to address
2. Learning resources and materials
3. Practical exercises and projects
4. Assessment milestones
5. Estimated time commitments

Provide learning path recommendations in the same JSON format.`;
        break;

      case 'resource-suggestion':
        contextPrompt = `
Project Context: ${JSON.stringify(request.projectData, null, 2)}
Additional Context: ${JSON.stringify(request.context, null, 2)}

Suggest relevant resources including:
1. Academic papers and publications
2. Tools and software
3. Datasets and databases
4. Online courses and tutorials
5. Expert contacts or communities

Provide resource suggestions in the same JSON format.`;
        break;
    }

    return basePrompt + contextPrompt;
  }

  private async parseRecommendationResponse(content: string, type: string): Promise<RecommendationResponse> {
    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(content);
      return parsed;
    } catch (error) {
      // If JSON parsing fails, use AI to structure the response
      const structurePrompt = `
Please convert the following unstructured recommendation text into the required JSON format:

${content}

Required JSON structure:
{
  "recommendations": [
    {
      "title": "string",
      "description": "string", 
      "priority": "high|medium|low",
      "category": "string",
      "actionable": boolean,
      "estimatedImpact": number (0-1),
      "resources": [optional array of resource objects]
    }
  ],
  "confidence": number (0-1),
  "reasoning": "string",
  "sources": [optional array of strings]
}

Return only valid JSON:`;

      const structuredResponse = await this.generateText({ prompt: structurePrompt });
      
      try {
        return JSON.parse(structuredResponse.content);
      } catch (parseError) {
        // Fallback to basic structure
        return {
          recommendations: [
            {
              id: 'fallback-1',
              title: `${type} Recommendation`,
              description: content,
              priority: 'medium' as const,
              category: type,
              actionable: true,
              estimatedImpact: 0.5,
              resources: []
            }
          ],
          confidence: 0.3,
          reasoning: 'AI response could not be structured properly',
          sources: []
        };
      }
    }
  }

  private async storeRecommendations(
    recommendations: RecommendationResponse,
    userId: string,
    projectId?: string,
    type?: string
  ): Promise<void> {
    try {
      for (const rec of recommendations.recommendations) {
        await prisma.aIRecommendation.create({
          data: {
            userId,
            projectId,
            type: type || 'general',
            title: rec.title,
            description: rec.description,
            priority: rec.priority,
            category: rec.category,
            confidence: recommendations.confidence,
            reasoning: recommendations.reasoning,
            actionable: rec.actionable,
            estimatedImpact: rec.estimatedImpact,
            resources: rec.resources ? JSON.stringify(rec.resources) : null,
            metadata: {
              sources: recommendations.sources,
              originalId: rec.id
            }
          }
        });
      }
    } catch (error) {
      console.error('Failed to store recommendations:', error);
    }
  }

  private getDefaultModelsForCapability(capability: string): string[] {
    return AI_MODELS
      .filter(model => model.capabilities.some(cap => cap.type === capability))
      .sort((a, b) => {
        // Prioritize free models first, then by quality
        if (a.tier !== b.tier) {
          return a.tier === 'free' ? -1 : 1;
        }
        
        const aQuality = a.capabilities.find(cap => cap.type === capability)?.quality || 'basic';
        const bQuality = b.capabilities.find(cap => cap.type === capability)?.quality || 'basic';
        
        const qualityOrder = { excellent: 3, good: 2, basic: 1 };
        return qualityOrder[bQuality] - qualityOrder[aQuality];
      })
      .map(model => model.id);
  }

  private getCacheKey(request: AIRequest, modelId: string): string {
    const key = `${modelId}:${request.prompt}:${JSON.stringify(request.context || {})}`;
    return Buffer.from(key).toString('base64');
  }

  private getFromCache(key: string): AIResponse | null {
    if (!AI_CONFIG.cacheEnabled) return null;
    
    const cached = this.cache.get(key);
    if (!cached) return null;
    
    const isExpired = Date.now() - cached.timestamp > AI_CONFIG.cacheTTL * 1000;
    if (isExpired) {
      this.cache.delete(key);
      return null;
    }
    
    return cached.response;
  }

  private setCache(key: string, response: AIResponse): void {
    if (!AI_CONFIG.cacheEnabled) return;
    
    this.cache.set(key, {
      response,
      timestamp: Date.now()
    });
    
    // Simple cache cleanup - remove oldest entries if cache gets too large
    if (this.cache.size > 1000) {
      const oldestKey = this.cache.keys().next().value;
      this.cache.delete(oldestKey);
    }
  }

  async getAvailableModels(): Promise<AIModel[]> {
    const availableModels: AIModel[] = [];
    
    for (const model of AI_MODELS) {
      const provider = this.providers.get(model.id);
      if (provider) {
        try {
          const isAvailable = await provider.isAvailable();
          if (isAvailable) {
            availableModels.push(model);
          }
        } catch (error) {
          console.error(`Error checking availability for ${model.id}:`, error);
        }
      }
    }
    
    return availableModels;
  }

  async getUserUsageStats(userId: string, days: number = 30): Promise<any> {
    return this.usageManager.getUsageStats(userId, days);
  }

  async upgradeUserTier(userId: string, tier: 'free' | 'paid'): Promise<void> {
    return this.usageManager.upgradeUserTier(userId, tier);
  }
}