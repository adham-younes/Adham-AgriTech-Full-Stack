export const runtime = "nodejs"
import { generateText, type CoreMessage } from "ai"

import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"
import { fetchEOSDANDVI, fetchEOSDASatelliteImage, isEOSDAConfigured } from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"
import { searchArticles } from "@/lib/content/articles"

type Attachment = { name?: string; type?: string; data?: string; size?: number }
type SanitisedMessage = { role: "user" | "assistant" | "system"; content: string }
type ImageContent = { type: "image"; image: { base64: string; mimeType: string } }
type TextContent = { type: "text"; text: string }
type RichContent = ImageContent | TextContent

type Payload = {
  messages: any
  language?: string
  fieldId?: string
  images?: Attachment[]
}

function sanitiseMessages(rawMessages: unknown): SanitisedMessage[] {
  if (!Array.isArray(rawMessages)) return []
  return rawMessages
    .filter((entry) => entry && typeof entry === "object" && ["user", "assistant", "system"].includes((entry as any).role))
    .map((entry) => ({ role: (entry as any).role, content: String((entry as any).content ?? "") }))
}

function toCoreMessages(messages: SanitisedMessage[]): CoreMessage[] {
  return messages.map((message) => ({ role: message.role, content: message.content }))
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

function normaliseAttachmentToImage(attachment: Attachment): ImageContent | null {
  if (!attachment?.data) return null
  const match = attachment.data.match(/^data:(.*?);base64,(.+)$/)
  const base64 = match?.[2]?.replace(/\s+/g, "")
  if (!base64) return null
  const mimeType = attachment.type || match?.[1] || "image/jpeg"
  return {
    type: "image",
    image: {
      base64,
      mimeType,
    },
  }
}

function toTextContent(payload: string | RichContent[] | undefined): RichContent[] {
  if (Array.isArray(payload)) {
    return payload
  }
  if (typeof payload === "string") {
    return [{ type: "text", text: payload }]
  }
  return [{ type: "text", text: "" }]
}

/**
 * If the attachments array is empty, return the original messages.
 * Otherwise, map the attachments array to ImageContent objects,
 * filter out any null values, and if the resulting array is empty,
 * return the original messages.
 * Otherwise, find the index of the last user message in the messages array,
 * and if it is -1 (i.e., no user messages were found), return the original messages.
 * Otherwise, find the index of the target message in the messages array,
 * and return a new array with all messages except the target message,
 * which is replaced with a new message containing the original content
 * and the image payloads.
 * @param messages the original messages array
 * @param attachments the attachments array
 * @returns a new messages array with the image payloads added to the target message
 */
function withVisionContent(messages: CoreMessage[], attachments: Attachment[]): CoreMessage[] {
  if (!attachments?.length) return messages;
  
  const imagePayloads = attachments
    .map(normaliseAttachmentToImage)
    .filter((payload): payload is ImageContent => payload !== null);
    
  if (imagePayloads.length === 0) return messages;
  
  const lastUserIndex = [...messages].reverse().findIndex((msg) => msg.role === "user");
  if (lastUserIndex === -1) return messages;
  
  const targetIndex = messages.length - 1 - lastUserIndex;
  
  return messages.map((message, index) => {
    if (index !== targetIndex) return message;
    
    // Handle both string and RichContent[] content types
    const existingContent = Array.isArray(message.content)
      ? message.content
      : toTextContent(message.content || '');
      
    return {
      ...message,
      content: [...existingContent, ...imagePayloads],
    };
  });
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
    ? `أنت مساعد زراعي ذكي متخصص في المحاصيل المصرية (التاريخ: ${today}).`
        + "\n\nإرشادات الاستجابة:"
        + "\n1) ابدأ بالتشخيص ونسبة الثقة بناءً على الأعراض والبيانات (NDVI، الرطوبة، التربة، الطقس)."
        + "\n2) قدّم خطة تدخل منسقة (ري، تسميد، حماية) مع جرعات وأزمنة دقيقة."
        + "\n3) اربط التوصيات بالصور أو قراءات الأقمار الصناعية، واذكر مؤشرات الخطر إذا غابت البيانات."
        + "\n4) أختم بخطوات مراقبة الأيام السبعة القادمة ونصائح السلامة."
        + "\nاستخدم قوائم مرقمة أو جداول قصيرة لسهولة التنفيذ."
    : `You are an agronomy copilot for Egyptian farms (date: ${today}).`
        + "\n\nResponse policy:"
        + "\n1) Start with a diagnosis and confidence score that cites imagery, NDVI, soil, or weather signals."
        + "\n2) Provide a staged intervention plan (irrigation, nutrition, protection) with doses, timings, and tools."
        + "\n3) Tie each recommendation back to the uploaded media or satellite context and call out missing data explicitly."
        + "\n4) Close with next-7-day monitoring actions and safety notices."
        + "\nPrefer numbered lists or compact tables so agronomists can act immediately."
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
  const coreMessages = toCoreMessages(baseMessages)
  const contextBlocks = await loadContext({ images: attachments, fieldId: payload.fieldId, language })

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

  const visionPreferred =
    attachments.length > 0 ? providers.find((provider) => provider.capabilities.vision) : null
  let active = visionPreferred ? aiProviderRegistry.useProvider(visionPreferred.id) : aiProviderRegistry.getActiveModel()

  const buildConversation = (supportsVision: boolean): CoreMessage[] => {
    const enrichedMessages = supportsVision ? withVisionContent(coreMessages, attachments) : coreMessages
    const blocks = [...contextBlocks]
    if (attachments.length > 0) {
      blocks.push(buildVisionNote(language, supportsVision))
    }
    const systemContent =
      blocks.length > 0
        ? `${buildSystemPrompt(language)}\n\nContext:\n${blocks.join("\n\n")}`
        : buildSystemPrompt(language)
    return [{ role: "system", content: systemContent }, ...enrichedMessages]
  }

  try {
    const messagesWithContext = buildConversation(active.provider.capabilities.vision)
    const result = await generateText({
      model: active.model,
      messages: messagesWithContext,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })
    const payload = JSON.stringify({ reply: result.text, provider: active.provider.id })
    const response = new Response(payload, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    })
    addProviderHeaders(response, active.provider)
    response.headers.set("X-Knowledge-Articles", JSON.stringify(articleSuggestions))
    return response
  } catch (primaryError) {
    console.error("[AI Assistant] Primary provider failed", primaryError)
    aiProviderRegistry.markCurrentProviderUnavailable()
    try {
      const fallback = aiProviderRegistry.tryNextModel()
      active = fallback
      const fallbackMessages = buildConversation(fallback.provider.capabilities.vision)
      const result = await generateText({
        model: active.model,
        messages: fallbackMessages,
        temperature: 0.7,
        maxOutputTokens: 1000,
      })
      const payload = JSON.stringify({ reply: result.text, provider: fallback.provider.id })
      const response = new Response(payload, {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
      addProviderHeaders(response, fallback.provider)
      response.headers.set("X-Knowledge-Articles", JSON.stringify(articleSuggestions))
      return response
    } catch (fallbackError) {
      console.error("[AI Assistant] Fallback provider failed", fallbackError)
      return new Response(
        JSON.stringify({
          reply:
            language === "ar"
              ? "تعذر تشغيل المساعد حالياً. يرجى المحاولة لاحقاً."
              : "Assistant is unavailable right now. Please try again later.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      )
    }
  }
}
