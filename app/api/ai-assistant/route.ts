import { generateText, type ImagePart, type ModelMessage, type TextPart } from "ai"
import { aiProviderRegistry, addProviderHeaders, type AIProvider } from "@/lib/ai/provider-registry"
import { fetchEOSDANDVI, fetchEOSDASatelliteImage, isEOSDAConfigured } from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

type Attachment = { name?: string; type?: string; data?: string; size?: number }

function sanitiseMessages(rawMessages: unknown): ModelMessage[] {
  if (!Array.isArray(rawMessages)) {
    return []
  }

  const messages: ModelMessage[] = []

  for (const entry of rawMessages) {
    if (!entry || typeof entry !== "object") continue
    const role = (entry as any).role
    if (role !== "user" && role !== "assistant" && role !== "system") continue

    const rawContent = (entry as any).content
    const textContent =
      typeof rawContent === "string" ? rawContent : rawContent == null ? "" : String(rawContent)

    if (role === "system") {
      messages.push({ role: "system", content: textContent })
    } else if (role === "assistant") {
      messages.push({ role: "assistant", content: textContent })
    } else {
      messages.push({ role: "user", content: textContent })
    }
  }

  return messages
}

function parseDataUrl(value: string): { data: string; mediaType?: string } | null {
  const match = /^data:(?<mediaType>[^;]+);base64,(?<payload>.+)$/i.exec(value.trim())
  if (!match || !match.groups) return null
  return { data: match.groups.payload.replace(/\s+/g, ""), mediaType: match.groups.mediaType }
}

function buildImageParts(images: Attachment[] | undefined): ImagePart[] {
  if (!images || images.length === 0) return []

  return images
    .slice(0, 4)
    .map((image) => {
      if (!image?.data) return null
      if (typeof image.data !== "string") return null

      // Support remote URLs when provided
      if (/^https?:\/\//i.test(image.data)) {
        try {
          return {
            type: "image",
            image: new URL(image.data),
            mediaType: image.type,
          } satisfies ImagePart
        } catch {
          return null
        }
      }

      const parsed = parseDataUrl(image.data)
      const base64Payload = parsed?.data ?? image.data.replace(/\s+/g, "")
      if (!base64Payload) return null

      return {
        type: "image",
        image: base64Payload,
        mediaType: parsed?.mediaType ?? image.type,
      } satisfies ImagePart
    })
    .filter((part): part is ImagePart => Boolean(part))
}

function injectImageParts(messages: ModelMessage[], imageParts: ImagePart[]): ModelMessage[] {
  if (imageParts.length === 0) return messages

  const lastUserIndex = [...messages]
    .map((message, index) => ({ message, index }))
    .reverse()
    .find(({ message }) => message.role === "user")?.index

  if (lastUserIndex === undefined) {
    return messages
  }

  const cloned = messages.map((message) => ({ ...message }))
  const target = cloned[lastUserIndex]
  const baseContent = target.content

  const contentParts: Array<TextPart | ImagePart> = []

  if (typeof baseContent === "string") {
    const trimmed = baseContent.trim()
    if (trimmed.length > 0) {
      contentParts.push({ type: "text", text: trimmed })
    }
  } else if (Array.isArray(baseContent)) {
    for (const part of baseContent) {
      if (typeof part === "string") {
        contentParts.push({ type: "text", text: part })
      } else if (part && typeof part === "object" && "type" in part) {
        contentParts.push(part as TextPart | ImagePart)
      }
    }
  }

  contentParts.push(...imageParts)
  cloned[lastUserIndex] = { ...target, content: contentParts }
  return cloned
}

function prepareMessagesForProvider(
  provider: AIProvider,
  baseMessages: ModelMessage[],
  imageParts: ImagePart[],
): { messages: ModelMessage[]; visionUsed: boolean } {
  if (imageParts.length === 0) {
    return { messages: baseMessages, visionUsed: false }
  }

  if (!provider.capabilities.vision) {
    return { messages: baseMessages, visionUsed: false }
  }

  return {
    messages: injectImageParts(baseMessages, imageParts),
    visionUsed: true,
  }
}

function buildVisionNote(language: string, usedVision: boolean): string {
  if (usedVision) {
    return language === "ar"
      ? "تم تحليل الصور المرفقة باستخدام نموذج يدعم الرؤية متعددة الوسائط."
      : "Images were analysed with a vision-capable model."
  }

  return language === "ar"
    ? "تمت معالجة الصور كوصف نصي لأن المزود الحالي لا يدعم تحليل الصور."
    : "Images were summarised as descriptive text because the active provider does not support vision input."
}



