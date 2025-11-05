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
  if (!client) {
    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "down",
      details: "Supabase client could not be initialised. تأكد من المفاتيح العامة.",
    }
  }

  try {
    const { error } = await client
      .from("fields")
      .select("id", { head: true, count: "exact" })
      .limit(1)

    if (error) {
      return {
        id: "supabase",
        label: "قاعدة البيانات (Supabase)",
        status: "degraded",
        details: error.message,
      }
    }

    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "operational",
      details: "Connection healthy",
    }
  } catch (error: any) {
    return {
      id: "supabase",
      label: "قاعدة البيانات (Supabase)",
      status: "down",
      details: error?.message ?? "Unexpected error",
    }
  }
}

function checkAIProviders(): ServiceHealthSnapshot {
  try {
    aiProviderRegistry.refreshProviders()
    aiProviderRegistry.restoreProviders()
    const providers = aiProviderRegistry.getAvailableProviders()

    if (providers.length === 0) {
      return {
        id: "ai",
        label: "المساعد الذكي",
        status: "down",
        details: "لم يتم ضبط أي مزود ذكاء اصطناعي. أضف مفاتيح Grok أو OpenAI أو Google.",
      }
    }

    return {
      id: "ai",
      label: "المساعد الذكي",
      status: "operational",
      details: `مزودون نشطون: ${providers.map((provider) => provider.name).join(", ")}`,
    }
  } catch (error: any) {
    return {
      id: "ai",
      label: "المساعد الذكي",
      status: "degraded",
      details: error?.message ?? "Failed to inspect AI providers",
    }
  }
}

async function checkEOSDA(): Promise<ServiceHealthSnapshot> {
  if (!isEOSDAConfigured()) {
    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status: "degraded",
      details: "مفاتيح EOSDA غير مضبوطة أو تم تعطيل الخدمة.",
    }
  }

  try {
    const endDate = new Date()
    const startDate = new Date(endDate.getTime() - 3 * 24 * 60 * 60 * 1000)

    await fetchEOSDANDVI({
      center: { latitude: 26.8206, longitude: 30.8025 },
      startDate,
      endDate,
    })

    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status: "operational",
      details: "NDVI endpoint responded successfully",
    }
  } catch (error: any) {
    return {
      id: "eosda",
      label: "تكامل EOSDA",
      status: "degraded",
      details: error?.message ?? "EOSDA request failed",
    }
  }
}

function checkWeatherAPI(): ServiceHealthSnapshot {
  if (!process.env.OPENWEATHER_API_KEY) {
    return {
      id: "weather",
      label: "تكامل الطقس",
      status: "degraded",
      details: "مفتاح OpenWeather غير متوفر. سيتم عرض بيانات افتراضية فقط.",
    }
  }

  return {
    id: "weather",
    label: "تكامل الطقس",
    status: "operational",
    details: "OpenWeather API key detected",
  }
}

export async function getPlatformHealth(
  options: HealthCheckOptions = {},
): Promise<{ services: ServiceHealthSnapshot[]; overall: ServiceHealthStatus }> {
  const results = await Promise.all([checkSupabase(options), checkEOSDA()])
  const inlineChecks = [checkAIProviders(), checkWeatherAPI()]
  const services = [...results, ...inlineChecks]

  const order: Record<ServiceHealthStatus, number> = {
    operational: 0,
    degraded: 1,
    down: 2,
  }

  const overall = services.reduce<ServiceHealthStatus>((worst, service) => {
    return order[service.status] > order[worst] ? service.status : worst
  }, "operational")

  return { services, overall }
}
