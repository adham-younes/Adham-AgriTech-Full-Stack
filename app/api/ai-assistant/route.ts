import { createGroq } from "@ai-sdk/groq"
import { createOpenAI } from "@ai-sdk/openai"
import { streamText, type CoreMessage, NoSuchModelError } from "ai"

type ProviderId = "groq" | "openai"

interface ModelSpec {
  provider: ProviderId
  model: string
  raw: string
}

interface ModelInvocationResult {
  result: Awaited<ReturnType<typeof streamText>>
  usedModel: string
  providerRequestId?: string
  didFallback: boolean
}

const fallbackEvents: number[] = []
const FALLBACK_THRESHOLD_RAW = Number.parseInt(process.env.AI_FALLBACK_THRESHOLD ?? "5", 10)
const FALLBACK_WINDOW_RAW = Number.parseInt(process.env.AI_FALLBACK_WINDOW_MINUTES ?? "10", 10)
const FALLBACK_THRESHOLD = Number.isFinite(FALLBACK_THRESHOLD_RAW) && FALLBACK_THRESHOLD_RAW > 0 ? FALLBACK_THRESHOLD_RAW : 5
const FALLBACK_WINDOW_MS =
  (Number.isFinite(FALLBACK_WINDOW_RAW) && FALLBACK_WINDOW_RAW > 0 ? FALLBACK_WINDOW_RAW : 10) * 60 * 1000

const groqApiKey = process.env.GROQ_API_KEY
const openAiApiKey = process.env.OPENAI_API_KEY

const groqClient = groqApiKey ? createGroq({ apiKey: groqApiKey }) : null
const openAiClient = openAiApiKey ? createOpenAI({ apiKey: openAiApiKey }) : null

const DEFAULT_MODEL = process.env.AI_MODEL ?? "groq/llama-3.3-70b-versatile"
const FALLBACK_MODEL = process.env.AI_FALLBACK_MODEL ?? "openai/gpt-4o-mini"

function parseModel(modelId: string): ModelSpec {
  const [provider, ...modelParts] = modelId.split("/")
  if (!provider || modelParts.length === 0) {
    throw new Error(`Invalid model identifier: ${modelId}`)
  }

  const normalizedProvider = provider.toLowerCase() as ProviderId

  if (normalizedProvider !== "groq" && normalizedProvider !== "openai") {
    throw new Error(`Unsupported provider: ${provider}`)
  }

  return {
    provider: normalizedProvider,
    model: modelParts.join("/"),
    raw: modelId,
  }
}

function getModelHandle(modelSpec: ModelSpec) {
  switch (modelSpec.provider) {
    case "groq": {
      if (!groqClient) {
        throw new Error("GROQ_API_KEY is not configured")
      }
      return groqClient(modelSpec.model)
    }
    case "openai": {
      if (!openAiClient) {
        throw new Error("OPENAI_API_KEY is not configured")
      }
      return openAiClient(modelSpec.model)
    }
    default: {
      throw new Error(`Unhandled provider: ${modelSpec.provider}`)
    }
  }
}

function isUnsupportedModelError(error: unknown): boolean {
  if (!error) return false

  if (error instanceof NoSuchModelError) {
    return true
  }

  if (error instanceof Error) {
    const message = error.message.toLowerCase()
    return message.includes("unsupported model version") || message.includes("no such model")
  }

  if (typeof error === "string") {
    const lower = error.toLowerCase()
    return lower.includes("unsupported model version") || lower.includes("no such model")
  }

  return false
}

function recordFallbackEvent() {
  const now = Date.now()
  fallbackEvents.push(now)

  const cutoff = now - FALLBACK_WINDOW_MS
  while (fallbackEvents.length > 0 && fallbackEvents[0] < cutoff) {
    fallbackEvents.shift()
  }

  if (fallbackEvents.length >= FALLBACK_THRESHOLD) {
    console.warn("[ai-assistant] Frequent model fallbacks detected", {
      count: fallbackEvents.length,
      windowMinutes: FALLBACK_WINDOW_MS / (60 * 1000),
      githubRunId: process.env.GITHUB_RUN_ID ?? "local",
      githubActor: process.env.GITHUB_ACTOR ?? "local",
      timestamp: new Date(now).toISOString(),
    })
  }
}

function extractRequestId(streamResult: Awaited<ReturnType<typeof streamText>>): string | undefined {
  const candidate = (streamResult as unknown as { response?: { id?: string } | Promise<{ id?: string }> }).response

  if (!candidate) {
    return undefined
  }

  if (candidate instanceof Promise) {
    return undefined
  }

  if (typeof candidate.id === "string") {
    return candidate.id
  }

  return undefined
}

