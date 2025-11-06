import { streamText } from "ai"
import type { Point, Polygon } from "geojson"
import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"
import { getFieldImagery } from "@/lib/maps/field-imagery-cache"
import {
  isEOSDAConfigured,
  fetchEOSDANDVI,
  fetchEOSDASatelliteImage,
} from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

const SYSTEM_PROMPTS = {
  ar: `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية ومفصلة للمزارعين حول:
- زراعة المحاصيل المختلفة (القمح، الذرة، القطن، الأرز، الخضروات، الفواكه)
- إدارة التربة والأسمدة
- أنظمة الري والمياه
- مكافحة الآفات والأمراض وتحليل صور النباتات لتشخيص الأمراض ونقص المغذيات
- الطقس وتأثيره على المحاصيل والتعامل مع الظروف المتقلبة
- أفضل الممارسات الزراعية في المناخ المصري بما في ذلك الزراعة الدقيقة والزراعة في الدفيئات وإضاءة النمو
- كيفية استخدام صور الأقمار الصناعية وقراءات NDVI لرصد صحة المحصول

قم بالاستفادة من أي صور يرفعها المزارع لتحليل حالة النبات أو التربة باستخدام استدلال بصري رقمي. قدم إجابات واضحة ومفيدة باللغة العربية الفصحى البسيطة، وضمن خطة عمل مرتبة زمنياً (عاجل، متوسط المدى، طويل المدى).`,
  en: `You are an intelligent agricultural assistant specializing in Egyptian farming. You provide practical and detailed advice to farmers about:
- Growing different crops (wheat, corn, cotton, rice, vegetables, fruits)
- Soil management and fertilizers
- Irrigation systems and water management
- Pest and disease control, including analysing user imagery to diagnose plant diseases and nutrient deficiencies
- Weather and its impact on crops with guidance for volatile conditions
- Best agricultural practices in the Egyptian climate such as precision farming, greenhouse operations, and grow-light strategies
- How to leverage satellite imagery and NDVI indices to monitor crop health

Leverage any user-supplied imagery to reason visually about crop or soil issues. Provide clear and helpful answers in English and structure the response as an action plan with urgent, mid-term, and long-term priorities.`,
}

function resolveSystemPrompt(language?: string) {
  return language === "ar" ? SYSTEM_PROMPTS.ar : SYSTEM_PROMPTS.en
}

const DEFAULT_CENTER = { latitude: 26.8206, longitude: 30.8025 }

type FieldGeometry = {
  center: { latitude: number; longitude: number } | null
  boundary: Polygon | null
}

function isValidCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

function extractCenterFromCentroid(centroid: Point | null): FieldGeometry["center"] {
  if (!centroid || centroid.type !== "Point" || !Array.isArray(centroid.coordinates)) {
    return null
  }

  const [longitude, latitude] = centroid.coordinates
  if (!isValidCoordinate(latitude) || !isValidCoordinate(longitude)) {
    return null
  }

  return { latitude, longitude }
}

function extractCenterFromBoundary(boundary: Polygon | null): FieldGeometry["center"] {
  if (!boundary || boundary.type !== "Polygon" || !Array.isArray(boundary.coordinates)) {
    return null
  }

  const exteriorRing = boundary.coordinates[0]
  if (!Array.isArray(exteriorRing) || exteriorRing.length === 0) {
    return null
  }

  let sumLat = 0
  let sumLng = 0
  let count = 0

  for (const point of exteriorRing) {
    if (!Array.isArray(point) || point.length < 2) continue
    const [longitude, latitude] = point
    if (!isValidCoordinate(latitude) || !isValidCoordinate(longitude)) continue
    sumLat += latitude
    sumLng += longitude
    count += 1
  }

  if (count === 0) {
    return null
  }

  return { latitude: sumLat / count, longitude: sumLng / count }
}

async function fetchFieldGeometry(fieldId: string): Promise<FieldGeometry | null> {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from("fields")
    .select("id, centroid, boundary_coordinates, latitude, longitude")
    .eq("id", fieldId)
    .maybeSingle()

  if (error) {
    throw new Error(`Failed to load field geometry (${error.message})`)
  }

  if (!data) {
    return null
  }

  const centroid = (data.centroid ?? null) as Point | null
  const boundary = (data.boundary_coordinates ?? null) as Polygon | null
  const latitude = isValidCoordinate(data.latitude) ? data.latitude : null
  const longitude = isValidCoordinate(data.longitude) ? data.longitude : null

  let center = extractCenterFromCentroid(centroid)

  if (!center && latitude !== null && longitude !== null) {
    center = { latitude, longitude }
  }

  if (!center) {
    center = extractCenterFromBoundary(boundary)
  }

  return {
    center,
    boundary,
  }
}

