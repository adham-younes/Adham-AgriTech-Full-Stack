export const runtime = "nodejs"

import { type CoreMessage, generateText } from "ai"
import { createOpenAI } from "@ai-sdk/openai"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

type RawMessage = {
  role?: string
  content?: string
}

type Payload = {
  messages?: RawMessage[]
  language?: "ar" | "en"
  topic?: string
  context?: CompanionContext
}

type PlantMatchSummary = {
  label?: string
  probability?: number
}

type PlantInsightsContext = {
  summary?: string
  generatedAt?: string
  provider?: string
  matches?: PlantMatchSummary[]
}

type CompanionContext = {
  plantInsights?: PlantInsightsContext
}

type FieldSnapshot = {
  id: string
  name: string | null
  crop_type?: string | null
  ndvi_score?: number | null
  moisture_index?: number | null
  yield_potential?: number | null
  updated_at?: string | null
  farms?: { name?: string | null } | null
}

type SoilSnapshot = {
  field_id?: string | null
  analysis_date?: string | null
  ph_level?: number | null
  nitrogen_ppm?: number | null
  phosphorus_ppm?: number | null
  potassium_ppm?: number | null
  moisture_percent?: number | null
}

const GROQ_BASE_URL = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1"
const GROQ_MODEL = (process.env.GROQ_MODEL || "llama-3.3-70b-versatile").trim()
const GROQ_API_KEY = process.env.GROQ_API_KEY?.trim()

const groqClient = GROQ_API_KEY
  ? createOpenAI({
    apiKey: GROQ_API_KEY,
    baseURL: GROQ_BASE_URL,
  })
  : null

function sanitiseMessages(messages?: RawMessage[]): CoreMessage[] {
  if (!Array.isArray(messages)) return []
  return messages
    .filter((message): message is RawMessage => !!message && typeof message === "object")
    .map((message) => ({
      role: message.role === "assistant" ? "assistant" : "user",
      content: typeof message.content === "string" ? message.content : "",
    }))
}

function buildSystemPrompt(language: "ar" | "en" = "ar", topic?: string): string {
  const scope = topic
    ? language === "ar"
      ? `ركز على موضوع "${topic}".`
      : `Focus on the topic "${topic}".`
    : ""

  if (language === "ar") {
    return (
      "أنت «أدهم»، المساعد التشغيلي لمنصة «أدهم أغريتك» (المؤسس: أدهم يونس محمد أحمد). "
      + "قدّم إجابات بالعربية الفصحى المبسطة، واذكر المصطلح الإنجليزي بين قوسين عند الحاجة. "
      + "الأولويات: 1) تلخيص وضع المنصة أو الحقل الحالي، 2) اقتراح قرارات تشغيلية فورية، 3) تشخيص أمراض النبات عند توفر بيانات الحقول أو قراءات صور النبات. "
      + "استخدم قوائم مرقمة أو جداول قصيرة مع مؤشرات خطورة واضحة، واطلب البيانات الناقصة صراحة. "
      + scope
    )
  }

  return (
    "You are ADHAM, the operational co‑pilot for Adham AgriTech (founder: Adham Younes Mohamed Ahmed). "
    + "Respond in clear English unless the user switches languages, cite platform modules (farms, fields, marketplace, satellite) when relevant, and stay execution-focused. "
    + "Priorities: (1) explain the current operational or agronomic state, (2) propose concrete next actions, (3) diagnose plant issues whenever crop imagery or telemetry is available. "
    + "Use numbered plans or tight tables with risk labels and call out missing data explicitly. "
    + scope
  )
}

function buildContextBlock(language: "ar" | "en", context?: CompanionContext): string {
  const plant = context?.plantInsights
  if (!plant) return ""

  const generatedAt =
    plant.generatedAt && Number.isFinite(Date.parse(plant.generatedAt))
      ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(plant.generatedAt))
      : null
  const providerLabel = language === "ar" ? "منصة أدهم" : "Adham platform"

  const matches =
    plant.matches?.length && plant.matches.length > 0
      ? plant.matches
        .slice(0, 3)
        .map((match, index) => {
          const label = match.label ?? (language === "ar" ? `تطابق ${index + 1}` : `Match ${index + 1}`)
          const score =
            typeof match.probability === "number"
              ? language === "ar"
                ? `ثقة ${match.probability}%`
                : `Confidence ${match.probability}%`
              : null
          return score ? `${label} (${score})` : label
        })
        .join(language === "ar" ? " | " : " | ")
      : null

  if (language === "ar") {
    return [
      "ملخص فحص النبات الأخير:",
      generatedAt ? `- التاريخ: ${generatedAt}` : null,
      `- المصدر: ${providerLabel}`,
      plant.summary ? `- الاستنتاج: ${plant.summary}` : null,
      matches ? `- أهم التطابقات: ${matches}` : null,
      "اربط التوصيات بمستويات الخطر والعمليات اللازمة في المنصة.",
    ]
      .filter(Boolean)
      .join("\n")
  }

  return [
    "Latest plant inspection context:",
    generatedAt ? `- Timestamp: ${generatedAt}` : null,
    `- Source: ${providerLabel}`,
    plant.summary ? `- Summary: ${plant.summary}` : null,
    matches ? `- Top matches: ${matches}` : null,
    "Reference these findings when drafting diagnoses and action plans.",
  ]
    .filter(Boolean)
    .join("\n")
}

