import { streamText } from "ai"

import { createClient } from "@/lib/supabase/server"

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
}

const SENSOR_LABELS: Record<
  string,
  { ar: string; en: string; unit?: string }
> = {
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

function formatSensorSnapshot(
  snapshot: Record<string, unknown> | null | undefined,
  language: string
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
    const unit = label.unit ? (language === "ar" ? ` ${label.unit}` : ` ${label.unit}`) : ""
    parts.push(`${localizedLabel}: ${formattedValue}${unit}`)
  })

  if (parts.length === 0) {
    return null
  }

  return parts.join(language === "ar" ? "، " : ", ")
}

function buildFieldSummaries(
  fields: Array<{ id: string; name: string; name_ar?: string | null; irrigation_type?: string | null }>,
  irrigationByField: Map<
    string,
    {
      status?: string | null
      sensor_data?: Record<string, unknown> | null
      flow_rate?: number | null
      pressure?: number | null
    }
  >,
  ndviMetrics: Map<string, { average?: number; latestDate?: string }>,
  language: string
): string {
  const languageIsArabic = language === "ar"
  const lines: string[] = []

  fields.forEach((field) => {
    const irrigation = irrigationByField.get(field.id)
    const ndvi = ndviMetrics.get(field.id)

    const irrigationStatus = irrigation?.status
      ? languageIsArabic
        ? IRRIGATION_STATUS_LABELS[irrigation.status ?? ""]?.ar ?? irrigation.status
        : IRRIGATION_STATUS_LABELS[irrigation.status ?? ""]?.en ?? irrigation.status
      : undefined

    const sensorSnapshot =
      irrigation?.sensor_data ??
      (irrigation?.flow_rate || irrigation?.pressure
        ? {
            ...(irrigation?.flow_rate ? { flow_rate: irrigation.flow_rate } : {}),
            ...(irrigation?.pressure ? { pressure: irrigation.pressure } : {}),
          }
        : null)

    const sensorText = formatSensorSnapshot(sensorSnapshot, language)

    const fieldLabel = languageIsArabic && field.name_ar ? field.name_ar : field.name

    const ndviText =
      ndvi?.average != null
        ? languageIsArabic
          ? `متوسط NDVI: ${ndvi.average.toFixed(2)}${
              ndvi.latestDate ? ` (آخر تحديث ${ndvi.latestDate})` : ""
            }`
          : `Average NDVI: ${ndvi.average.toFixed(2)}${
              ndvi.latestDate ? ` (latest ${ndvi.latestDate})` : ""
            }`
        : null

    const irrigationText = irrigationStatus
      ? languageIsArabic
        ? `حالة الري: ${irrigationStatus}`
        : `Irrigation status: ${irrigationStatus}`
      : null

    const sensorLine = sensorText
      ? languageIsArabic
        ? `قياسات المستشعرات: ${sensorText}`
        : `Sensor readings: ${sensorText}`
      : null

    const detailParts = [irrigationText, ndviText, sensorLine].filter(Boolean)

    if (detailParts.length > 0) {
      lines.push(`${fieldLabel}: ${detailParts.join(languageIsArabic ? " | " : " | ")}`)
    } else {
      const fallback = languageIsArabic ? "لا توجد بيانات حيوية متاحة حالياً" : "No telemetry data available currently"
      lines.push(`${fieldLabel}: ${fallback}`)
    }
  })

  if (lines.length === 0) {
    return ""
  }

  const heading = languageIsArabic ? "ملخص الحقول" : "Fields summary"
  const bulletPrefix = languageIsArabic ? "-" : "-"

  return `${heading}:
${lines.map((line) => `${bulletPrefix} ${line}`).join("\n")}`
}

