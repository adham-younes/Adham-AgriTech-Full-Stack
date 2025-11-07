import { streamText } from "ai"

import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"
import { fetchEOSDANDVI, fetchEOSDASatelliteImage, isEOSDAConfigured } from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"
import { searchArticles } from "@/lib/content/articles"

type Attachment = { name?: string; type?: string; data?: string; size?: number }

type Payload = {
  messages: any
  language?: string
  fieldId?: string
  images?: Attachment[]
}

function sanitiseMessages(rawMessages: unknown) {
  if (!Array.isArray(rawMessages)) return []
  return rawMessages
    .filter((entry) => entry && typeof entry === "object" && ["user", "assistant", "system"].includes((entry as any).role))
    .map((entry) => ({ role: (entry as any).role, content: String((entry as any).content ?? "") }))
}

function buildVisionNote(language: string, usedVision: boolean) {
  if (usedVision) {
    return language === "ar"
      ? "تم تحليل الصور المرفقة بواسطة نموذج يدعم الرؤية."
      : "Images were analysed by a vision-capable model."
  }
  return language === "ar"
    ? "تمت معالجة الصور كوصف نصي لأن المزود الحالي لا يدعم الرؤية."
    : "Images were summarised textually because the active provider lacks vision support."
}

async function buildSatelliteContext(fieldId?: string, language: string = "ar") {
  if (!fieldId || !isEOSDAConfigured()) return null
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from("fields")
      .select("id, name, farms(latitude, longitude, name)")
      .eq("id", fieldId)
      .maybeSingle()
    if (error || !data) return null

    const lat = (data as any)?.farms?.latitude
    const lng = (data as any)?.farms?.longitude
    if (typeof lat !== "number" || typeof lng !== "number") return null

    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000)

    const [ndvi, imagery] = await Promise.all([
      fetchEOSDANDVI({ center: { latitude: lat, longitude: lng }, startDate, endDate }),
      fetchEOSDASatelliteImage({ center: { latitude: lat, longitude: lng }, size: { width: 768, height: 768 } }),
    ])

    const nf = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 })
    const ndviValue = typeof ndvi?.ndvi_value === "number" ? nf.format(ndvi.ndvi_value) : null
    const meanValue = typeof ndvi?.statistics?.mean === "number" ? nf.format(ndvi.statistics.mean) : null
    const dateLabel = ndvi?.date
      ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", { dateStyle: "long", timeStyle: "short" }).format(
          new Date(ndvi.date),
        )
      : null

    if (language === "ar") {
      return [
        "بيانات الأقمار الصناعية للحقل:",
        data.name ? `- الحقل: ${data.name}` : null,
        ndviValue ? `- مؤشر NDVI الحالي: ${ndviValue}` : null,
        meanValue ? `- متوسط NDVI الأسبوعي: ${meanValue}` : null,
        dateLabel ? `- آخر قراءة: ${dateLabel}` : null,
        imagery?.url ? `- رابط الصورة: ${imagery.url}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    }

    return [
      "Field satellite context:",
      data.name ? `- Field: ${data.name}` : null,
      ndviValue ? `- Current NDVI: ${ndviValue}` : null,
      meanValue ? `- Weekly mean NDVI: ${meanValue}` : null,
      dateLabel ? `- Last capture: ${dateLabel}` : null,
      imagery?.url ? `- Imagery URL: ${imagery.url}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  } catch (error) {
    console.warn("[AI Assistant] Satellite context failed:", error)
    return null
  }
}

async function loadContext({ images, fieldId, language }: { images?: Attachment[]; fieldId?: string; language: string }) {
  const context: string[] = []
  if (images && images.length > 0) {
    const head = language === "ar" ? "الصور المرفوعة للتحليل:" : "User-uploaded imagery:"
    const lines = images.slice(0, 4).map((img, index) => `- ${img.name ?? `image-${index + 1}`} (${img.type ?? "image"})`)
    context.push([head, ...lines].join("\n"))
  }
  const sat = await buildSatelliteContext(fieldId, language)
  if (sat) context.push(sat)
  return context
}

function buildSystemPrompt(language?: string) {
  const today = new Date().toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", { dateStyle: "long" })
  return language === "ar"
    ? `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية (تاريخ اليوم: ${today}).` +
        "\nقدّم خطط تشخيص وعلاج قابلة للتنفيذ خطوة-بخطوة، واشرح الافتراضات والاحتياطات."
    : `You are an agronomy assistant for Egyptian farming (today: ${today}).` +
        "\nProvide actionable diagnostics and remedies with clear assumptions and safety notes."
}

function findRelatedArticles(query: string, limit = 3) {
  if (!query) return []
  return searchArticles(query).slice(0, limit)
}

export async function POST(request: Request) {
  const payload = (await request.json()) as Payload
  const language = payload.language ?? "ar"
  const attachments = payload.images ?? []
  const baseMessages = sanitiseMessages(payload.messages)
  const context = await loadContext({ images: attachments, fieldId: payload.fieldId, language })

  aiProviderRegistry.refreshProviders()
  const providers = aiProviderRegistry.getAvailableProviders()
  if (providers.length === 0) {
    return new Response(
      JSON.stringify({
        reply:
          language === "ar"
            ? "لم يتم ضبط مزود الذكاء الاصطناعي بعد."
            : "No AI provider is configured.",
      }),
      { status: 503, headers: { "Content-Type": "application/json" } },
    )
  }

  const articleSuggestions = findRelatedArticles(baseMessages.at(-1)?.content ?? "")

  const visionPreferred = attachments.length > 0 ? providers.find((provider) => provider.capabilities.vision) : null
  let active = visionPreferred ? aiProviderRegistry.useProvider(visionPreferred.id) : aiProviderRegistry.getActiveModel()

  const messagesWithContext = context.length
    ? [
        { role: "system", content: `${buildSystemPrompt(language)}\n\nContext:\n${context.join("\n")}` },
        ...baseMessages,
      ]
    : [{ role: "system", content: buildSystemPrompt(language) }, ...baseMessages]

  try {
    const stream = await streamText({
      model: active.model,
      messages: messagesWithContext,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })
    const response = stream.toAIStreamResponse()
    addProviderHeaders(response, active.provider)
    response.headers.set("X-Knowledge-Articles", JSON.stringify(articleSuggestions))
    return response
  } catch (primaryError) {
    console.error("[AI Assistant] Primary provider failed", primaryError)
    aiProviderRegistry.markCurrentProviderUnavailable()
    try {
      const fallback = aiProviderRegistry.tryNextModel()
      active = fallback
      const stream = await streamText({
        model: active.model,
        messages: messagesWithContext,
        temperature: 0.7,
        maxOutputTokens: 1000,
      })
      const response = stream.toAIStreamResponse()
      addProviderHeaders(response, fallback.provider)
      response.headers.set("X-Knowledge-Articles", JSON.stringify(articleSuggestions))
      return response
    } catch (fallbackError) {
      console.error("[AI Assistant] Fallback provider failed", fallbackError)
      return new Response(
        JSON.stringify({
          reply:
            language === "ar"
              ? "تعذر تشغيل المساعد حالياً."
              : "Assistant is unavailable right now.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      )
    }
  }
}