function clampNdvi(value?: number | null): number | null {
  if (value == null || Number.isNaN(value)) return null
  if (value > 1.2) return Math.min(1, Math.max(0, value / 100))
  if (value < -1) return null
  return Math.min(1, Math.max(0, value))
}

function asPercent(value?: number | null): number | null {
  if (value == null || Number.isNaN(value)) return null
  if (value <= 1) return Math.round(value * 100)
  return Math.round(value)
}

async function buildTelemetryBlock(language: "ar" | "en"): Promise<string> {
  try {
    const supabase = await createSupabaseServerClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) return ""

    const [{ data: fields }, { data: soil }, { data: irrigation }, { data: notifications }] = await Promise.all([
      supabase
        .from("fields")
        .select("id, name, crop_type, ndvi_score, moisture_index, yield_potential, updated_at, farms(name)")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false, nullsFirst: false })
        .limit(3),
      supabase
        .from("soil_analysis")
        .select("field_id, analysis_date, ph_level, nitrogen_ppm, phosphorus_ppm, potassium_ppm, moisture_percent")
        .eq("user_id", user.id)
        .order("analysis_date", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("irrigation_schedules")
        .select("field_id, start_time, duration_minutes, water_amount_liters, status, fields(name)")
        .eq("user_id", user.id)
        .gte("start_time", new Date().toISOString())
        .order("start_time", { ascending: true })
        .limit(3),
      supabase
        .from("notifications")
        .select("title, message, created_at, type")
        .eq("user_id", user.id)
        .eq("read", false)
        .order("created_at", { ascending: false })
        .limit(3),
    ])

    const nf = new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 })

    const fieldLines =
      fields?.length
        ? fields.map((row: FieldSnapshot, index) => {
          const ndvi = clampNdvi(row.ndvi_score)
          const moisture = asPercent(row.moisture_index)
          const yieldEstimate = asPercent(row.yield_potential)
          const stamp =
            row.updated_at && Number.isFinite(Date.parse(row.updated_at))
              ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
                dateStyle: "medium",
              }).format(new Date(row.updated_at))
              : null
          if (language === "ar") {
            return `- الحقل ${index + 1}: ${row.name ?? "بدون اسم"} (${row.crop_type ?? "—"}) • NDVI ${ndvi != null ? nf.format(ndvi) : "—"
              } • رطوبة ${moisture != null ? `${moisture}%` : "—"} • إنتاجية ${yieldEstimate != null ? `${yieldEstimate}%` : "—"
              }${stamp ? ` • آخر تحديث ${stamp}` : ""}`
          }
          return `- Field ${index + 1}: ${row.name ?? "Unnamed"} (${row.crop_type ?? "—"}) • NDVI ${ndvi != null ? nf.format(ndvi) : "—"
            } • Moisture ${moisture != null ? `${moisture}%` : "—"} • Yield ${yieldEstimate != null ? `${yieldEstimate}%` : "—"
            }${stamp ? ` • Updated ${stamp}` : ""}`
        })
        : []

    let soilLine = ""
    if (soil) {
      const stamp =
        soil.analysis_date && Number.isFinite(Date.parse(soil.analysis_date))
          ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
            dateStyle: "medium",
          }).format(new Date(soil.analysis_date))
          : null
      const ph = soil.ph_level != null ? nf.format(soil.ph_level) : null
      const nitrogen = soil.nitrogen_ppm != null ? `${nf.format(soil.nitrogen_ppm)} ppm` : null
      const phosphorus = soil.phosphorus_ppm != null ? `${nf.format(soil.phosphorus_ppm)} ppm` : null
      const potassium = soil.potassium_ppm != null ? `${nf.format(soil.potassium_ppm)} ppm` : null
      const moisture = soil.moisture_percent != null ? `${nf.format(soil.moisture_percent)}%` : null
      soilLine =
        language === "ar"
          ? [
            "نتائج تحليل التربة الأخيرة:",
            stamp ? `- التاريخ: ${stamp}` : null,
            ph ? `- درجة الحموضة: ${ph}` : null,
            nitrogen ? `- نيتروجين: ${nitrogen}` : null,
            phosphorus ? `- فوسفور: ${phosphorus}` : null,
            potassium ? `- بوتاسيوم: ${potassium}` : null,
            moisture ? `- رطوبة التربة: ${moisture}` : null,
          ]
            .filter(Boolean)
            .join("\n")
          : [
            "Latest soil analysis:",
            stamp ? `- Date: ${stamp}` : null,
            ph ? `- pH: ${ph}` : null,
            nitrogen ? `- Nitrogen: ${nitrogen}` : null,
            phosphorus ? `- Phosphorus: ${phosphorus}` : null,
            potassium ? `- Potassium: ${potassium}` : null,
            moisture ? `- Soil moisture: ${moisture}` : null,
          ]
            .filter(Boolean)
            .join("\n")
    }

    const irrigationLines =
      irrigation?.length
        ? irrigation.map((row: any) => {
          const time = new Date(row.start_time).toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
            dateStyle: "short",
            timeStyle: "short",
          })
          const fieldName = row.fields?.name ?? (language === "ar" ? "حقل غير معروف" : "Unknown Field")
          return language === "ar"
            ? `- ري ${fieldName}: ${time} (${row.duration_minutes} دقيقة، ${row.water_amount_liters} لتر)`
            : `- Irrigate ${fieldName}: ${time} (${row.duration_minutes} mins, ${row.water_amount_liters} L)`
        })
        : []

    const notificationLines =
      notifications?.length
        ? notifications.map((row: any) => {
          return language === "ar" ? `- تنبيه: ${row.title} - ${row.message}` : `- Alert: ${row.title} - ${row.message}`
        })
        : []

    const sections: string[] = []
    if (fieldLines.length > 0) {
      sections.push(
        language === "ar" ? "ملخص الأقمار الصناعية الجاري:" : "Active satellite intelligence:",
        ...fieldLines,
      )
    }
    if (soilLine) {
      sections.push(soilLine)
    }
    if (irrigationLines.length > 0) {
      sections.push(
        language === "ar" ? "جدول الري القادم:" : "Upcoming irrigation tasks:",
        ...irrigationLines,
      )
    }
    if (notificationLines.length > 0) {
      sections.push(
        language === "ar" ? "تنبيهات غير مقروءة:" : "Unread alerts:",
        ...notificationLines,
      )
    }

    return sections.length > 0 ? sections.join("\n") : ""
  } catch (error) {
    console.warn("[AYMA Assistant] Telemetry context unavailable:", error)
    return ""
  }
}

