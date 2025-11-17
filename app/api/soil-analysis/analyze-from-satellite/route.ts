import { NextResponse } from "next/server"
import { generateText } from "ai"

import { isFeatureEnabled } from "@/lib/config/feature-flags"
import {
  fetchEOSDANDVI,
  fetchEOSDAWeatherSnapshots,
  isEOSDAConfigured,
  type EOSDAWeatherSnapshot,
} from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"
import { aiProviderRegistry } from "@/lib/ai/provider-registry"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type SupportedLanguage = "ar" | "en"

interface SoilAnalysisRequestBody {
  fieldId?: string
  language?: SupportedLanguage
  ndviWindowDays?: number
}

interface FieldRecord {
  id: string
  name?: string | null
  area?: number | null
  crop_type?: string | null
  soil_type?: string | null
  latitude?: number | null
  longitude?: number | null
  centroid?: { type: string; coordinates: [number, number] }
  boundary_coordinates?: {
    type: string
    coordinates?: [number, number][][]
  }
  farms?: {
    id: string
    name?: string | null
    latitude?: number | null
    longitude?: number | null
  } | null
}

function featureDisabledResponse() {
  return NextResponse.json(
    {
      error: "Soil analysis automation is currently disabled",
      flag: "NEXT_PUBLIC_FEATURE_SOIL_ANALYSIS_AUTOMATION",
      action: "Enable the feature flag in your environment to activate this endpoint.",
    },
    { status: 503 },
  )
}