function sanitizeMessages(messages: unknown): CoreMessage[] {
  if (!Array.isArray(messages)) {
    return []
  }

  return messages.filter((message): message is CoreMessage => {
    if (!message || typeof message !== "object") return false
    const role = (message as { role?: unknown }).role
    const content = (message as { content?: unknown }).content
    return (role === "user" || role === "assistant" || role === "system") && typeof content !== "undefined"
  })
}

async function invokeModel(modelId: string, options: {
  messages: CoreMessage[]
  systemPrompt: string
  temperature: number
  maxOutputTokens: number
  didFallback: boolean
  previousError?: unknown
}): Promise<ModelInvocationResult> {
  const modelSpec = parseModel(modelId)
  const modelHandle = getModelHandle(modelSpec)

  const result = await streamText({
    model: modelHandle,
    system: options.systemPrompt,
    messages: options.messages,
    temperature: options.temperature,
    maxOutputTokens: options.maxOutputTokens,
    maxTokens: options.maxOutputTokens,
  })

  const providerRequestId = extractRequestId(result)

  console.info("[ai-assistant] Model invocation successful", {
    usedModel: modelSpec.raw,
    provider: modelSpec.provider,
    didFallback: options.didFallback,
    providerRequestId,
    githubRunId: process.env.GITHUB_RUN_ID ?? "local",
    githubActor: process.env.GITHUB_ACTOR ?? "local",
    timestamp: new Date().toISOString(),
  })

  return {
    result,
    usedModel: modelSpec.raw,
    providerRequestId,
    didFallback: options.didFallback,
  }
}

async function runWithFallback(payload: {
  messages: CoreMessage[]
  systemPrompt: string
  temperature: number
  maxOutputTokens: number
}): Promise<ModelInvocationResult> {
  try {
    return await invokeModel(DEFAULT_MODEL, {
      ...payload,
      didFallback: false,
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error("[ai-assistant] Primary model call failed", {
      error: message,
      stack: error instanceof Error ? error.stack : undefined,
      usedModel: DEFAULT_MODEL,
      githubRunId: process.env.GITHUB_RUN_ID ?? "local",
      githubActor: process.env.GITHUB_ACTOR ?? "local",
      timestamp: new Date().toISOString(),
    })

    if (!isUnsupportedModelError(error)) {
      throw error
    }

    if (FALLBACK_MODEL === DEFAULT_MODEL) {
      throw error
    }

    recordFallbackEvent()

    try {
      return await invokeModel(FALLBACK_MODEL, {
        ...payload,
        didFallback: true,
        previousError: error,
      })
    } catch (fallbackError) {
      const fallbackMessage =
        fallbackError instanceof Error ? fallbackError.message : String(fallbackError)
      console.error("[ai-assistant] Fallback model call failed", {
        error: fallbackMessage,
        stack: fallbackError instanceof Error ? fallbackError.stack : undefined,
        usedModel: FALLBACK_MODEL,
        githubRunId: process.env.GITHUB_RUN_ID ?? "local",
        githubActor: process.env.GITHUB_ACTOR ?? "local",
        timestamp: new Date().toISOString(),
      })
      throw fallbackError
    }
  }
}

export async function POST(request: Request) {
  try {
    const { messages: rawMessages, language } = await request.json()

    const messages = sanitizeMessages(rawMessages)

    const systemPrompt =
      language === "ar"
        ? `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية ومفصلة للمزارعين حول:
- زراعة المحاصيل المختلفة (القمح، الذرة، القطن، الأرز، الخضروات، الفواكه)
- إدارة التربة والأسمدة
- أنظمة الري والمياه
- مكافحة الآفات والأمراض
- الطقس وتأثيره على المحاصيل
- أفضل الممارسات الزراعية في المناخ المصري

قدم إجابات واضحة ومفيدة باللغة العربية الفصحى البسيطة.`
        : `You are an intelligent agricultural assistant specializing in Egyptian farming. You provide practical and detailed advice to farmers about:
- Growing different crops (wheat, corn, cotton, rice, vegetables, fruits)
- Soil management and fertilizers
- Irrigation systems and water management
- Pest and disease control
- Weather and its impact on crops
- Best agricultural practices in the Egyptian climate

Provide clear and helpful answers in English.`

    const invocation = await runWithFallback({
      messages,
      systemPrompt,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const streamResponse = invocation.result.toAIStreamResponse()
    streamResponse.headers.set("x-used-model", invocation.usedModel)
    streamResponse.headers.set("x-model-fallback", String(invocation.didFallback))
    if (invocation.providerRequestId) {
      streamResponse.headers.set("x-provider-request-id", invocation.providerRequestId)
    }

    return streamResponse
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error("[ai-assistant] Unhandled error", {
      error: message,
      stack: error instanceof Error ? error.stack : undefined,
      githubRunId: process.env.GITHUB_RUN_ID ?? "local",
      githubActor: process.env.GITHUB_ACTOR ?? "local",
      timestamp: new Date().toISOString(),
    })
    return Response.json({ error: "Failed to process request" }, { status: 500 })
  }
}
