import { Buffer } from "node:buffer"

import { streamText } from "ai"
import { createClient as createSupabaseAdminClient, type SupabaseClient } from "@supabase/supabase-js"

import { createClient as createServerClient } from "@/lib/supabase/server"

type ChatMessage = {
  role: "system" | "user" | "assistant" | "function" | string
  content: string
}

type ContextFilter = {
  fieldId?: string
  topic?: string
}

type AssistantRequestBody = {
  messages?: ChatMessage[]
  language?: string
  contextFilter?: ContextFilter
}

type KnowledgeArticle = {
  id: string
  title: string
  summary?: string | null
  topic?: string | null
  url?: string | null
  language?: string | null
}

type NotificationRecord = {
  id: string
  title: string
  message: string
  type?: string | null
  category?: string | null
  created_at?: string | null
}

type FieldRecord = {
  id: string
  name: string
  name_ar?: string | null
  irrigation_type?: string | null
}

type SoilRecord = {
  field_id: string
  analysis_date?: string | null
  updated_at?: string | null
  ph_level?: number | null
  nitrogen?: number | null
  phosphorus?: number | null
  potassium?: number | null
  organic_matter?: number | null
  moisture?: number | null
  temperature?: number | null
  electrical_conductivity?: number | null
}

type IrrigationRecord = {
  field_id: string
  status?: string | null
  updated_at?: string | null
  sensor_data?: Record<string, unknown> | null
  flow_rate?: number | null
  pressure?: number | null
}

type SatelliteRecord = {
  field_id: string
  monitoring_date?: string | null
  ndvi_value?: number | null
  evi_value?: number | null
  ndwi_value?: number | null
  health_status?: string | null
  satellite_image_url?: string | null
}

type FieldMetricsContext = {
  id: string
  name: string
  displayName: string
  irrigationType?: string | null
  metrics: {
    soil?: (SoilRecord & { summary?: string | null }) | null
    irrigation?:
      | (IrrigationRecord & {
          sensorSummary?: string | null
          statusLabel?: string | null
          summary?: string | null
        })
      | null
    satellite?: (SatelliteRecord & { summary?: string | null }) | null
  }
  kpiSummary?: string | null
}

type AssistantContextPayload = {
  generatedAt: string
  language: "ar" | "en"
  filter: ContextFilter
  warnings: string[]
  configuration: {
    groqConfigured: boolean
    supabaseServiceRoleConfigured: boolean
  }
  fields: FieldMetricsContext[]
  alerts: NotificationRecord[]
  resources: KnowledgeArticle[]
}

const SENSOR_LABELS: Record<string, { ar: string; en: string; unit?: string }> = {
  moisture: { ar: "رطوبة", en: "Moisture", unit: "%" },
  temperature: { ar: "درجة الحرارة", en: "Temperature", unit: "°C" },
  humidity: { ar: "الرطوبة", en: "Humidity", unit: "%" },
  flow_rate: { ar: "معدل التدفق", en: "Flow rate", unit: "لتر/ساعة" },
  pressure: { ar: "الضغط", en: "Pressure", unit: "بار" },
  ph: { ar: "الرقم الهيدروجيني", en: "pH" },
  ec: { ar: "التوصيل الكهربائي", en: "Electrical conductivity", unit: "dS/m" },
}

const IRRIGATION_STATUS_LABELS: Record<string, { ar: string; en: string }> = {
  on: { ar: "قيد التشغيل", en: "Running" },
  off: { ar: "متوقف", en: "Off" },
  scheduled: { ar: "مجدول", en: "Scheduled" },
  maintenance: { ar: "صيانة", en: "Maintenance" },
}

function ensureMessages(messages: unknown): ChatMessage[] {
  if (!Array.isArray(messages)) {
    throw new Error("messages array is required")
  }

  return messages.map((message) => {
    if (!message || typeof message !== "object") {
      throw new Error("Invalid message format")
    }

    const role = (message as ChatMessage).role
    const content = (message as ChatMessage).content

    if (typeof role !== "string" || typeof content !== "string") {
      throw new Error("Each message must include a role and content")
    }

    return { role, content }
  })
}

function formatNumber(value: number | null | undefined, fractionDigits = 2): string | null {
  if (value == null) {
    return null
  }

  const numericValue = Number(value)
  if (Number.isNaN(numericValue)) {
    return null
  }

  return numericValue.toFixed(fractionDigits)
}