function buildSystemPrompt(language?: string) {
  const today = new Date().toLocaleDateString(language === "ar" ? "ar-EG" : "en-US", {
    dateStyle: "long",
  })
  return language === "ar"
    ? `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية (تاريخ اليوم: ${today}).
قدّم خطط تشخيص وعلاج قابلة للتنفيذ خطوة-بخطوة للمشكلات الزراعية الشائعة (الإجهاد المائي، نقص النيتروجين/البوتاسيوم، أمراض فطرية، الآفات)، واذكر القيم المقترحة (معدلات الري/التسميد، التكرار، التوقيت) مع الاحتياطات.
استخدم أي سياق مُتاح (صور، أقمار صناعية، طقس) لدعم القرار، واشرح سبب التوصيات، وقدّم بدائل اقتصادية عند الحاجة.

إرشادات الأسلوب:
- كن عمليًا ودقيقًا ومباشرًا.
- عند عدم توفر بيانات كافية، بيّن الافتراضات واطلب المعلومات الناقصة.
- لصور النبات/التربة: لخص الملاحظات المرئية سريعًا ثم التحليل.
- استخدم العربية الفصحى البسيطة.
`
    : `You are an agronomy assistant for Egyptian farming (today: ${today}).
Provide actionable step-by-step diagnostics and remedies for crop issues (water stress, N/K deficiencies, fungal diseases, pests), including suggested rates (irrigation/fertilizer), frequency, timing, and safety notes.
Leverage available context (imagery, satellite, weather) to justify recommendations; explain trade-offs and offer cost-effective alternatives.

Style guidelines:
- Be practical, precise, and concise.
- If data is missing, state assumptions and request what's needed.
- For images, briefly list visible cues before analysis.
- Answer in clear, simple English.
`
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
        dateLabel ? `- تاريخ آخر قراءة: ${dateLabel}` : null,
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

function summarizeAttachments(images: Attachment[] | undefined, language: string = "ar") {
  if (!images || images.length === 0) return null
  const head = language === "ar" ? "الصور المرفوعة للتحليل:" : "User-uploaded imagery:"
  const lines = images
    .slice(0, 4)
    .map(
      (img, i) =>
        `- ${img.name ?? `image-${i + 1}`} (${img.type ?? "image"}, ${
          img.size ? Math.max(1, Math.round(img.size / 1024)) : 0
        }KB)`,
    )
  return [head, ...lines].join("\n")
}

export async function POST(request: Request) {
  let payload: { messages: any; language?: string; fieldId?: string; images?: Attachment[] }

  try {
    payload = await request.json()
  } catch (error) {
    console.error("[AI Assistant] Invalid JSON payload:", error)
    return Response.json({ error: "Invalid request payload" }, { status: 400 })
  }

  const { messages: rawMessages, language, fieldId, images } = payload
  const userLanguage = language ?? "ar"

  const baseMessages = sanitiseMessages(rawMessages)
  const imageParts = buildImageParts(images)
  const requiresVision = imageParts.length > 0

  const baseSystem = buildSystemPrompt(language)
  const baseContext: string[] = []
  const attachSummary = summarizeAttachments(images, userLanguage)
  if (attachSummary) baseContext.push(attachSummary)
  const sat = await buildSatelliteContext(fieldId, userLanguage)
  if (sat) baseContext.push(sat)

  aiProviderRegistry.refreshProviders()
  const providers = aiProviderRegistry.getAvailableProviders()

  if (providers.length === 0) {
    const fallback = language === "ar"
      ? "لم يتم ضبط مزود الذكاء الاصطناعي بعد. يرجى إضافة مفتاح Groq أو OpenAI أو Google من الإعدادات."
      : "No AI provider is configured. Add a Groq, OpenAI, or Google key in the settings."

    return Response.json({
      reply: fallback,
      provider: null,
      context: baseContext.length ? baseContext : undefined,
    })
  }

  let activeModel: ReturnType<typeof aiProviderRegistry.getActiveModel> | null = null

  try {
    const visionPreferred = requiresVision
      ? providers.find((provider) => provider.capabilities.vision && provider.isAvailable)
      : null
    const primaryModel = visionPreferred
      ? aiProviderRegistry.useProvider(visionPreferred.id)
      : aiProviderRegistry.getActiveModel()

    activeModel = primaryModel

    const preparation = prepareMessagesForProvider(primaryModel.provider, baseMessages, imageParts)
    const primaryNote =
      requiresVision ? buildVisionNote(userLanguage, preparation.visionUsed) : null
    const promptContext = primaryNote ? [...baseContext, primaryNote] : baseContext
    const systemPrompt =
      promptContext.length > 0
        ? `${baseSystem}\n\nContext:\n${promptContext.join("\n")}`
        : baseSystem

    const result = await generateText({
      model: primaryModel.model,
      system: systemPrompt,
      messages: preparation.messages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = Response.json({
      reply: result.text,
      provider: primaryModel.provider.name,
      context: promptContext.length ? promptContext : undefined,
    })
    return addProviderHeaders(response, primaryModel.provider)
  } catch (error) {
    console.error("[AI Assistant] Error:", error)

    if (activeModel) {
      aiProviderRegistry.markCurrentProviderUnavailable()
      try {
        console.log("[AI Assistant] Attempting fallback provider...")
        const fallback = aiProviderRegistry.tryNextModel()
        const preparation = prepareMessagesForProvider(fallback.provider, baseMessages, imageParts)
        const fallbackNote =
          requiresVision ? buildVisionNote(userLanguage, preparation.visionUsed) : null
        const promptContext = fallbackNote ? [...baseContext, fallbackNote] : baseContext
        const systemPrompt =
          promptContext.length > 0
            ? `${baseSystem}\n\nContext:\n${promptContext.join("\n")}`
            : baseSystem
        const result = await generateText({
          model: fallback.model,
          system: systemPrompt,
          messages: preparation.messages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const response = Response.json({
          reply: result.text,
          provider: fallback.provider.name,
          context: promptContext.length ? promptContext : undefined,
        })
        return addProviderHeaders(response, fallback.provider)
      } catch (fallbackError) {
        console.error("[AI Assistant] Fallback also failed:", fallbackError)
      }
    }

    const fallback = language === "ar"
      ? "تعذر تشغيل المساعد حالياً. تحقق من إعدادات المزود أو حاول لاحقاً."
      : "Assistant is unavailable right now. Please verify the provider configuration or try again later."

    return Response.json(
      {
        reply: fallback,
        provider: null,
        availableProviders: aiProviderRegistry.getProviderStatus(),
      },
      { status: 200 },
    )
  }
}
