import { APICallError, streamText, type ModelMessage } from "ai"
import { resolveLanguageModel } from "@/lib/ai/provider-registry"

export const runtime = "nodejs"

const fallbackEvents: number[] = []
const FALLBACK_WINDOW_MS = Number(process.env.AI_FALLBACK_WINDOW_MS ?? 10 * 60 * 1000)
const FALLBACK_ALERT_THRESHOLD = Number(process.env.AI_FALLBACK_ALERT_THRESHOLD ?? 5)
let fallbackAlertRaised = false

function buildSystemPrompt(language: string) {
  return language === "ar"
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
}

function isUnsupportedModelError(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : JSON.stringify(error)

  if (message.toLowerCase().includes("unsupported model version")) {
    return true
  }

  if (APICallError.isInstance(error)) {
    const body = typeof error.responseBody === "string" ? error.responseBody : ""
    return body.toLowerCase().includes("unsupported model")
  }

  return false
}

function extractProviderRequestId(error: unknown) {
  if (APICallError.isInstance(error) && error.responseHeaders) {
    const headers = error.responseHeaders
    return (
      headers["x-request-id"] ||
      headers["x-requestid"] ||
      headers["request-id"] ||
      headers["x-trace-id"]
    )
  }

  if (error && typeof error === "object" && "cause" in error) {
    return extractProviderRequestId((error as { cause?: unknown }).cause)
  }

  return undefined
}

function logAIAssistantError(scope: string, error: unknown, extra?: Record<string, unknown>) {
  const stack = error instanceof Error ? error.stack : undefined
  const requestId = extractProviderRequestId(error)
  console.error(`[ai-assistant] ${scope}`, {
    message: error instanceof Error ? error.message : error,
    stack,
    requestId,
    githubRunId: process.env.GITHUB_RUN_ID,
    githubActor: process.env.GITHUB_ACTOR,
    ...extra,
  })
}

function recordFallbackEvent(primaryModel: string, fallbackModel: string) {
  const now = Date.now()
  fallbackEvents.push(now)

  while (fallbackEvents.length > 0 && now - fallbackEvents[0] > FALLBACK_WINDOW_MS) {
    fallbackEvents.shift()
  }

  if (fallbackEvents.length < FALLBACK_ALERT_THRESHOLD) {
    fallbackAlertRaised = false
  }

  if (!fallbackAlertRaised && fallbackEvents.length >= FALLBACK_ALERT_THRESHOLD) {
    fallbackAlertRaised = true
    console.warn("[ai-assistant] Frequent fallback detected", {
      occurrences: fallbackEvents.length,
      windowMs: FALLBACK_WINDOW_MS,
      primaryModel,
      fallbackModel,
      timestamp: new Date(now).toISOString(),
    })
  }
}

function toModelMessages(messages: unknown): ModelMessage[] {
  if (!Array.isArray(messages)) return []

  return messages.filter((item): item is ModelMessage => {
    if (!item || typeof item !== "object") return false
    const { role, content } = item as { role?: unknown; content?: unknown }
    return typeof role === "string" && typeof content === "string"
  })
}

async function streamWithModel(modelId: string, options: { system: string; messages: ModelMessage[] }) {
  const { providerKey, modelName, model } = resolveLanguageModel(modelId)

  const result = streamText({
    model,
    system: options.system,
    messages: options.messages,
    temperature: 0.7,
    maxOutputTokens: 1000,
  })

  return { result, resolvedModelId: `${providerKey}/${modelName}` }
}

export async function POST(request: Request) {
  const requestStartedAt = Date.now()

  try {
    const body = await request.json()
    const messages = toModelMessages(body?.messages)
    const language = typeof body?.language === "string" ? body.language : "ar"
    const requestedModel = typeof body?.model === "string" ? body.model : undefined

    const systemPrompt = buildSystemPrompt(language)
    const primaryModelId =
      requestedModel ||
      process.env.AI_MODEL ||
      process.env.AI_PRIMARY_MODEL ||
      "groq/llama-3.3-70b-versatile"
    const fallbackModelId = process.env.AI_FALLBACK_MODEL || "openai/gpt-4o-mini"

    try {
      const { result, resolvedModelId } = await streamWithModel(primaryModelId, {
        system: systemPrompt,
        messages,
      })

      return result.toUIMessageStreamResponse({
        headers: {
          "x-ai-used-model": resolvedModelId,
          "x-ai-fallback": "0",
        },
      })
    } catch (primaryError) {
      if (isUnsupportedModelError(primaryError) && fallbackModelId && fallbackModelId !== primaryModelId) {
        logAIAssistantError("primary-model-unsupported", primaryError, {
          attemptedModel: primaryModelId,
        })

        try {
          const { result, resolvedModelId } = await streamWithModel(fallbackModelId, {
            system: systemPrompt,
            messages,
          })

          recordFallbackEvent(primaryModelId, fallbackModelId)

          return result.toUIMessageStreamResponse({
            headers: {
              "x-ai-used-model": resolvedModelId,
              "x-ai-fallback": "1",
              "x-ai-primary-model": primaryModelId,
            },
          })
        } catch (fallbackError) {
          logAIAssistantError("fallback-failure", fallbackError, {
            attemptedModel: fallbackModelId,
            primaryModel: primaryModelId,
          })
          throw fallbackError
        }
      }

      logAIAssistantError("primary-model-error", primaryError, {
        attemptedModel: primaryModelId,
      })
      throw primaryError
    }
  } catch (error) {
    logAIAssistantError("unhandled", error, {
      durationMs: Date.now() - requestStartedAt,
    })
    return Response.json({ error: "Failed to process request" }, { status: 500 })
  }
}
