// AI Provider Registry for centralized AI service management
// Handles fallback logic and provider selection

import { openai } from '@ai-sdk/openai'
import { groq } from '@ai-sdk/groq'
import { google } from '@ai-sdk/google'

export interface AIProvider {
  name: string
  model: string
  client: any
  isAvailable: boolean
}

export class AIProviderRegistry {
  private providers: AIProvider[] = []
  private currentProviderIndex = 0

  constructor() {
    this.initializeProviders()
  }

  private initializeProviders() {
    // Initialize OpenAI if API key is available
    if (process.env.OPENAI_API_KEY) {
      this.providers.push({
        name: 'openai',
        model: process.env.OPENAI_MODEL || 'gpt-4',
        client: openai.chat(process.env.OPENAI_MODEL || 'gpt-4'),
        isAvailable: true
      })
    }

    // Initialize Groq if API key is available
    if (process.env.GROQ_API_KEY) {
      this.providers.push({
        name: 'groq',
        model: 'groq/llama-3.3-70b-versatile',
        client: groq('llama-3.3-70b-versatile'),
        isAvailable: true
      })
    }

    // Initialize Google AI if API key is available
    if (process.env.GOOGLE_AI_API_KEY) {
      this.providers.push({
        name: 'google',
        model: 'gemini-1.5-pro',
        client: google('gemini-1.5-pro'),
        isAvailable: true
      })
    }

    console.log(`[AI Registry] Initialized ${this.providers.length} providers:`, 
      this.providers.map(p => p.name).join(', '))
  }

  public getProvider(): AIProvider {
    if (this.providers.length === 0) {
      throw new Error('No AI providers available. Please configure at least one AI service.')
    }

    const provider = this.providers[this.currentProviderIndex]
    console.log(`[AI Registry] Using provider: ${provider.name} (${provider.model})`)
    return provider
  }

  public async tryNextProvider(): Promise<AIProvider> {
    if (this.providers.length <= 1) {
      throw new Error('No fallback providers available')
    }

    this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
    const nextProvider = this.providers[this.currentProviderIndex]
    
    console.log(`[AI Registry] Falling back to: ${nextProvider.name} (${nextProvider.model})`)
    return nextProvider
  }

  public getAvailableProviders(): AIProvider[] {
    return this.providers.filter(p => p.isAvailable)
  }

  public getProviderStatus(): { name: string; model: string; available: boolean }[] {
    return this.providers.map(p => ({
      name: p.name,
      model: p.model,
      available: p.isAvailable
    }))
  }

  public resetProviderIndex(): void {
    this.currentProviderIndex = 0
  }
}

// Singleton instance
export const aiProviderRegistry = new AIProviderRegistry()

// Helper function to get AI model with fallback
export async function getAIModelWithFallback() {
  try {
    const provider = aiProviderRegistry.getProvider()
    return provider.client
  } catch (error) {
    console.error('[AI Registry] Error getting provider:', error)
    
    // Try fallback providers
    try {
      const fallbackProvider = await aiProviderRegistry.tryNextProvider()
      return fallbackProvider.client
    } catch (fallbackError) {
      console.error('[AI Registry] All providers failed:', fallbackError)
      throw new Error('All AI providers are unavailable')
    }
  }
}

// Function to add response headers with provider info
export function addProviderHeaders(response: Response, provider: AIProvider): Response {
  response.headers.set('X-AI-Provider', provider.name)
  response.headers.set('X-AI-Model', provider.model)
  return response
}
