import { BaseAIProvider } from './base-provider';
import { AIRequest, AIResponse, AIModel } from '../types';

export class LocalProvider extends BaseAIProvider {
  private ollamaUrl: string;

  constructor(model: AIModel, ollamaUrl = 'http://localhost:11434') {
    super(model);
    this.ollamaUrl = ollamaUrl;
  }

  async generateText(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    try {
      const response = await fetch(`${this.ollamaUrl}/api/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.getOllamaModelName(),
          prompt: request.prompt,
          stream: false,
          options: {
            num_predict: request.maxTokens || 100,
            temperature: request.temperature || 0.7,
            top_p: 0.9
          }
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.response) {
        const tokensUsed = this.estimateTokens(request.prompt + data.response);

        return this.createResponse(data.response, tokensUsed, {
          model: data.model,
          done: data.done,
          context: data.context
        });
      }

      throw new Error('Invalid response from Ollama');
    } catch (error) {
      console.error('Ollama API error:', error);
      throw new Error(`Local AI generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async analyzeText(text: string, context?: Record<string, any>): Promise<AIResponse> {
    const analysisPrompt = `Please analyze the following academic text:

Text: "${text}"

${context ? `Context: ${JSON.stringify(context, null, 2)}` : ''}

Provide a structured analysis including:
1. Main themes and concepts
2. Academic quality and clarity
3. Strengths and weaknesses
4. Suggestions for improvement
5. Related research areas

Analysis:`;

    return this.generateText({ prompt: analysisPrompt });
  }

  async isAvailable(): Promise<boolean> {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`, {
        method: 'GET'
      });
      return response.ok;
    } catch (error) {
      console.error('Ollama availability check failed:', error);
      return false;
    }
  }

  estimateCost(tokens: number): number {
    // Local models have no API cost
    return 0;
  }

  private getOllamaModelName(): string {
    // Default to llama2 for local processing
    return 'llama2';
  }

  private estimateTokens(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  async pullModel(modelName: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/pull`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name: modelName
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Failed to pull Ollama model:', error);
      return false;
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.ollamaUrl}/api/tags`);
      if (!response.ok) return [];

      const data = await response.json();
      return data.models?.map((model: any) => model.name) || [];
    } catch (error) {
      console.error('Failed to list Ollama models:', error);
      return [];
    }
  }
}