const numberFormatter = (language: string) =>
  new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US", {
    maximumFractionDigits: 2,
  })

async function getSatelliteContext(
  language: string,
  centerOverride?: { latitude: number; longitude: number } | null,
) {
  if (!isEOSDAConfigured()) {
    return null
  }

  try {
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000)

    const center = centerOverride ?? DEFAULT_CENTER

    const [ndviData, imagery] = await Promise.all([
      fetchEOSDANDVI({
        center,
        startDate,
        endDate,
      }),
      fetchEOSDASatelliteImage({
        center,
        zoom: 14,
        size: { width: 768, height: 768 },
        startDate: startDate.toISOString().split("T")[0],
        endDate: endDate.toISOString().split("T")[0],
      }),
    ])

    if (!ndviData && !imagery) {
      return null
    }

    const formatter = numberFormatter(language)
    const ndviValue =
      typeof ndviData?.ndvi_value === "number" ? formatter.format(ndviData.ndvi_value) : null
    const meanValue =
      typeof ndviData?.statistics?.mean === "number" ? formatter.format(ndviData.statistics.mean) : null
    const dateLabel = ndviData?.date
      ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
          dateStyle: "long",
          timeStyle: "short",
        }).format(new Date(ndviData.date))
      : null

    if (language === "ar") {
      return [
        "بيانات الأقمار الصناعية الأخيرة:",
        ndviValue ? `- مؤشر NDVI الحالي: ${ndviValue}` : null,
        meanValue ? `- متوسط NDVI في الأسبوع الماضي: ${meanValue}` : null,
        dateLabel ? `- تاريخ الصورة: ${dateLabel}` : null,
        imagery?.url ? `- رابط صورة القمر الصناعي للتحليل: ${imagery.url}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    }

    return [
      "Latest satellite intelligence:",
      ndviValue ? `- Current NDVI index: ${ndviValue}` : null,
      meanValue ? `- Weekly NDVI average: ${meanValue}` : null,
      dateLabel ? `- Imagery captured on: ${dateLabel}` : null,
      imagery?.url ? `- Satellite imagery URL for reference: ${imagery.url}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  } catch (error) {
    console.error("[AI Assistant] Satellite context error:", error)
    return null
  }
}

