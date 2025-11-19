export const runtime = "nodejs"

import { type CoreMessage, generateText } from "ai"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"
import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"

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

const GOOGLE_PROVIDER_ID = "google"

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

  let generatedAt: string | null = null
  if (plant.generatedAt && Number.isFinite(Date.parse(plant.generatedAt))) {
    try {
      generatedAt = new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(plant.generatedAt))
    } catch {
      try {
        generatedAt = new Intl.DateTimeFormat("en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(plant.generatedAt))
      } catch {
        generatedAt = plant.generatedAt
      }
    }
  }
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

    const [{ data: fields }, { data: soil }] = await Promise.all([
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
              return `- الحقل ${index + 1}: ${row.name ?? "بدون اسم"} (${row.crop_type ?? "—"}) • NDVI ${
                ndvi != null ? nf.format(ndvi) : "—"
              } • رطوبة ${moisture != null ? `${moisture}%` : "—"} • إنتاجية ${
                yieldEstimate != null ? `${yieldEstimate}%` : "—"
              }${stamp ? ` • آخر تحديث ${stamp}` : ""}`
            }
            return `- Field ${index + 1}: ${row.name ?? "Unnamed"} (${row.crop_type ?? "—"}) • NDVI ${
              ndvi != null ? nf.format(ndvi) : "—"
            } • Moisture ${moisture != null ? `${moisture}%` : "—"} • Yield ${
              yieldEstimate != null ? `${yieldEstimate}%` : "—"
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
    return sections.length > 0 ? sections.join("\n") : ""
  } catch (error) {
    console.warn("[AYMA Assistant] Telemetry context unavailable:", error)
    return ""
  }
}

export async function POST(request: Request) {
  try {
    let active
    try {
      active = aiProviderRegistry.useProvider(GOOGLE_PROVIDER_ID)
    } catch (forceError) {
      console.warn("[AYMA Assistant] Google provider unavailable, falling back to active provider:", forceError)
      active = aiProviderRegistry.getActiveModel()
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
      model: active.model,
      system: systemPrompt,
      messages,
      temperature: 0.2,
      maxOutputTokens: 600,
    })

    const res = Response.json({
      reply: response.text,
      provider: active.provider.id,
      model: active.provider.modelId,
    })
    return addProviderHeaders(res, active.provider)
  } catch (error) {
    console.error("[AYMA Assistant] Request failed:", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    const normalized = message.toLowerCase()

    if (normalized.includes("unsupported content") || normalized.includes("content fields")) {
      const friendly =
        "تعذر على المساعد فهم هذا الطلب بالصيغة الحالية. أعد صياغة سؤالك كنص واضح بدون مرفقات أو تنسيقات خاصة، ثم حاول مرة أخرى."
      return Response.json({ reply: friendly, provider: "grok", model: GROQ_MODEL }, { status: 200 })
    }

    return Response.json({ error: message }, { status: 500 })
  }
}

export async function GET() {
  try {
    const providers = aiProviderRegistry.getAvailableProviders()
    const googleProvider = providers.find((provider) => provider.id === GOOGLE_PROVIDER_ID)
    if (!googleProvider) {
      return Response.json({ available: false, reason: "google_provider_unavailable" }, { status: 503 })
    }
    return Response.json({
      available: true,
      provider: googleProvider.id,
      model: googleProvider.modelId,
    })
  } catch (error) {
    return Response.json({ available: false, reason: error instanceof Error ? error.message : "unknown" }, { status: 500 })
  }
}
