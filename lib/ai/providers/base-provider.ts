import { AIRequest, AIResponse, AIModel } from '../types';

export abstract class BaseAIProvider {
  protected model: AIModel;

  constructor(model: AIModel) {
    this.model = model;
  }

  abstract generateText(request: AIRequest): Promise<AIResponse>;
  abstract analyzeText(text: string, context?: Record<string, any>): Promise<AIResponse>;
  abstract isAvailable(): Promise<boolean>;
  abstract estimateCost(tokens: number): number;

  protected validateRequest(request: AIRequest): void {
    if (!request.prompt || request.prompt.trim().length === 0) {
      throw new Error('Prompt is required');
    }

    if (request.maxTokens && request.maxTokens > this.model.maxTokens) {
      throw new Error(`Max tokens (${request.maxTokens}) exceeds model limit (${this.model.maxTokens})`);
    }

    if (request.temperature && (request.temperature < 0 || request.temperature > 1)) {
      throw new Error('Temperature must be between 0 and 1');
    }
  }

  protected createResponse(
    content: string,
    tokensUsed: number,
    metadata?: Record<string, any>
  ): AIResponse {
    return {
      content,
      model: this.model.id,
      tokensUsed,
      cost: this.estimateCost(tokensUsed),
      metadata
    };
  }

  getModel(): AIModel {
    return this.model;
  }
}