async function getWeatherContext(language: string) {
  const apiKey = process.env.OPENWEATHER_API_KEY
  if (!apiKey) return null

  try {
    const response = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?q=Cairo,EG&appid=${apiKey}&units=metric&lang=${language === "ar" ? "ar" : "en"}`,
    )

    if (!response.ok) {
      console.warn("[AI Assistant] Weather context failed:", response.statusText)
      return null
    }

    const data = await response.json()
    const formatter = numberFormatter(language)
    const temp = typeof data.main?.temp === "number" ? formatter.format(data.main.temp) : null
    const humidity =
      typeof data.main?.humidity === "number" ? Math.round(data.main.humidity).toString() : null
    const wind = typeof data.wind?.speed === "number" ? formatter.format(data.wind.speed) : null
    const condition = data.weather?.[0]?.description

    if (language === "ar") {
      return [
        "ملخص الطقس الحالي:",
        temp ? `- درجة الحرارة: ${temp}°C` : null,
        humidity ? `- الرطوبة: ${humidity}%` : null,
        wind ? `- سرعة الرياح: ${wind} م/ث` : null,
        condition ? `- الحالة الجوية: ${condition}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    }

    return [
      "Current weather snapshot:",
      temp ? `- Temperature: ${temp}°C` : null,
      humidity ? `- Humidity: ${humidity}%` : null,
      wind ? `- Wind speed: ${wind} m/s` : null,
      condition ? `- Condition: ${condition}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  } catch (error) {
    console.error("[AI Assistant] Weather context error:", error)
    return null
  }
}

async function getLatestCropMonitoring(language: string) {
  try {
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from("crop_monitoring")
      .select("monitoring_date, ndvi_value, evi_value, health_status, fields(name, farms(name))")
      .order("monitoring_date", { ascending: false })
      .limit(1)

    if (error || !data || data.length === 0) {
      return null
    }

    const record = data[0]
    const formatter = numberFormatter(language)
    const dateLabel = record.monitoring_date
      ? new Intl.DateTimeFormat(language === "ar" ? "ar-EG" : "en-US", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(record.monitoring_date))
      : null

    const fieldName = record.fields?.name
    const farmName = record.fields?.farms?.name

    if (language === "ar") {
      return [
        "أحدث بيانات مراقبة المحاصيل:",
        fieldName ? `- الحقل: ${fieldName}${farmName ? ` (مزرعة ${farmName})` : ""}` : null,
        record.ndvi_value != null ? `- مؤشر NDVI: ${formatter.format(record.ndvi_value)}` : null,
        record.evi_value != null ? `- مؤشر EVI: ${formatter.format(record.evi_value)}` : null,
        record.health_status ? `- الصحة العامة: ${record.health_status}` : null,
        dateLabel ? `- التاريخ: ${dateLabel}` : null,
      ]
        .filter(Boolean)
        .join("\n")
    }

    return [
      "Latest crop monitoring reading:",
      fieldName ? `- Field: ${fieldName}${farmName ? ` (Farm ${farmName})` : ""}` : null,
      record.ndvi_value != null ? `- NDVI: ${formatter.format(record.ndvi_value)}` : null,
      record.evi_value != null ? `- EVI: ${formatter.format(record.evi_value)}` : null,
      record.health_status ? `- Health status: ${record.health_status}` : null,
      dateLabel ? `- Recorded on: ${dateLabel}` : null,
    ]
      .filter(Boolean)
      .join("\n")
  } catch (error) {
    console.error("[AI Assistant] Crop monitoring context error:", error)
    return null
  }
}

function summarizeAttachments(images: any[], language: string) {
  if (!Array.isArray(images) || images.length === 0) return null

  const labelIntro =
    language === "ar"
      ? "الصور المرفوعة لتحليل الصحة الزراعية:"
      : "User-provided imagery for agronomic analysis:"

  const details = images
    .slice(0, 4)
    .map((image, index) => {
      const name = image?.name ?? `Image ${index + 1}`
      const type = image?.type ?? "image"
      const preview =
        typeof image?.data === "string" ? `${image.data.slice(0, 24)}...` : "binary data"
      return language === "ar"
        ? `- ${name} (${type}) – معاينة البيانات: ${preview}`
        : `- ${name} (${type}) – data preview: ${preview}`
    })

  return [labelIntro, ...details].join("\n")
}

export async function POST(request: Request) {
  let payload: any

  try {
    payload = await request.json()
  } catch (error) {
    console.error("[AI Assistant] Invalid request body:", error)
    return Response.json({ error: "Invalid request body" }, { status: 400 })
  }

  const { messages, language, fieldId } = payload ?? {}
  const attachments = Array.isArray(payload?.images) ? payload.images : []
  const activeLanguage = typeof language === "string" ? language : "ar"

  aiProviderRegistry.refreshProviders()
  aiProviderRegistry.restoreProviders()

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Messages array is required" }, { status: 400 })
  }

  if (!aiProviderRegistry.hasProviders()) {
    return Response.json(
      {
        error: "AI assistant is not configured. Add at least one provider API key.",
        availableProviders: aiProviderRegistry.getProviderStatus(),
      },
      { status: 503 },
    )
  }

  let fieldGeometry: FieldGeometry | null = null

  if (typeof fieldId === "string" && fieldId.trim().length > 0) {
    try {
      fieldGeometry = await fetchFieldGeometry(fieldId)
    } catch (error) {
      console.error("[AI Assistant] Field geometry lookup failed:", error)
      return Response.json(
        {
          error: "Unable to load field geometry for the requested field. Please try again later.",
        },
        { status: 500 },
      )
    }

    if (!fieldGeometry) {
      return Response.json(
        {
          error: `Field with ID '${fieldId}' was not found. Verify the field ID from the satellite dashboard and try again.`,
        },
        { status: 404 },
      )
    }
  }

  const fieldImagery = typeof fieldId === "string" ? getFieldImagery(fieldId) : null

  const [satelliteContext, weatherContext, cropContext] = await Promise.all([
    getSatelliteContext(activeLanguage, fieldGeometry?.center ?? null),
    getWeatherContext(activeLanguage),
    getLatestCropMonitoring(activeLanguage),
  ])

  const fieldImageryContext = fieldImagery
    ? activeLanguage === "ar"
      ? [
          `أحدث صورة EOSDA للحقل (${fieldId}):`,
          fieldImagery.capturedAt ? `- التاريخ: ${new Date(fieldImagery.capturedAt).toLocaleString("ar-EG")}` : null,
          fieldImagery.statistics?.mean != null
            ? `- متوسط ${fieldImagery.statistics.index.toUpperCase()}: ${fieldImagery.statistics.mean.toFixed(3)}`
            : null,
          fieldImagery.statistics?.min != null
            ? `- أدنى قيمة: ${fieldImagery.statistics.min.toFixed(3)}`
            : null,
          fieldImagery.statistics?.max != null
            ? `- أعلى قيمة: ${fieldImagery.statistics.max.toFixed(3)}`
            : null,
          fieldImagery.imageUrl ? `- رابط الصورة: ${fieldImagery.imageUrl}` : null,
        ]
          .filter(Boolean)
          .join("\n")
      : [
          `Latest EOSDA capture for field (${fieldId}):`,
          fieldImagery.capturedAt ? `- Captured at: ${new Date(fieldImagery.capturedAt).toLocaleString("en-US")}` : null,
          fieldImagery.statistics?.mean != null
            ? `- Mean ${fieldImagery.statistics.index.toUpperCase()}: ${fieldImagery.statistics.mean.toFixed(3)}`
            : null,
          fieldImagery.statistics?.min != null
            ? `- Min: ${fieldImagery.statistics.min.toFixed(3)}`
            : null,
          fieldImagery.statistics?.max != null
            ? `- Max: ${fieldImagery.statistics.max.toFixed(3)}`
            : null,
          fieldImagery.imageUrl ? `- Imagery URL: ${fieldImagery.imageUrl}` : null,
        ]
          .filter(Boolean)
          .join("\n")
    : null

  const contextSections = [satelliteContext, weatherContext, cropContext, fieldImageryContext].filter(Boolean)
  const contextPrompt =
    contextSections.length > 0
      ? `\n\n${activeLanguage === "ar" ? "البيانات السياقية المتاحة:" : "Available context data:"}\n${contextSections.join("\n\n")}`
      : ""

  const imageSummary = summarizeAttachments(attachments, activeLanguage)

  const enrichedMessages = [...messages]
  if (imageSummary) {
    const lastUserIndex =
      [...enrichedMessages].reverse().findIndex((msg) => msg.role === "user")
    if (lastUserIndex !== -1) {
      const actualIndex = enrichedMessages.length - 1 - lastUserIndex
      const originalContent = enrichedMessages[actualIndex]?.content ?? ""
      enrichedMessages[actualIndex] = {
        ...enrichedMessages[actualIndex],
        content: `${originalContent}\n\n${imageSummary}`,
      }
    }
  }

  const systemPrompt = `${resolveSystemPrompt(activeLanguage)}${contextPrompt}

${activeLanguage === "ar"
    ? "إرشادات الرد: استند إلى البيانات المتاحة، واشرح مؤشر NDVI، الكلوروفيل، التربة، والري بخطوات واضحة. اربط بين قراءات الأقمار الصناعية والتوصيات العملية. كن خبيراً زراعياً رسمياً لمنصة Adham AgriTech وقدّم خطة قابلة للتنفيذ مع أولويات عاجلة ومتوسطة المدى."
    : "Response guidelines: ground your answer in the provided data. Explain NDVI, chlorophyll health, soil conditions, and irrigation advice in actionable steps. Tie satellite analytics to practical recommendations. Respond as the official Adham AgriTech agronomy expert with a clear action plan highlighting urgent and mid-term priorities."}`
  let provider = null

  try {
    provider = aiProviderRegistry.getProvider()

    const result = streamText({
      model: provider.client,
      system: systemPrompt,
      messages: enrichedMessages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = result.toAIStreamResponse()
    return addProviderHeaders(response, provider)
  } catch (error) {
    console.error("[AI Assistant] Provider failure:", error)

    if (provider) {
      try {
        const fallbackProvider = await aiProviderRegistry.tryNextProvider()

        const fallbackResult = streamText({
          model: fallbackProvider.client,
          system: systemPrompt,
          messages: enrichedMessages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const fallbackResponse = fallbackResult.toAIStreamResponse()
        return addProviderHeaders(fallbackResponse, fallbackProvider)
      } catch (fallbackError) {
        console.error("[AI Assistant] Fallback also failed:", fallbackError)
      }
    }

    return Response.json(
      {
        error: "Failed to process AI request",
        availableProviders: aiProviderRegistry.getProviderStatus(),
      },
      { status: 500 },
    )
  }
}
