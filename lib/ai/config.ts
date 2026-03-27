import { AIModel } from './types';

export const AI_MODELS: AIModel[] = [
  // Free Models
  {
    id: 'huggingface-gpt2',
    name: 'GPT-2 (Hugging Face)',
    provider: 'huggingface',
    tier: 'free',
    capabilities: [
      { type: 'text-generation', quality: 'basic', speed: 'medium' },
      { type: 'text-analysis', quality: 'basic', speed: 'fast' }
    ],
    maxTokens: 1024,
    description: 'Free text generation model suitable for basic recommendations'
  },
  {
    id: 'huggingface-distilbert',
    name: 'DistilBERT (Hugging Face)',
    provider: 'huggingface',
    tier: 'free',
    capabilities: [
      { type: 'text-analysis', quality: 'good', speed: 'fast' },
      { type: 'classification', quality: 'good', speed: 'fast' }
    ],
    maxTokens: 512,
    description: 'Free model for text analysis and classification tasks'
  },
  {
    id: 'local-ollama',
    name: 'Ollama Local Model',
    provider: 'local',
    tier: 'free',
    capabilities: [
      { type: 'text-generation', quality: 'good', speed: 'slow' },
      { type: 'recommendation', quality: 'good', speed: 'slow' }
    ],
    maxTokens: 2048,
    description: 'Local AI model running via Ollama for privacy-focused processing'
  },
  
  // Paid Models
  {
    id: 'openai-gpt-4',
    name: 'GPT-4',
    provider: 'openai',
    tier: 'paid',
    capabilities: [
      { type: 'text-generation', quality: 'excellent', speed: 'medium' },
      { type: 'text-analysis', quality: 'excellent', speed: 'medium' },
      { type: 'recommendation', quality: 'excellent', speed: 'medium' },
      { type: 'summarization', quality: 'excellent', speed: 'medium' }
    ],
    costPerToken: 0.00003,
    maxTokens: 8192,
    description: 'Premium AI model with excellent performance across all tasks'
  },
  {
    id: 'openai-gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    provider: 'openai',
    tier: 'paid',
    capabilities: [
      { type: 'text-generation', quality: 'good', speed: 'fast' },
      { type: 'text-analysis', quality: 'good', speed: 'fast' },
      { type: 'recommendation', quality: 'good', speed: 'fast' }
    ],
    costPerToken: 0.000002,
    maxTokens: 4096,
    description: 'Cost-effective premium model with good performance'
  }
];

export const DEFAULT_USAGE_LIMITS = {
  free: {
    dailyTokens: 10000,
    monthlyTokens: 100000,
    dailyCost: 0,
    monthlyCost: 0
  },
  paid: {
    dailyTokens: 100000,
    monthlyTokens: 1000000,
    dailyCost: 10, // $10 per day
    monthlyCost: 100 // $100 per month
  }
};

export const AI_CONFIG = {
  fallbackStrategy: 'graceful', // 'graceful' | 'strict'
  cacheEnabled: true,
  cacheTTL: 3600, // 1 hour
  retryAttempts: 3,
  retryDelay: 1000, // 1 second
  timeoutMs: 30000, // 30 seconds
  
  // Model selection preferences
  preferredModels: {
    'research-direction': ['openai-gpt-4', 'huggingface-gpt2'],
    'timeline-optimization': ['openai-gpt-3.5-turbo', 'local-ollama'],
    'learning-path': ['openai-gpt-4', 'huggingface-distilbert'],
    'resource-suggestion': ['openai-gpt-3.5-turbo', 'huggingface-gpt2']
  }
};