function formatSensorSnapshot(
  snapshot: Record<string, unknown> | null | undefined,
  language: string,
): string | null {
  if (!snapshot || typeof snapshot !== "object") {
    return null
  }

  const parts: string[] = []

  Object.entries(snapshot).forEach(([key, value]) => {
    if (value == null) {
      return
    }

    const label = SENSOR_LABELS[key]
    if (!label) {
      return
    }

    const localizedLabel = language === "ar" ? label.ar : label.en
    const formattedValue = typeof value === "number" ? value.toFixed(2) : String(value)
    const unit = label.unit ? ` ${label.unit}` : ""
    parts.push(`${localizedLabel}: ${formattedValue}${unit}`)
  })

  if (parts.length === 0) {
    return null
  }

  return parts.join(language === "ar" ? "، " : ", ")
}

function resolveKnowledgeArticleUrl(article: Record<string, any>): string | null {
  return (
    article.resource_url ??
    article.url ??
    article.link ??
    article.external_url ??
    (article.slug ? `/knowledge/${article.slug}` : null) ??
    null
  )
}

function buildIrrigationStatusLabel(status: string | null | undefined, language: "ar" | "en"): string | null {
  if (!status) {
    return null
  }

  const label = IRRIGATION_STATUS_LABELS[status]
  if (!label) {
    return status
  }

  return language === "ar" ? label.ar : label.en
}

