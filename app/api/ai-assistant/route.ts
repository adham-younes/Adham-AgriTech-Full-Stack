import { createGroq } from "@ai-sdk/groq"
import { createOpenAI } from "@ai-sdk/openai"
import { NoSuchModelError, streamText } from "ai"
import type { ModelMessage } from "ai"

const groq = createGroq({
  apiKey: process.env.GROQ_API_KEY,
})

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const FALLBACK_ALERT_THRESHOLD = Number(process.env.AI_FALLBACK_ALERT_THRESHOLD ?? 5)
const FALLBACK_ALERT_WINDOW_MS = Number(
  process.env.AI_FALLBACK_ALERT_WINDOW_MS ?? 10 * 60 * 1000,
)

const fallbackEvents: number[] = []

function recordFallback() {
  const now = Date.now()
  fallbackEvents.push(now)

  const windowStart = now - FALLBACK_ALERT_WINDOW_MS
  while (fallbackEvents.length && fallbackEvents[0] < windowStart) {
    fallbackEvents.shift()
  }

  if (fallbackEvents.length >= FALLBACK_ALERT_THRESHOLD) {
    console.warn("[ai-assistant] Frequent fallbacks detected", {
      fallbacksInWindow: fallbackEvents.length,
      windowMs: FALLBACK_ALERT_WINDOW_MS,
      githubRunId: process.env.GITHUB_RUN_ID,
      githubActor: process.env.GITHUB_ACTOR,
    })
  }
}

function isUnsupportedModelError(error: unknown) {
  if (error instanceof NoSuchModelError) {
    return true
  }

  if (!(error instanceof Error)) return false
  const message = error.message ?? ""
  return message.toLowerCase().includes("unsupported model version")
}

function resolveModel(modelId: string) {
  const [providerId, ...rest] = modelId.split("/")
  const modelName = rest.join("/")

  if (!providerId || !modelName) {
    throw new Error(`Invalid model identifier: ${modelId}`)
  }

  switch (providerId) {
    case "groq": {
      const model = groq(modelName as Parameters<typeof groq>[0])
      return {
        providerId,
        modelId: modelName,
        model,
      }
    }
    case "openai": {
      const model = openai(modelName as Parameters<typeof openai>[0])
      return {
        providerId,
        modelId: modelName,
        model,
      }
    }
    default:
      throw new Error(`Unsupported AI provider: ${providerId}`)
  }
}

async function streamWithModel(options: {
  modelIdentifier: string
  systemPrompt: string
  messages: ModelMessage[]
}) {
  const { modelIdentifier, systemPrompt, messages } = options
  const { model, providerId, modelId } = resolveModel(modelIdentifier)

  const result = await streamText({
    model,
    system: systemPrompt,
    messages,
    temperature: 0.7,
    maxOutputTokens: 1000,
  })

  return { result, providerId, modelId }
}

export async function POST(request: Request) {
  try {
    const { messages, language } = await request.json()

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

    const primaryModel = process.env.AI_MODEL ?? "groq/llama-3.3-70b-versatile"
    const fallbackModel =
      process.env.AI_FALLBACK_MODEL ?? "openai/gpt-4o-mini"

    let usedModel = primaryModel
    let streamResult: Awaited<ReturnType<typeof streamWithModel>>["result"]

    try {
      const primary = await streamWithModel({
        modelIdentifier: primaryModel,
        systemPrompt,
        messages,
      })
      streamResult = primary.result
      usedModel = `${primary.providerId}/${primary.modelId}`
    } catch (error) {
      if (!isUnsupportedModelError(error)) {
        throw error
      }

      console.warn("[ai-assistant] Unsupported model version, applying fallback", {
        attemptedModel: primaryModel,
        fallbackModel,
        githubRunId: process.env.GITHUB_RUN_ID,
        githubActor: process.env.GITHUB_ACTOR,
        requestId: request.headers.get("x-request-id"),
        error,
      })

      recordFallback()

      const fallback = await streamWithModel({
        modelIdentifier: fallbackModel,
        systemPrompt,
        messages,
      })

      streamResult = fallback.result
      usedModel = `${fallback.providerId}/${fallback.modelId}`
    }

    return streamResult.toTextStreamResponse({
      headers: {
        "x-used-model": usedModel,
      },
    })
  } catch (error) {
    console.error("[ai-assistant] Error in AI assistant", {
      error,
      githubRunId: process.env.GITHUB_RUN_ID,
      githubActor: process.env.GITHUB_ACTOR,
      requestId: request.headers.get("x-request-id"),
    })

    return Response.json(
      { error: "Failed to process request" },
      { status: 500, headers: { "x-used-model": "error" } },
    )
  }
}