export async function POST(request: Request) {
  if (!isFeatureEnabled("soilAnalysisAutomation")) {
    return featureDisabledResponse()
  }

  let body: SoilAnalysisRequestBody
  try {
    body = (await request.json()) ?? {}
  } catch (error) {
    return NextResponse.json(
      { error: "Invalid JSON body", details: error instanceof Error ? error.message : undefined },
      { status: 400 },
    )
  }

  const fieldId = body.fieldId?.trim()
  if (!fieldId) {
    return NextResponse.json({ error: "fieldId is required" }, { status: 400 })
  }

  const language: SupportedLanguage = body.language === "en" ? "en" : "ar"
  const ndviWindowDays =
    typeof body.ndviWindowDays === "number" && Number.isFinite(body.ndviWindowDays) && body.ndviWindowDays > 3
      ? body.ndviWindowDays
      : 30

  try {
    const supabase = await createSupabaseServerClient()
    const { data: field, error: fieldError } = await supabase
      .from("fields")
      .select(
        `id,name,area,crop_type,soil_type,latitude,longitude,centroid,boundary_coordinates,
         farms:farm_id(id,name,latitude,longitude)`,
      )
      .eq("id", fieldId)
      .maybeSingle()

    if (fieldError) {
      console.error("[Soil Automation] Supabase error:", fieldError)
      return NextResponse.json({ error: "Failed to load field" }, { status: 500 })
    }

    if (!field) {
      return NextResponse.json({ error: "Field not found" }, { status: 404 })
    }

    const center = resolveFieldCoordinates(field as FieldRecord)
    if (!center) {
      return NextResponse.json({ error: "Field is missing valid coordinates" }, { status: 422 })
    }

    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - ndviWindowDays * 24 * 60 * 60 * 1000)

    const [ndviResult, weatherResult] = await Promise.allSettled([
      fetchEOSDANDVI({ center, startDate, endDate }),
      fetchEOSDAWeatherSnapshots({ latitude: center.latitude, longitude: center.longitude, hours: 48 }),
    ])

    if (ndviResult.status === "rejected") {
      console.error("[Soil Automation] NDVI fetch failed:", ndviResult.reason)
      return NextResponse.json({ error: "Unable to fetch NDVI data from EOSDA" }, { status: 502 })
    }

    const ndviPayload = ndviResult.value ?? null
    const weatherSnapshots = weatherResult.status === "fulfilled" ? weatherResult.value ?? [] : []
    if (weatherResult.status === "rejected") {
      console.warn("[Soil Automation] Weather fetch failed:", weatherResult.reason)
    }

    const ndviValue = typeof ndviPayload?.ndvi_value === "number" ? ndviPayload.ndvi_value : null
    const ndviMean = typeof ndviPayload?.statistics?.mean === "number" ? ndviPayload.statistics.mean : null
    const ndviDate = ndviPayload?.date ?? null
    const weatherSummary = summariseWeather(weatherSnapshots)

    const nitrogenEstimate = calculateNitrogenFromNDVI(ndviValue)
    const moistureEstimate = typeof weatherSummary?.latest?.humidity === "number" ? weatherSummary.latest.humidity : null

    const estimationPrompt = buildEstimationPrompt({
      language,
      field: field as FieldRecord,
      ndviValue,
      ndviMean,
      weather: weatherSummary,
    })

    const estimationCall = await callModelWithFallback(estimationPrompt, { temperature: 0.2, maxOutputTokens: 400 })
    const estimatedValues = parseEstimationPayload(estimationCall.text)

    if (!estimatedValues) {
      console.warn("[Soil Automation] Unable to parse estimation response:", estimationCall.text)
    }

    const resolvedValues = {
      ph: clampNumber(estimatedValues?.ph ?? 6.7, 4.5, 8.5),
      phosphorus: clampNumber(estimatedValues?.phosphorus ?? 25, 5, 80),
      potassium: clampNumber(estimatedValues?.potassium ?? 180, 50, 400),
      organicMatter: clampNumber(estimatedValues?.organicMatter ?? 2.8, 0.5, 8),
      moisturePercent: clampNumber(estimatedValues?.moisturePercent ?? moistureEstimate ?? 55, 10, 100),
      summary: estimatedValues?.summary ?? null,
    }

    const recommendationPrompt = buildRecommendationPrompt({
      language,
      field: field as FieldRecord,
      ndviValue,
      weather: weatherSummary,
      nutrients: resolvedValues,
      nitrogen: nitrogenEstimate,
    })

    const recommendationCall = await callModelWithFallback(recommendationPrompt, {
      temperature: 0.65,
      maxOutputTokens: 700,
    })
    const recommendationPayload = parseRecommendationsPayload(recommendationCall.text)

    const confidenceScore = calculateConfidence(ndviValue, weatherSummary?.latest ?? null)

    const responseBody = {
      field: {
        id: fieldId,
        name: field.name,
        cropType: field.crop_type,
        soilType: field.soil_type,
        areaFeddan: field.area,
        center,
      },
      satellite: {
        ndviValue,
        ndviMean,
        capturedAt: ndviDate,
        imageUrl: ndviPayload?.url ?? null,
        statistics: ndviPayload?.statistics ?? null,
      },
      weather: weatherSummary,
      analysis: {
        ph_level: resolvedValues.ph,
        nitrogen_ppm: nitrogenEstimate,
        phosphorus_ppm: resolvedValues.phosphorus,
        potassium_ppm: resolvedValues.potassium,
        organic_matter_percent: resolvedValues.organicMatter,
        moisture_percent: resolvedValues.moisturePercent,
        summary: resolvedValues.summary,
        recommendations: recommendationPayload?.interventions ?? recommendationPayload?.raw ?? [],
        monitoring: recommendationPayload?.monitoring ?? [],
        advisory: recommendationPayload?.summary ?? null,
        confidence: confidenceScore,
        source: "satellite+ai",
      },
      metadata: {
        generatedAt: new Date().toISOString(),
        aiProviders: Array.from(new Set([estimationCall.providerId, recommendationCall.providerId].filter(Boolean))),
        language,
      },
    }

    const response = NextResponse.json(responseBody, { status: 200 })
    if (recommendationCall.providerId) {
      response.headers.set("X-AI-Provider", recommendationCall.providerId)
    }
    if (estimationCall.providerId) {
      response.headers.set("X-AI-Estimation-Provider", estimationCall.providerId)
    }
    return response
  } catch (error) {
    console.error("[Soil Automation] Unexpected failure:", error)
    return NextResponse.json({ error: "Failed to run satellite soil pipeline" }, { status: 500 })
  }
}

function resolveFieldCoordinates(field: FieldRecord): { latitude: number; longitude: number } | null {
  if (typeof field.latitude === "number" && typeof field.longitude === "number") {
    return { latitude: field.latitude, longitude: field.longitude }
  }
  const centroidCoords = Array.isArray(field.centroid?.coordinates) ? field.centroid!.coordinates : null
  if (centroidCoords && centroidCoords.length >= 2) {
    const [lng, lat] = centroidCoords
    if (typeof lat === "number" && typeof lng === "number") {
      return { latitude: lat, longitude: lng }
    }
  }
  if (typeof field.farms?.latitude === "number" && typeof field.farms?.longitude === "number") {
    return { latitude: field.farms.latitude!, longitude: field.farms.longitude! }
  }
  const ring = Array.isArray(field.boundary_coordinates?.coordinates?.[0]) ? field.boundary_coordinates.coordinates![0] : null
  if (ring && ring.length > 0) {
    const sum = ring.reduce(
      (acc, point) => {
        if (!point || point.length < 2) return acc
        return { lng: acc.lng + point[0], lat: acc.lat + point[1] }
      },
      { lng: 0, lat: 0 },
    )
    return { latitude: sum.lat / ring.length, longitude: sum.lng / ring.length }
  }
  return null
}