export async function POST(request: Request) {
  try {
    if (!groqClient) {
      return Response.json(
        { error: "Assistant provider is not configured. Please set GROQ_API_KEY." },
        { status: 500 },
      )
    }

    const body = (await request.json()) as Payload
    const language = body.language === "en" ? "en" : "ar"
    const messages = sanitiseMessages(body.messages)
    const [systemContext, telemetryContext] = await Promise.all([
      Promise.resolve(buildContextBlock(language, body.context)),
      buildTelemetryBlock(language),
    ])
    const basePrompt = buildSystemPrompt(language, body.topic)
    const systemPrompt = [basePrompt, systemContext, telemetryContext].filter(Boolean).join("\n\n")

    const response = await generateText({
      model: groqClient(GROQ_MODEL),
      system: systemPrompt,
      messages,
      temperature: 0.2,
      maxOutputTokens: 600,
    })

    return Response.json({
      reply: response.text,
      provider: "grok",
      model: GROQ_MODEL,
    })
  } catch (error) {
    console.error("[AYMA Assistant] Request failed:", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    const normalized = message.toLowerCase()

    // Retry logic for unsupported content (likely image issues)
    if (normalized.includes("unsupported content") || normalized.includes("content fields")) {
      try {
        console.log("[AYMA Assistant] Retrying without images...")
        // Filter messages to keep only text content
        const textOnlyMessages = (await request.clone().json() as Payload).messages?.map(m => ({
          role: m.role,
          content: typeof m.content === 'string' ? m.content : '' // Simplistic text extraction
        })).filter(m => m.content)

        if (textOnlyMessages && textOnlyMessages.length > 0) {
          const response = await generateText({
            model: groqClient!(GROQ_MODEL),
            system: "You are in fallback mode. The user's image could not be processed. Apologize briefly and answer based on the text only.",
            messages: sanitiseMessages(textOnlyMessages),
            temperature: 0.2,
            maxOutputTokens: 600,
          })
          return Response.json({ reply: response.text, provider: "grok", model: GROQ_MODEL })
        }
      } catch (retryError) {
        console.error("[AYMA Assistant] Retry failed:", retryError)
      }

      const friendly =
        "تعذر على المساعد فهم هذا الطلب بالصيغة الحالية (قد تكون الصورة غير مدعومة). أعد صياغة سؤالك كنص واضح، ثم حاول مرة أخرى."
      return Response.json({ reply: friendly, provider: "grok", model: GROQ_MODEL }, { status: 200 })
    }

    return Response.json({ error: message }, { status: 500 })
  }
}

export async function GET() {
  if (!groqClient || !GROQ_API_KEY) {
    return Response.json({ available: false, reason: "missing_api_key" }, { status: 503 })
  }

  return Response.json({
    available: true,
    provider: "grok",
    model: GROQ_MODEL,
  })
}