function buildKnowledgeSummary(
  articles: KnowledgeArticle[],
  language: string
): string {
  if (!articles.length) {
    return ""
  }

  const heading = language === "ar" ? "مقالات مقترحة" : "Recommended knowledge base articles"

  const lines = articles.map((article) => {
    const title = article.title
    const summary = article.summary ? (language === "ar" ? article.summary : article.summary) : null

    return summary ? `${title}: ${summary}` : title
  })

  return `${heading}:
${lines.map((line) => `• ${line}`).join("\n")}`
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as AssistantRequestBody
    const messages = ensureMessages(payload.messages)
    const language = payload.language === "ar" ? "ar" : "en"
    const contextFilter = payload.contextFilter ?? {}

    const supabase = await createClient()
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

    const fieldsQuery = supabase
      .from("fields")
      .select("id,name,name_ar,irrigation_type,status")
      .eq("status", "active")

    if (contextFilter.fieldId) {
      fieldsQuery.eq("id", contextFilter.fieldId)
    }

    const { data: fields, error: fieldsError } = await fieldsQuery

    if (fieldsError) {
      console.error("[ai-assistant] Failed to load fields", fieldsError)
      return Response.json(
        { error: "Unable to load field information at the moment." },
        { status: 500 }
      )
    }

    if (!fields || fields.length === 0) {
      return Response.json(
        { error: "No active fields available for the requested context." },
        { status: 404 }
      )
    }

    const fieldIds = fields.map((field) => field.id)

    const irrigationByField = new Map<
      string,
      {
        status?: string | null
        sensor_data?: Record<string, unknown> | null
        flow_rate?: number | null
        pressure?: number | null
      }
    >()

    const ndviMetrics = new Map<string, { average?: number; latestDate?: string }>()

    if (fieldIds.length > 0) {
      const [irrigationResult, cropMonitoringResult] = await Promise.all([
        supabase
          .from("irrigation_systems")
          .select("field_id,status,updated_at,sensor_data,flow_rate,pressure")
          .in("field_id", fieldIds)
          .order("updated_at", { ascending: false }),
        supabase
          .from("crop_monitoring")
          .select("field_id,ndvi_value,monitoring_date")
          .in("field_id", fieldIds)
          .order("monitoring_date", { ascending: false }),
      ])

      if (irrigationResult.error) {
        console.error("[ai-assistant] Failed to load irrigation data", irrigationResult.error)
      } else if (irrigationResult.data) {
        irrigationResult.data.forEach((entry) => {
          const existing = irrigationByField.get(entry.field_id)
          if (!existing) {
            irrigationByField.set(entry.field_id, {
              status: entry.status,
              sensor_data: entry.sensor_data,
              flow_rate: entry.flow_rate,
              pressure: entry.pressure,
            })
            return
          }

          // Prefer the record that has sensor data or a defined status
          if (!existing.sensor_data && entry.sensor_data) {
            irrigationByField.set(entry.field_id, {
              status: entry.status ?? existing.status,
              sensor_data: entry.sensor_data,
              flow_rate: entry.flow_rate,
              pressure: entry.pressure,
            })
          }
        })
      }

      if (cropMonitoringResult.error) {
        console.error("[ai-assistant] Failed to load crop monitoring data", cropMonitoringResult.error)
      } else if (cropMonitoringResult.data) {
        const ndviAccumulator = new Map<string, { sum: number; count: number; latestDate?: string }>()
        cropMonitoringResult.data.forEach((record) => {
          if (record.ndvi_value == null) {
            return
          }

          const existing = ndviAccumulator.get(record.field_id) ?? {
            sum: 0,
            count: 0,
            latestDate: undefined,
          }
          existing.sum += Number(record.ndvi_value)
          existing.count += 1

          const recordDate = record.monitoring_date ? new Date(record.monitoring_date) : null
          const existingDate = existing.latestDate ? new Date(existing.latestDate) : null
          if (recordDate && (!existingDate || recordDate > existingDate)) {
            existing.latestDate = record.monitoring_date ?? undefined
          }

          ndviAccumulator.set(record.field_id, existing)
        })

        ndviAccumulator.forEach((value, key) => {
          ndviMetrics.set(key, {
            average: value.count > 0 ? value.sum / value.count : undefined,
            latestDate: value.latestDate,
          })
        })
      }
    }

    const notificationsQuery = supabase
      .from("notifications")
      .select("id,title,message,type,category,created_at")
      .eq("user_id", userData.user.id)
      .order("created_at", { ascending: false })
      .limit(1)

    if (contextFilter.topic) {
      notificationsQuery.eq("category", contextFilter.topic)
    }

    const [{ data: notifications, error: notificationsError }, knowledgeResult] = await Promise.all([
      notificationsQuery,
      (async () => {
        try {
          const query = supabase
            .from("knowledge_articles")
            .select("id,title,summary,topic,language,priority,published_at")
            .limit(5)

          if (contextFilter.topic) {
            query.eq("topic", contextFilter.topic)
          }

          if (language === "ar") {
            query.eq("language", "ar")
          }

          const result = await query.order("priority", { ascending: false }).order("published_at", { ascending: false })
          return result
        } catch (error) {
          console.error("[ai-assistant] Knowledge article query failed", error)
          return { data: null, error }
        }
      })(),
    ])

    if (notificationsError) {
      console.error("[ai-assistant] Failed to load notifications", notificationsError)
    }

    if (knowledgeResult?.error) {
      console.error("[ai-assistant] Failed to load knowledge articles", knowledgeResult.error)
    }

    const knowledgeArticles: KnowledgeArticle[] = Array.isArray(knowledgeResult?.data)
      ? knowledgeResult.data.map((article: any) => ({
          id: article.id,
          title: article.title,
          summary: article.summary ?? article.description ?? null,
          topic: article.topic ?? null,
        }))
      : []

    const fieldsSummaryText = buildFieldSummaries(fields, irrigationByField, ndviMetrics, language)
    const knowledgeSummaryText = buildKnowledgeSummary(knowledgeArticles, language)

    const lastNotification = notifications?.[0]

    const lastAlertText = lastNotification
      ? language === "ar"
        ? `آخر تنبيه (${lastNotification.category ?? ""}): ${lastNotification.title} - ${lastNotification.message}`
        : `Last alert (${lastNotification.category ?? ""}): ${lastNotification.title} - ${lastNotification.message}`
      : ""

    const contextBlocks = [fieldsSummaryText, lastAlertText, knowledgeSummaryText].filter((block) => block && block.trim().length > 0)

    if (contextBlocks.length === 0) {
      return Response.json(
        { error: "No contextual data available for the assistant." },
        { status: 404 }
      )
    }

    const contextualSummary = contextBlocks.join("\n\n")

    console.info("[ai-assistant] Context summary", contextualSummary)

    const systemPrompt =
      language === "ar"
        ? `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية ومفصلة للمزارعين حول:
- زراعة المحاصيل المختلفة (القمح، الذرة، القطن، الأرز، الخضروات، الفواكه)
- إدارة التربة والأسمدة
- أنظمة الري والمياه
- مكافحة الآفات والأمراض
- الطقس وتأثيره على المحاصيل
- أفضل الممارسات الزراعية في المناخ المصري

استخدم المعلومات السياقية التالية لدعم إجابتك:
${contextualSummary}

قدم إجابات واضحة ومفيدة باللغة العربية الفصحى البسيطة.`
        : `You are an intelligent agricultural assistant specializing in Egyptian farming. You provide practical and detailed advice to farmers about:
- Growing different crops (wheat, corn, cotton, rice, vegetables, fruits)
- Soil management and fertilizers
- Irrigation systems and water management
- Pest and disease control
- Weather and its impact on crops
- Best agricultural practices in the Egyptian climate

Use the following contextual information to inform your answer:
${contextualSummary}

Provide clear and helpful answers in English.`

    const contextualMessages: ChatMessage[] = messages

    const result = await streamText({
      model: "groq/llama-3.3-70b-versatile",
      system: systemPrompt,
      messages: contextualMessages,
      temperature: 0.7,
      maxTokens: 1000,
    })

    return result.toDataStreamResponse()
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
