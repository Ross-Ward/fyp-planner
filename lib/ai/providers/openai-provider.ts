import OpenAI from 'openai';
import { BaseAIProvider } from './base-provider';
import { AIRequest, AIResponse, AIModel } from '../types';

export class OpenAIProvider extends BaseAIProvider {
  private client: OpenAI;

  constructor(model: AIModel, apiKey?: string) {
    super(model);
    
    if (!apiKey && !process.env.OPENAI_API_KEY) {
      throw new Error('OpenAI API key is required');
    }

    this.client = new OpenAI({
      apiKey: apiKey || process.env.OPENAI_API_KEY
    });
  }

  async generateText(request: AIRequest): Promise<AIResponse> {
    this.validateRequest(request);

    try {
      const completion = await this.client.chat.completions.create({
        model: this.model.id.replace('openai-', ''),
        messages: [
          {
            role: 'system',
            content: 'You are an AI assistant helping with academic project management and research guidance.'
          },
          {
            role: 'user',
            content: request.prompt
          }
        ],
        max_tokens: request.maxTokens || 1000,
        temperature: request.temperature || 0.7,
        top_p: 1,
        frequency_penalty: 0,
        presence_penalty: 0
      });

      const choice = completion.choices[0];
      if (!choice || !choice.message?.content) {
        throw new Error('No response generated');
      }

      return this.createResponse(
        choice.message.content,
        completion.usage?.total_tokens || 0,
        {
          finishReason: choice.finish_reason,
          model: completion.model,
          usage: completion.usage
        }
      );
    } catch (error) {
      console.error('OpenAI API error:', error);
      throw new Error(`OpenAI generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async analyzeText(text: string, context?: Record<string, any>): Promise<AIResponse> {
    const analysisPrompt = `
Analyze the following text for academic research purposes:

Text: "${text}"

Context: ${context ? JSON.stringify(context, null, 2) : 'None provided'}

Please provide:
1. Key themes and topics
2. Academic quality assessment
3. Suggestions for improvement
4. Relevant research directions
5. Potential gaps or areas needing development

Format your response as structured analysis with clear sections.
`;

    return this.generateText({ prompt: analysisPrompt });
  }

  async isAvailable(): Promise<boolean> {
    try {
      await this.client.models.list();
      return true;
    } catch (error) {
      console.error('OpenAI availability check failed:', error);
      return false;
    }
  }

  estimateCost(tokens: number): number {
    return (this.model.costPerToken || 0) * tokens;
  }
}