function summariseWeather(snapshots: EOSDAWeatherSnapshot[]) {
  if (!snapshots || snapshots.length === 0) {
    return null
  }
  const latest = snapshots[snapshots.length - 1]
  const humidityValues = snapshots.map((s) => s.humidity).filter((value): value is number => typeof value === "number")
  const temperatureValues = snapshots.map((s) => s.temperature).filter((value): value is number => typeof value === "number")
  const avgHumidity = humidityValues.length
    ? Number((humidityValues.reduce((a, b) => a + b, 0) / humidityValues.length).toFixed(1))
    : null
  const avgTemperature = temperatureValues.length
    ? Number((temperatureValues.reduce((a, b) => a + b, 0) / temperatureValues.length).toFixed(1))
    : null
  return {
    latest,
    averages: {
      humidity: avgHumidity,
      temperature: avgTemperature,
    },
  }
}

function calculateNitrogenFromNDVI(ndvi: number | null): number {
  if (typeof ndvi !== "number") {
    return 22
  }
  if (ndvi > 0.7) return 45
  if (ndvi > 0.55) return 33
  if (ndvi > 0.35) return 22
  return 15
}

function calculateConfidence(ndvi: number | null, weather: EOSDAWeatherSnapshot | null): number {
  let score = 0.4
  if (typeof ndvi === "number") {
    score += ndvi > 0.65 ? 0.25 : ndvi > 0.45 ? 0.18 : 0.12
  }
  if (typeof weather?.humidity === "number") {
    score += 0.15
  }
  if (typeof weather?.temperature === "number") {
    score += 0.1
  }
  if (typeof weather?.precipitation === "number") {
    score += 0.05
  }
  return Number(Math.min(0.95, Math.max(0.3, score)).toFixed(2))
}

async function callModelWithFallback(prompt: string, options: { temperature?: number; maxOutputTokens?: number }) {
  const config = { temperature: options.temperature ?? 0.3, maxOutputTokens: options.maxOutputTokens ?? 600 }
  let active = aiProviderRegistry.getActiveModel()
  try {
    const result = await generateText({ model: active.model, prompt, temperature: config.temperature, maxOutputTokens: config.maxOutputTokens })
    return { text: result.text, providerId: active.provider.id }
  } catch (primaryError) {
    console.error("[Soil Automation] Primary AI provider failed:", primaryError)
    aiProviderRegistry.markCurrentProviderUnavailable()
    try {
      active = aiProviderRegistry.tryNextModel()
      const result = await generateText({
        model: active.model,
        prompt,
        temperature: config.temperature,
        maxOutputTokens: config.maxOutputTokens,
      })
      return { text: result.text, providerId: active.provider.id }
    } catch (fallbackError) {
      console.error("[Soil Automation] Fallback AI providers failed:", fallbackError)
      throw fallbackError
    }
  }
}

function clampNumber(value: number | null, min: number, max: number): number {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return min
  }
  return Math.min(max, Math.max(min, value))
}

