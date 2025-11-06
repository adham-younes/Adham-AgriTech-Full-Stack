import type { LanguageModel } from "ai"
import { createGroq } from "@ai-sdk/groq"
import { createOpenAI } from "@ai-sdk/openai"
import { createGoogleGenerativeAI } from "@ai-sdk/google"

export interface AIProvider {
  name: string
  modelId: string
  getModel: () => LanguageModel
  isAvailable: boolean
}

interface ActiveModel {
  provider: AIProvider
  model: LanguageModel
}

export class AIProviderRegistry {
  private providers: AIProvider[] = []
  private currentProviderIndex = 0

  constructor() {
    this.refreshProviders()
  }

  public refreshProviders() {
    this.providers = []
    this.currentProviderIndex = 0
    this.initializeProviders()
  }

  public restoreProviders() {
    this.currentProviderIndex = 0
    this.providers.forEach((provider) => {
      provider.isAvailable = true
    })
  }

  private initializeProviders() {
    const providers: AIProvider[] = []

    if (process.env.GROQ_API_KEY) {
      const groqClient = createGroq({ apiKey: process.env.GROQ_API_KEY })
      const groqModel = process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile"
      providers.push({
        name: "groq",
        modelId: groqModel,
        getModel: () => groqClient(groqModel),
        isAvailable: true,
      })
    }

    if (process.env.XAI_API_KEY) {
      const xaiModel = process.env.XAI_MODEL ?? "grok-2-latest"
      const xaiClient = createOpenAI({
        apiKey: process.env.XAI_API_KEY,
        baseURL: process.env.XAI_BASE_URL || "https://api.x.ai/v1",
      })
      providers.push({
        name: "xai",
        modelId: xaiModel,
        getModel: () => xaiClient(xaiModel),
        isAvailable: true,
      })
    }

    if (process.env.OPENAI_API_KEY) {
      const openaiClient = createOpenAI({ apiKey: process.env.OPENAI_API_KEY })
      const openaiModel = process.env.OPENAI_MODEL ?? "gpt-4o-mini"
      providers.push({
        name: "openai",
        modelId: openaiModel,
        getModel: () => openaiClient(openaiModel),
        isAvailable: true,
      })
    }

    if (process.env.GOOGLE_AI_API_KEY) {
      const googleClient = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_AI_API_KEY })
      const googleModel = process.env.GOOGLE_AI_MODEL ?? "gemini-1.5-pro-latest"
      providers.push({
        name: "google",
        modelId: googleModel,
        getModel: () => googleClient(googleModel),
        isAvailable: true,
      })
    }

    this.providers = providers

    if (this.providers.length === 0) {
      console.warn("[AI Registry] No providers configured. Set at least one API key.")
      return
    }

    console.log(
      `[AI Registry] Initialized ${this.providers.length} providers:`,
      this.providers.map((p) => `${p.name}:${p.modelId}`).join(", "),
    )
  }

  private resolveActiveProvider(): AIProvider {
    if (this.providers.length === 0) {
      throw new Error("No AI providers available. Please configure at least one AI service.")
    }

    let inspected = 0
    while (inspected < this.providers.length) {
      const provider = this.providers[this.currentProviderIndex]
      if (provider.isAvailable) {
        console.log(`[AI Registry] Using provider: ${provider.name} (${provider.modelId})`)
        return provider
      }
      inspected += 1
      this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
    }

    throw new Error("No AI providers are currently marked as available.")
  }

  public getActiveModel(): ActiveModel {
    const provider = this.resolveActiveProvider()
    return { provider, model: provider.getModel() }
  }

  public tryNextModel(): ActiveModel {
    if (this.providers.length <= 1) {
      throw new Error("No fallback providers available")
    }

    const startIndex = this.currentProviderIndex
    let inspected = 0

    do {
      this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
      inspected += 1
      const candidate = this.providers[this.currentProviderIndex]
      if (candidate.isAvailable) {
        console.log(`[AI Registry] Falling back to: ${candidate.name} (${candidate.modelId})`)
        return { provider: candidate, model: candidate.getModel() }
      }
    } while (inspected < this.providers.length && this.currentProviderIndex !== startIndex)

    throw new Error("No fallback providers available")
  }

  public markCurrentProviderUnavailable(): void {
    if (this.providers.length === 0) {
      return
    }
    const provider = this.providers[this.currentProviderIndex]
    provider.isAvailable = false
    console.warn(`[AI Registry] Marked provider as unavailable: ${provider.name} (${provider.modelId})`)
  }

  public getAvailableProviders(): AIProvider[] {
    return this.providers.filter((p) => p.isAvailable)
  }

  public getProviderStatus(): { name: string; model: string; available: boolean }[] {
    return this.providers.map((p) => ({
      name: p.name,
      model: p.modelId,
      available: p.isAvailable,
    }))
  }

  public resetProviderIndex(): void {
    this.currentProviderIndex = 0
    this.providers.forEach((provider) => {
      provider.isAvailable = true
    })
  }
}

export const aiProviderRegistry = new AIProviderRegistry()

export function addProviderHeaders(response: Response, provider: AIProvider): Response {
  response.headers.set("X-AI-Provider", provider.name)
  response.headers.set("X-AI-Model", provider.modelId)
  return response
}

