import { createGroq } from "@ai-sdk/groq"
import { createOpenAI } from "@ai-sdk/openai"

export type ProviderKey = "groq" | "openai"
type ProviderFactory = ReturnType<typeof createGroq>

const providerCache: Partial<Record<ProviderKey, ProviderFactory>> = {}

const PROVIDER_FACTORIES: Record<ProviderKey, () => ProviderFactory | null> = {
  groq: () => {
    const apiKey = process.env.GROQ_API_KEY
    if (!apiKey) return null
    return createGroq({ apiKey })
  },
  openai: () => {
    const apiKey = process.env.OPENAI_API_KEY
    if (!apiKey) return null
    return createOpenAI({ apiKey }) as ProviderFactory
  },
}

function getProvider(key: ProviderKey) {
  if (!providerCache[key]) {
    const provider = PROVIDER_FACTORIES[key]()
    if (!provider) {
      throw new Error(`AI provider "${key}" is not configured. Missing API key.`)
    }
    providerCache[key] = provider
  }

  return providerCache[key]!
}

export function parseModelIdentifier(modelId: string) {
  const [providerSegment, ...modelSegments] = modelId.split("/").filter(Boolean)
  if (!providerSegment || modelSegments.length === 0) {
    throw new Error(`Invalid model identifier: "${modelId}"`)
  }

  const providerKey = providerSegment as ProviderKey
  if (!(providerKey in PROVIDER_FACTORIES)) {
    throw new Error(`Unsupported AI provider: "${providerSegment}"`)
  }

  return { providerKey, modelName: modelSegments.join("/") }
}

export function resolveLanguageModel(modelId: string) {
  const { providerKey, modelName } = parseModelIdentifier(modelId)
  const provider = getProvider(providerKey)
  return { providerKey, modelName, model: provider(modelName) }
}
