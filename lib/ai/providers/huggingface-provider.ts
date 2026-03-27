import { BaseAIProvider } from './base-provider';
import { AIRequest, AIResponse, AIModel } from '../types';

export class HuggingFaceProvider extends BaseAIProvider {
  private apiKey?: string;
  private baseUrl = 'https://api-inference.huggingface.co/models';

  constructor(model: AIModel, apiKey?: string) {
    super(model);
    this.apiKey = apiKey || process.env.HUGGINGFACE_API_KEY;
  }

  async generateText(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    const modelName = this.getHuggingFaceModelName();
    const url = `${this.baseUrl}/${modelName}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': this.apiKey ? `Bearer ${this.apiKey}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: request.prompt,
          parameters: {
            max_new_tokens: request.maxTokens || 100,
            temperature: request.temperature || 0.7,
            do_sample: true,
            return_full_text: false
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        const result = data[0];
        const content = result.generated_text || result.text || '';
        const tokensUsed = this.estimateTokens(request.prompt + content);

        return this.createResponse(content, tokensUsed, {
          model: modelName,
          score: result.score
        });
      }

      throw new Error('Invalid response format from Hugging Face');
    } catch (error) {
      console.error('Hugging Face API error:', error);
      throw new Error(`Hugging Face generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async analyzeText(text: string, context?: Record<string, any>): Promise<AIResponse> {
    if (this.model.id === 'huggingface-distilbert') {
      return this.classifyText(text);
    }

    // For GPT-2 style models, use text generation for analysis
    const analysisPrompt = `Analyze this academic text and provide insights:

Text: "${text}"

Analysis:`;

    return this.generateText({ prompt: analysisPrompt });
  }

  private async classifyText(text: string): Promise<AIResponse> {
    const url = `${this.baseUrl}/distilbert-base-uncased`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': this.apiKey ? `Bearer ${this.apiKey}` : '',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          inputs: text
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      const tokensUsed = this.estimateTokens(text);

      return this.createResponse(
        JSON.stringify(data, null, 2),
        tokensUsed,
        { classification: data }
      );
    } catch (error) {
      console.error('Hugging Face classification error:', error);
      throw new Error(`Text classification failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async isAvailable(): Promise<boolean> {
    try {
      const modelName = this.getHuggingFaceModelName();
      const response = await fetch(`${this.baseUrl}/${modelName}`, {
        method: 'GET',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {}
      });
      return response.ok;
    } catch (error) {
      console.error('Hugging Face availability check failed:', error);
      return false;
    }
  }

  estimateCost(tokens: number): number {
    // Hugging Face Inference API is free for basic usage
    return 0;
  }

  private getHuggingFaceModelName(): string {
    switch (this.model.id) {
      case 'huggingface-gpt2':
        return 'gpt2';
      case 'huggingface-distilbert':
        return 'distilbert-base-uncased';
      default:
        return 'gpt2';
    }
  }

  private estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
}