function buildEstimationPrompt({
  language,
  field,
  ndviValue,
  ndviMean,
  weather,
}: {
  language: SupportedLanguage
  field: FieldRecord
  ndviValue: number | null
  ndviMean: number | null
  weather: ReturnType<typeof summariseWeather> | null
}) {
  const baseContext = [
    `Field: ${field.name ?? "Unknown"}`,
    `Crop type: ${field.crop_type ?? "Unknown"}`,
    `Soil type: ${field.soil_type ?? "Unknown"}`,
    `Area (feddan): ${field.area ?? "N/A"}`,
    `NDVI latest: ${ndviValue ?? "N/A"}`,
    `NDVI mean: ${ndviMean ?? "N/A"}`,
    weather?.latest?.temperature != null ? `Temperature: ${weather.latest.temperature}°C` : null,
    weather?.latest?.humidity != null ? `Humidity: ${weather.latest.humidity}%` : null,
    weather?.latest?.summary ? `Condition: ${weather.latest.summary}` : null,
  ]
    .filter(Boolean)
    .join("\n")

  if (language === "ar") {
    return (
      "أنت خبير في تحليل التربة باستخدام بيانات الأقمار الصناعية." +
      "\nاعتمد على البيانات التالية:\n" +
      baseContext +
      "\n\nأعد مخرجات بصيغة JSON فقط (دون أي نص خارج الكائن) بهذا الشكل:" +
      '\n{"ph":6.6,"phosphorus":28,"potassium":190,"organicMatter":2.7,"moisturePercent":58,"summary":"جملة قصيرة"}' +
      "\n- ph: قيمة بين 4.5 و 8.5" +
      "\n- phosphorus: ملغم/كغم (5-80)" +
      "\n- potassium: ملغم/كغم (50-400)" +
      "\n- organicMatter: نسبة مئوية (0.5-8)" +
      "\n- moisturePercent: نسبة مئوية (10-100)" +
      "\n- summary: جملة قصيرة بالعربية عن حالة التربة."
    )
  }

  return (
    "You are an agronomy expert interpreting satellite soil signals." +
    "\nUse the following context:\n" +
    baseContext +
    "\n\nRespond with JSON only (no prose) in this shape:" +
    '\n{"ph":6.6,"phosphorus":28,"potassium":190,"organicMatter":2.7,"moisturePercent":58,"summary":"short sentence"}' +
    "\n- ph: float 4.5-8.5" +
    "\n- phosphorus: mg/kg 5-80" +
    "\n- potassium: mg/kg 50-400" +
    "\n- organicMatter: percentage 0.5-8" +
    "\n- moisturePercent: percentage 10-100" +
    "\n- summary: short English sentence."
  )
}

function buildRecommendationPrompt({
  language,
  field,
  ndviValue,
  weather,
  nutrients,
  nitrogen,
}: {
  language: SupportedLanguage
  field: FieldRecord
  ndviValue: number | null
  weather: ReturnType<typeof summariseWeather> | null
  nutrients: {
    ph: number
    phosphorus: number
    potassium: number
    organicMatter: number
    moisturePercent: number
  }
  nitrogen: number
}) {
  const context = [
    `Field: ${field.name ?? "Unknown"}`,
    `Crop: ${field.crop_type ?? "Unknown"}`,
    `NDVI: ${ndviValue ?? "N/A"}`,
    `Soil pH: ${nutrients.ph}`,
    `Phosphorus: ${nutrients.phosphorus} ppm`,
    `Potassium: ${nutrients.potassium} ppm`,
    `Organic matter: ${nutrients.organicMatter}%`,
    `Moisture: ${nutrients.moisturePercent}%`,
    `Nitrogen (estimated): ${nitrogen} ppm`,
    weather?.latest?.summary ? `Weather condition: ${weather.latest.summary}` : null,
  ]
    .filter(Boolean)
    .join("\n")

  if (language === "ar") {
    return (
      "أنت مستشار زراعي لمزارع مصرية. بالاعتماد على البيانات التالية:\n" +
      context +
      "\n\nأجب بصيغة JSON فقط بالهيكل التالي بدون أي نص آخر:\n" +
      '{"summary":"...","interventions":["..."],"monitoring":["..."]}' +
      "\n- summary: فقرة عربية قصيرة عن الحالة الحالية." +
      "\n- interventions: قائمة من 3-5 توصيات عملية (ري، تسميد، حماية)." +
      "\n- monitoring: 2-3 نقاط لمتابعة الأيام القادمة."
    )
  }

  return (
    "You advise Egyptian growers. Based on this context:\n" +
    context +
    "\n\nRespond with JSON only using:" +
    '\n{"summary":"...","interventions":["..."],"monitoring":["..."]}' +
    "\n- summary: short paragraph." +
    "\n- interventions: 3-5 specific actionable steps." +
    "\n- monitoring: 2-3 follow-up checks for the next week."
  )
}

function parseJsonBlock<T>(text: string): T | null {
  if (!text) return null
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start === -1 || end === -1 || end <= start) {
    return null
  }
  try {
    return JSON.parse(text.slice(start, end + 1)) as T
  } catch (error) {
    console.warn("[Soil Automation] JSON parse failed:", error)
    return null
  }
}

function parseEstimationPayload(text: string) {
  type Estimation = {
    ph?: number
    phosphorus?: number
    potassium?: number
    organicMatter?: number
    moisturePercent?: number
    summary?: string
  }
  return parseJsonBlock<Estimation>(text)
}

function parseRecommendationsPayload(text: string) {
  type Recommendation = {
    summary?: string
    interventions?: string[]
    monitoring?: string[]
  }
  const parsed = parseJsonBlock<Recommendation>(text)
  if (!parsed) {
    return { raw: text }
  }
  return parsed
}