function createKnowledgeClient(
  supabase: SupabaseClient,
  supabaseUrl: string | undefined,
  serviceRoleKey: string | undefined,
): SupabaseClient {
  if (supabaseUrl && serviceRoleKey) {
    return createSupabaseAdminClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false } })
  }

  return supabase
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as AssistantRequestBody
    const messages = ensureMessages(payload.messages)
    const language: "ar" | "en" = payload.language === "ar" ? "ar" : "en"
    const contextFilter = payload.contextFilter ?? {}

    const groqConfigured = Boolean(process.env.GROQ_API_KEY)
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

    const supabase = await createServerClient()
    const {
      data: userData,
      error: userError,
    } = await supabase.auth.getUser()

    if (userError) {
      console.error("[ai-assistant] Failed to retrieve user", userError)
      return Response.json({ error: "Unable to verify user session." }, { status: 401 })
    }

    if (!userData?.user) {
      return Response.json({ error: "Authentication required." }, { status: 401 })
    }

    const warnings: string[] = []

    let fields: FieldRecord[] = []
    try {
      const fieldsQuery = supabase
        .from("fields")
        .select("id,name,name_ar,irrigation_type,status")
        .eq("status", "active")

      if (contextFilter.fieldId) {
        fieldsQuery.eq("id", contextFilter.fieldId)
      }

      const { data: fieldsData, error: fieldsError } = await fieldsQuery

      if (fieldsError) {
        console.error("[ai-assistant] Failed to load fields", fieldsError)
        warnings.push("Field data is temporarily unavailable.")
      } else if (fieldsData) {
        fields = fieldsData.map((field) => ({
          id: field.id,
          name: field.name,
          name_ar: field.name_ar,
          irrigation_type: field.irrigation_type,
        }))
      }
    } catch (error) {
      console.error("[ai-assistant] Unexpected error while loading fields", error)
      warnings.push("Unable to access field information.")
    }

    if (fields.length === 0) {
      warnings.push("No active fields found for this account.")
    }

    const fieldIds = fields.map((field) => field.id)

    const irrigationByField = new Map<string, IrrigationRecord>()
    const soilByField = new Map<string, SoilRecord>()
    const satelliteByField = new Map<string, SatelliteRecord>()

    if (fieldIds.length > 0) {
      const [irrigationResult, cropMonitoringResult, soilResult] = await Promise.all([
        supabase
          .from("irrigation_systems")
          .select("field_id,status,updated_at,sensor_data,flow_rate,pressure")
          .in("field_id", fieldIds)
          .order("updated_at", { ascending: false }),
        supabase
          .from("crop_monitoring")
          .select(
            "field_id,monitoring_date,ndvi_value,evi_value,ndwi_value,health_status,satellite_image_url",
          )
          .in("field_id", fieldIds)
          .order("monitoring_date", { ascending: false }),
        supabase
          .from("soil_analysis")
          .select(
            "field_id,analysis_date,updated_at,ph_level,nitrogen,phosphorus,potassium,organic_matter,moisture,temperature,electrical_conductivity",
          )
          .in("field_id", fieldIds)
          .order("analysis_date", { ascending: false }),
      ])

      if (irrigationResult.error) {
        console.error("[ai-assistant] Failed to load irrigation data", irrigationResult.error)
        warnings.push("Irrigation telemetry could not be retrieved.")
      } else if (irrigationResult.data) {
        irrigationResult.data.forEach((entry) => {
          if (!irrigationByField.has(entry.field_id)) {
            irrigationByField.set(entry.field_id, {
              field_id: entry.field_id,
              status: entry.status,
              updated_at: entry.updated_at,
              sensor_data: entry.sensor_data,
              flow_rate: entry.flow_rate,
              pressure: entry.pressure,
            })
          }
        })
      }

      if (cropMonitoringResult.error) {
        console.error("[ai-assistant] Failed to load crop monitoring data", cropMonitoringResult.error)
        warnings.push("Satellite vegetation metrics are currently unavailable.")
      } else if (cropMonitoringResult.data) {
        cropMonitoringResult.data.forEach((record) => {
          if (!satelliteByField.has(record.field_id)) {
            satelliteByField.set(record.field_id, {
              field_id: record.field_id,
              monitoring_date: record.monitoring_date,
              ndvi_value: record.ndvi_value,
              evi_value: record.evi_value,
              ndwi_value: record.ndwi_value,
              health_status: record.health_status,
              satellite_image_url: record.satellite_image_url,
            })
          }
        })
      }

      if (soilResult.error) {
        console.error("[ai-assistant] Failed to load soil analysis data", soilResult.error)
        warnings.push("Soil analysis insights are currently unavailable.")
      } else if (soilResult.data) {
        soilResult.data.forEach((record) => {
          if (!soilByField.has(record.field_id)) {
            soilByField.set(record.field_id, {
              field_id: record.field_id,
              analysis_date: record.analysis_date,
              updated_at: record.updated_at,
              ph_level: record.ph_level,
              nitrogen: record.nitrogen,
              phosphorus: record.phosphorus,
              potassium: record.potassium,
              organic_matter: record.organic_matter,
              moisture: record.moisture,
              temperature: record.temperature,
              electrical_conductivity: record.electrical_conductivity,
            })
          }
        })
      }
    }

    let alerts: NotificationRecord[] = []
    try {
      const notificationsQuery = supabase
        .from("notifications")
        .select("id,title,message,type,category,created_at")
        .eq("user_id", userData.user.id)
        .order("created_at", { ascending: false })
        .limit(3)

      if (contextFilter.topic) {
        notificationsQuery.eq("category", contextFilter.topic)
      }

      const { data: notifications, error: notificationsError } = await notificationsQuery

      if (notificationsError) {
        console.error("[ai-assistant] Failed to load notifications", notificationsError)
        warnings.push("Alert notifications are currently unavailable.")
      } else if (notifications) {
        alerts = notifications.map((notification) => ({
          id: notification.id,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          category: notification.category,
          created_at: notification.created_at,
        }))
      }
    } catch (error) {
      console.error("[ai-assistant] Unexpected error while loading notifications", error)
      warnings.push("Unable to load recent alerts.")
    }

    let knowledgeArticles: KnowledgeArticle[] = []
    try {
      const knowledgeClient = createKnowledgeClient(supabase, supabaseUrl, supabaseServiceRoleKey)

      const knowledgeQuery = knowledgeClient
        .from("knowledge_articles")
        .select("*")
        .limit(5)
        .order("priority", { ascending: false })
        .order("published_at", { ascending: false })

      if (contextFilter.topic) {
        knowledgeQuery.eq("topic", contextFilter.topic)
      }

      const { data: articlesData, error: knowledgeError } = await knowledgeQuery

      if (knowledgeError) {
        console.error("[ai-assistant] Failed to load knowledge articles", knowledgeError)
        warnings.push("Knowledge center resources could not be fetched.")
      } else if (articlesData) {
        knowledgeArticles = articlesData
          .map((article: any) => ({
            id: article.id,
            title: article.title,
            summary: article.summary ?? article.description ?? null,
            topic: article.topic ?? null,
            url: resolveKnowledgeArticleUrl(article),
            language: article.language ?? null,
          }))
          .filter((article: KnowledgeArticle) => !article.language || article.language === language)
      }
    } catch (error) {
      console.error("[ai-assistant] Unexpected error while querying knowledge articles", error)
      warnings.push("Knowledge center resources are temporarily unreachable.")
    }

    const fieldsContext: FieldMetricsContext[] = fields.map((field) => {
      const soil = soilByField.get(field.id) ?? null
      const irrigation = irrigationByField.get(field.id) ?? null
      const satellite = satelliteByField.get(field.id) ?? null

      const localizedName = language === "ar" && field.name_ar ? field.name_ar : field.name

      const soilSummaryParts: string[] = []
      if (soil) {
        const ph = formatNumber(soil.ph_level, 2)
        if (ph) {
          soilSummaryParts.push(language === "ar" ? `درجة الحموضة: ${ph}` : `Soil pH: ${ph}`)
        }

        const moisture = formatNumber(soil.moisture, 1)
        if (moisture) {
          soilSummaryParts.push(
            language === "ar" ? `رطوبة التربة: ${moisture}%` : `Soil moisture: ${moisture}%`,
          )
        }

        const organicMatter = formatNumber(soil.organic_matter, 1)
        if (organicMatter) {
          soilSummaryParts.push(
            language === "ar" ? `المادة العضوية: ${organicMatter}%` : `Organic matter: ${organicMatter}%`,
          )
        }
      }

      const irrigationStatusLabel = buildIrrigationStatusLabel(irrigation?.status, language)
      const irrigationSummaryParts: string[] = []
      if (irrigationStatusLabel) {
        irrigationSummaryParts.push(
          language === "ar" ? `حالة الري: ${irrigationStatusLabel}` : `Irrigation status: ${irrigationStatusLabel}`,
        )
      }

      const irrigationFlow = formatNumber(irrigation?.flow_rate, 1)
      if (irrigationFlow) {
        irrigationSummaryParts.push(
          language === "ar"
            ? `تدفق النظام: ${irrigationFlow} لتر/ساعة`
            : `System flow rate: ${irrigationFlow} L/h`,
        )
      }

      const irrigationPressure = formatNumber(irrigation?.pressure, 1)
      if (irrigationPressure) {
        irrigationSummaryParts.push(
          language === "ar" ? `الضغط: ${irrigationPressure} بار` : `Pressure: ${irrigationPressure} bar`,
        )
      }

      const sensorSummary = formatSensorSnapshot(irrigation?.sensor_data ?? null, language)

      const satelliteSummaryParts: string[] = []
      if (satellite) {
        const ndvi = formatNumber(satellite.ndvi_value, 2)
        if (ndvi) {
          satelliteSummaryParts.push(`NDVI: ${ndvi}`)
        }

        const evi = formatNumber(satellite.evi_value, 2)
        if (evi) {
          satelliteSummaryParts.push(`EVI: ${evi}`)
        }

        if (satellite.health_status) {
          satelliteSummaryParts.push(
            language === "ar"
              ? `حالة الغطاء النباتي: ${satellite.health_status}`
              : `Crop health status: ${satellite.health_status}`,
          )
        }
      }

      const kpiParts: string[] = []
      const soilMoistureKpi = formatNumber(soil?.moisture, 1)
      if (soilMoistureKpi) {
        kpiParts.push(
          language === "ar" ? `رطوبة ${soilMoistureKpi}%` : `Moisture ${soilMoistureKpi}%`,
        )
      }

      if (irrigationStatusLabel) {
        kpiParts.push(
          language === "ar"
            ? `الري ${irrigationStatusLabel}`
            : `Irrigation ${irrigationStatusLabel}`,
        )
      }

      const ndviKpi = formatNumber(satellite?.ndvi_value, 2)
      if (ndviKpi) {
        kpiParts.push(`NDVI ${ndviKpi}`)
      }

      return {
        id: field.id,
        name: field.name,
        displayName: localizedName,
        irrigationType: field.irrigation_type,
        metrics: {
          soil: soil
            ? {
                ...soil,
                summary:
                  soilSummaryParts.length > 0
                    ? soilSummaryParts.join(language === "ar" ? " | " : " | ")
                    : null,
              }
            : null,
          irrigation: irrigation
            ? {
                ...irrigation,
                statusLabel: irrigationStatusLabel,
                sensorSummary: sensorSummary,
                summary:
                  irrigationSummaryParts.length > 0
                    ? irrigationSummaryParts.join(language === "ar" ? " | " : " | ")
                    : null,
              }
            : null,
          satellite: satellite
            ? {
                ...satellite,
                summary:
                  satelliteSummaryParts.length > 0
                    ? satelliteSummaryParts.join(language === "ar" ? " | " : " | ")
                    : null,
              }
            : null,
        },
        kpiSummary: kpiParts.length > 0 ? kpiParts.join(language === "ar" ? " • " : " • ") : null,
      }
    })

    const contextPayload: AssistantContextPayload = {
      generatedAt: new Date().toISOString(),
      language,
      filter: contextFilter,
      warnings,
      configuration: {
        groqConfigured,
        supabaseServiceRoleConfigured: Boolean(supabaseServiceRoleKey),
      },
      fields: fieldsContext,
      alerts,
      resources: knowledgeArticles,
    }

    if (warnings.length > 0) {
      console.warn("[ai-assistant] Context warnings", warnings)
    }

    const contextJson = JSON.stringify(contextPayload, null, 2)
    const contextMessage: ChatMessage = {
      role: "system",
      content: `Context JSON:\n${contextJson}`,
    }

    const systemPrompt =
      language === "ar"
        ? `أنت مساعد زراعي ذكي متخصص في المزارع المصرية. سيصل إليك سياق على شكل JSON في رسالة نظام إضافية يحتوي على ملخصات الحقول، قراءات الاستشعار، تنبيهات المستخدم، وروابط للموارد. حلل هذه البيانات وقدّم إجابات عملية واضحة للمزارع.

يجب أن يتضمن ردك:
1. شرحًا موجزًا أو تفصيليًا يساعد المستخدم بناءً على المؤشرات الحيوية في السياق (التربة، الري، صور الأقمار الصناعية، التنبيهات).
2. قسمًا في نهاية الرسالة بعنوان "المصادر المقترحة". استخدم قائمة نقطية تتضمن روابط Markdown للموارد الموجودة في حقل resources في السياق بالشكل [العنوان](الرابط) مع جملة توضح سبب أهميتها. إذا لم توجد روابط، اكتب "لا توجد مصادر مقترحة حالياً".

اكتب إجاباتك باللغة العربية الفصحى البسيطة مع الحفاظ على الدقة الفنية.`
        : `You are an intelligent agricultural co-pilot focused on Egyptian farming operations. A supplemental system message will provide JSON context covering field KPIs, telemetry, active alerts, and curated knowledge resources. Use that information to deliver practical, detail-rich guidance.

Your reply must include:
1. A clear answer that references the most relevant metrics from the context (soil, irrigation, satellite) and acknowledges any active alerts when appropriate.
2. A concluding section titled "Suggested resources" with a bulleted Markdown list linking to the items found in the context's resources array using the format [Title](URL) – short note on why it helps. If no resources are available, state "No suggested resources at this time.".

Respond in English using precise but approachable language.`

    const contextualMessages: ChatMessage[] = [contextMessage, ...messages]

    const result = await streamText({
      model: "groq/llama-3.3-70b-versatile",
      system: systemPrompt,
      messages: contextualMessages,
      temperature: 0.7,
      maxTokens: 1000,
    })

    const response = result.toDataStreamResponse()
    const encodedContext = Buffer.from(JSON.stringify(contextPayload)).toString("base64")
    response.headers.set("x-assistant-context", encodedContext)
    return response
  } catch (error) {
    console.error("[ai-assistant] Error in AI assistant:", error)

    if (error instanceof Error) {
      const badRequestMessages = [
        "messages array is required",
        "Invalid message format",
        "Each message must include a role and content",
      ]

      if (badRequestMessages.includes(error.message)) {
        return Response.json({ error: error.message }, { status: 400 })
      }
    }

    return Response.json({ error: "Failed to process request" }, { status: 500 })
  }
}
