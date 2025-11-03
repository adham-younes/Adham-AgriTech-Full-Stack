// AI Provider Registry for centralized AI service management
// Handles fallback logic and provider selection

import { createOpenAI } from "@ai-sdk/openai"
import { createGroq } from "@ai-sdk/groq"
import { createGoogleGenerativeAI } from "@ai-sdk/google"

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
    const registered: AIProvider[] = []

    if (process.env.AI_GATEWAY_API_KEY && process.env.AI_GATEWAY_URL) {
      const modelName = process.env.AI_GATEWAY_MODEL || "gpt-4o-mini"
      const gatewayClient = createOpenAI({
        apiKey: process.env.AI_GATEWAY_API_KEY,
        baseURL: process.env.AI_GATEWAY_URL,
      })
      registered.push({
        name: "gateway",
        model: modelName,
        client: gatewayClient(modelName),
        isAvailable: true,
      })
    }

    if (process.env.GROK_API_KEY) {
      const modelName = process.env.GROK_MODEL || "grok-2-latest"
      const grokClient = createOpenAI({
        apiKey: process.env.GROK_API_KEY,
        baseURL: process.env.GROK_BASE_URL || "https://api.x.ai/v1",
      })
      registered.push({
        name: "grok",
        model: modelName,
        client: grokClient(modelName),
        isAvailable: true,
      })
    }

    if (process.env.GROQ_API_KEY) {
      const modelName = process.env.GROQ_MODEL || "llama-3.3-70b-versatile"
      const groqClient = createGroq({
        apiKey: process.env.GROQ_API_KEY,
      })
      registered.push({
        name: "groq",
        model: modelName,
        client: groqClient(modelName),
        isAvailable: true,
      })
    }

    if (process.env.OPENAI_API_KEY) {
      const modelName = process.env.OPENAI_MODEL || "gpt-4o-mini"
      const openaiClient = createOpenAI({
        apiKey: process.env.OPENAI_API_KEY,
      })
      registered.push({
        name: "openai",
        model: modelName,
        client: openaiClient(modelName),
        isAvailable: true,
      })
    }

    if (process.env.GOOGLE_AI_API_KEY) {
      const modelName = process.env.GOOGLE_AI_MODEL || "models/gemini-1.5-pro"
      const googleClient = createGoogleGenerativeAI({
        apiKey: process.env.GOOGLE_AI_API_KEY,
      })
      registered.push({
        name: "google",
        model: modelName,
        client: googleClient(modelName),
        isAvailable: true,
      })
    }

    this.providers = registered

    console.log(
      `[AI Registry] Initialized ${this.providers.length} providers:`,
      this.providers.map((p) => p.name).join(", "),
    )
  }

  private getNextAvailableIndex(startIndex: number): number | null {
    if (this.providers.length === 0) {
      return null
    }

    for (let offset = 0; offset < this.providers.length; offset++) {
      const candidate = (startIndex + offset) % this.providers.length
      const provider = this.providers[candidate]
      if (provider?.isAvailable) {
        return candidate
      }
    }

    return null
  }

  public hasProviders(): boolean {
    return this.providers.some((provider) => provider.isAvailable)
  }

  public getProvider(): AIProvider {
    const nextIndex = this.getNextAvailableIndex(this.currentProviderIndex)

    if (nextIndex === null) {
      throw new Error("No AI providers available. Please configure at least one AI service.")
    }

    this.currentProviderIndex = nextIndex
    const provider = this.providers[nextIndex]
    console.log(`[AI Registry] Using provider: ${provider.name} (${provider.model})`)
    return provider
  }

  public async tryNextProvider(): Promise<AIProvider> {
    const availableCount = this.providers.filter((provider) => provider.isAvailable).length
    if (availableCount <= 1) {
      throw new Error("No fallback providers available")
    }

    const nextIndex = this.getNextAvailableIndex(this.currentProviderIndex + 1)
    if (nextIndex === null || nextIndex === this.currentProviderIndex) {
      throw new Error("No fallback providers available")
    }

    this.currentProviderIndex = nextIndex
    const provider = this.providers[nextIndex]
    console.log(`[AI Registry] Falling back to: ${provider.name} (${provider.model})`)
    return provider
  }

  public markProviderUnavailable(name: string): void {
    const provider = this.providers.find((item) => item.name === name)
    if (provider) {
      provider.isAvailable = false
      console.warn(`[AI Registry] Marked provider '${name}' as unavailable`)
    }
  }

  public getAvailableProviders(): AIProvider[] {
    return this.providers.filter((provider) => provider.isAvailable)
  }

  public getProviderStatus(): { name: string; model: string; available: boolean }[] {
    return this.providers.map((provider) => ({
      name: provider.name,
      model: provider.model,
      available: provider.isAvailable,
    }))
  }

  public resetProviderIndex(): void {
    this.currentProviderIndex = 0
  }

  public restoreProviders(): void {
    this.providers.forEach((provider) => {
      provider.isAvailable = true
    })
  }
}

export const aiProviderRegistry = new AIProviderRegistry()

export function addProviderHeaders(response: Response, provider: AIProvider): Response {
  response.headers.set("X-AI-Provider", provider.name)
  response.headers.set("X-AI-Model", provider.model)
  return response
}
