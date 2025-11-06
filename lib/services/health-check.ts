import type { SupabaseClient } from "@supabase/supabase-js"

import { aiProviderRegistry } from "@/lib/ai/provider-registry"
import { isEOSDAConfigured, fetchEOSDANDVI } from "@/lib/services/eosda"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

export type ServiceHealthStatus = "operational" | "degraded" | "down"

export interface ServiceHealthSnapshot {
  id: string
  label: string
  status: ServiceHealthStatus
  details?: string
  responseTimeMs?: number
  statusCode?: number
  checkedAt: string
  metadata?: Record<string, unknown>
}

interface HealthCheckOptions {
  supabase?: SupabaseClient
}

async function resolveSupabase(options: HealthCheckOptions): Promise<SupabaseClient | null> {
  if (options.supabase) {
    return options.supabase
  }

  try {
    return await createSupabaseServerClient()
  } catch (error) {
    console.error("[HealthCheck] Unable to create Supabase client", error)
    return null
  }
}

async function checkSupabase(options: HealthCheckOptions): Promise<ServiceHealthSnapshot> {
  const client = await resolveSupabase(options)
  const checkedAt = new Date().toISOString()
  if (!client) {
    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "down",
      details: "Supabase client could not be initialised. تأكد من المفاتيح العامة.",
      checkedAt,
    }
  }

  try {
    const startedAt = Date.now()
    const { error } = await client
      .from("fields")
      .select("id", { head: true, count: "exact" })
      .limit(1)
    const responseTimeMs = Date.now() - startedAt

    if (error) {
      console.error("[HealthCheck] Supabase query failed", error)
      return {
        id: "supabase",
        label: "قاعدة البيانات (Supabase)",
        status: "degraded",
        details: error.message,
        responseTimeMs,
        checkedAt,
      }
    }

    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "operational",
      details: "Connection healthy",
      responseTimeMs,
      statusCode: 200,
      checkedAt,
    }
  } catch (error: any) {
    console.error("[HealthCheck] Supabase check failed", error)
    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "down",
      details: error?.message ?? "Unexpected error",
      checkedAt,
    }
  }
}

function checkAIProviders(): ServiceHealthSnapshot {
  const startedAt = Date.now()
  const checkedAt = new Date().toISOString()
  try {
    aiProviderRegistry.refreshProviders()
    aiProviderRegistry.restoreProviders()
    const providers = aiProviderRegistry.getAvailableProviders()
    const responseTimeMs = Date.now() - startedAt

    if (providers.length === 0) {
      return {
        id: "ai",
        label: "المساعد الذكي",
        status: "down",
        details: "لم يتم ضبط أي مزود ذكاء اصطناعي. أضف مفاتيح Grok أو OpenAI أو Google.",
        responseTimeMs,
        statusCode: 503,
        checkedAt,
      }
    }

    return {
      id: "ai",
      label: "المساعد الذكي",
      status: "operational",
      details: `مزودون نشطون: ${providers.map((provider) => provider.name).join(", ")}`,
      responseTimeMs,
      statusCode: 200,
      metadata: { providers: providers.map((provider) => provider.id) },
      checkedAt,
    }
  } catch (error: any) {
    const responseTimeMs = Date.now() - startedAt
    console.error("[HealthCheck] AI providers check failed", error)
    return {
      id: "ai",
      label: "المساعد الذكي",
      status: "degraded",
      details: error?.message ?? "Failed to inspect AI providers",
      responseTimeMs,
      statusCode: 500,
      checkedAt,
    }
  }
}

async function checkEOSDA(): Promise<ServiceHealthSnapshot> {
  if (!isEOSDAConfigured()) {
    const checkedAt = new Date().toISOString()
    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status: "degraded",
      details: "مفاتيح EOSDA غير مضبوطة أو تم تعطيل الخدمة.",
      checkedAt,
    }
  }

  const checkedAt = new Date().toISOString()
  const startedAt = Date.now()
  let statusCode: number | undefined
  try {
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - 3 * 24 * 60 * 60 * 1000)

    await fetchEOSDANDVI({
      center: { latitude: 26.8206, longitude: 30.8025 },
      startDate,
      endDate,
    }, {
      onResponse: (meta) => {
        statusCode = meta.status
      },
    })

    const responseTimeMs = Date.now() - startedAt

    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status: "operational",
      details: "NDVI endpoint responded successfully",
      responseTimeMs,
      statusCode,
      checkedAt,
    }
  } catch (error: any) {
    const responseTimeMs = Date.now() - startedAt
    console.error("[HealthCheck] EOSDA check failed", error)
    const status: ServiceHealthStatus = statusCode && statusCode >= 500 ? "down" : "degraded"
    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status,
      details: error?.message ?? "EOSDA request failed",
      responseTimeMs,
      statusCode,
      checkedAt,
    }
  }
}

