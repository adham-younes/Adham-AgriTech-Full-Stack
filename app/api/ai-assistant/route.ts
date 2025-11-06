import { generateText } from "ai"
import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"
import { fetchEOSDANDVI, fetchEOSDASatelliteImage, isEOSDAConfigured } from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

type Attachment = { name?: string; type?: string; data?: string; size?: number }

function buildSystemPrompt(language?: string) {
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
  const lines = images.slice(0, 4).map((img, i) => `- ${img.name ?? `image-${i+1}`} (${img.type ?? "image"}, ${(img.size ?? 0)/1024 | 0}KB)`) 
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

  const { messages, language, fieldId, images } = payload

  const baseSystem = buildSystemPrompt(language)
  const ctx: string[] = []
  const attachSummary = summarizeAttachments(images, language ?? "ar")
  if (attachSummary) ctx.push(attachSummary)
  const sat = await buildSatelliteContext(fieldId, language ?? "ar")
  if (sat) ctx.push(sat)
  const systemPrompt = ctx.length > 0 ? `${baseSystem}\n\nContext:\n${ctx.join("\n")}` : baseSystem

  aiProviderRegistry.refreshProviders()
  const providers = aiProviderRegistry.getAvailableProviders()

  if (providers.length === 0) {
    const fallback = language === "ar"
      ? "لم يتم ضبط مزود الذكاء الاصطناعي بعد. يرجى إضافة مفتاح Groq أو OpenAI أو Google من الإعدادات."
      : "No AI provider is configured. Add a Groq, OpenAI, or Google key in the settings."

    return Response.json({ reply: fallback, provider: null, context: ctx.length ? ctx : undefined })
  }

  let activeModel: ReturnType<typeof aiProviderRegistry.getActiveModel> | null = null

  try {
    activeModel = aiProviderRegistry.getActiveModel()
    const result = await generateText({
      model: activeModel.model,
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = Response.json({
      reply: result.text,
      provider: activeModel.provider.name,
      context: ctx.length ? ctx : undefined,
    })
    return addProviderHeaders(response, activeModel.provider)
  } catch (error) {
    console.error("[AI Assistant] Error:", error)

    if (activeModel) {
      aiProviderRegistry.markCurrentProviderUnavailable()
      try {
        console.log("[AI Assistant] Attempting fallback provider...")
        const fallback = aiProviderRegistry.tryNextModel()
        const result = await generateText({
          model: fallback.model,
          system: systemPrompt,
          messages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const response = Response.json({
          reply: result.text,
          provider: fallback.provider.name,
          context: ctx.length ? ctx : undefined,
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