const WEATHER_LATENCY_THRESHOLD_MS = 4000

async function checkWeatherAPI(): Promise<ServiceHealthSnapshot> {
  const checkedAt = new Date().toISOString()
  if (!process.env.OPENWEATHER_API_KEY) {
    return {
      id: "weather",
      label: "تكامل الطقس",
      status: "degraded",
      details: "مفتاح OpenWeather غير متوفر. سيتم عرض بيانات افتراضية فقط.",
      checkedAt,
    }
  }

  const url = new URL("https://api.openweathermap.org/data/2.5/weather")
  url.searchParams.set("lat", "30.0444")
  url.searchParams.set("lon", "31.2357")
  url.searchParams.set("appid", process.env.OPENWEATHER_API_KEY)
  url.searchParams.set("units", "metric")

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), WEATHER_LATENCY_THRESHOLD_MS * 2)
  const startedAt = Date.now()

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      cache: "no-store",
    })
    clearTimeout(timeout)

    const responseTimeMs = Date.now() - startedAt
    let details = "OpenWeather responded successfully"
    let status: ServiceHealthStatus = "operational"

    if (!response.ok) {
      status = response.status >= 500 ? "down" : "degraded"
      details = `OpenWeather returned ${response.status}`
      console.warn("[HealthCheck] Weather API returned non-OK status", response.status, response.statusText)
    }

    let payload: any = null
    try {
      payload = await response.json()
    } catch (payloadError) {
      status = "degraded"
      details = "OpenWeather payload was not valid JSON"
      console.warn("[HealthCheck] Weather API payload parsing failed", payloadError)
    }

    if (status === "operational") {
      const hasWeatherArray = Array.isArray(payload?.weather)
      const hasTemperature = typeof payload?.main?.temp === "number"
      if (!hasWeatherArray || !hasTemperature) {
        status = "degraded"
        details = "OpenWeather payload missing expected fields"
        console.warn("[HealthCheck] Weather API payload validation failed", payload)
      }
    }

    if (status === "operational" && responseTimeMs > WEATHER_LATENCY_THRESHOLD_MS) {
      status = "degraded"
      details = `OpenWeather latency high (${responseTimeMs}ms)`
      console.warn("[HealthCheck] Weather API latency degraded", responseTimeMs)
    }

    return {
      id: "weather",
      label: "تكامل الطقس",
      status,
      details,
      responseTimeMs,
      statusCode: response.status,
      checkedAt,
      metadata: {
        location: "30.0444,31.2357",
      },
    }
  } catch (error: any) {
    clearTimeout(timeout)
    const responseTimeMs = Date.now() - startedAt
    console.error("[HealthCheck] Weather API request failed", error)
    return {
      id: "weather",
      label: "تكامل الطقس",
      status: "down",
      details: error?.message ?? "OpenWeather request failed",
      responseTimeMs,
      checkedAt,
    }
  }
}

export async function getPlatformHealth(
  options: HealthCheckOptions = {},
): Promise<{ services: ServiceHealthSnapshot[]; overall: ServiceHealthStatus }> {
  const supabaseClient = await resolveSupabase(options)
  const supabaseCheck = supabaseClient
    ? checkSupabase({ supabase: supabaseClient })
    : checkSupabase(options)

  const [supabaseSnapshot, eosdaSnapshot, weatherSnapshot] = await Promise.all([
    supabaseCheck,
    checkEOSDA(),
    checkWeatherAPI(),
  ])
  const aiSnapshot = checkAIProviders()
  const services = [supabaseSnapshot, eosdaSnapshot, weatherSnapshot, aiSnapshot]

  const order: Record<ServiceHealthStatus, number> = {
    operational: 0,
    degraded: 1,
    down: 2,
  }

  const overall = services.reduce<ServiceHealthStatus>((worst, service) => {
    return order[service.status] > order[worst] ? service.status : worst
  }, "operational")

  if (supabaseClient) {
    await persistHealthSnapshots(supabaseClient, services, overall)
  }

  return { services, overall }
}

async function persistHealthSnapshots(
  supabase: SupabaseClient,
  services: ServiceHealthSnapshot[],
  overall: ServiceHealthStatus,
) {
  try {
    const payload = services.map((service) => ({
      service_id: service.id,
      service_label: service.label,
      status: service.status,
      status_code: service.statusCode ?? null,
      latency_ms: service.responseTimeMs ?? null,
      details: service.details ?? null,
      checked_at: service.checkedAt,
      overall_status: overall,
      metadata: service.metadata ?? null,
    }))

    const { error } = await supabase.from("service_health_snapshots").insert(payload)
    if (error) {
      console.error("[HealthCheck] Failed to persist health snapshots", error)
    }
  } catch (error) {
    console.error("[HealthCheck] Unexpected error persisting health snapshots", error)
  }
}
