import { testWeatherConnection } from "@/lib/services/weather"
import { testSensorNetworkConnection } from "@/lib/services/sensors"
import { testCopernicusConnection } from "@/lib/services/copernicus"

interface ServiceStatus {
  status: "success" | "error" | "warning"
  message: string
}

const checkSupabaseConfiguration = (): ServiceStatus => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    return {
      status: "error",
      message: "Supabase environment variables are missing",
    }
  }

  return {
    status: "success",
    message: "Supabase configured",
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const modeParam = searchParams.get("mode")
  const mode: "parallel" | "serial" = modeParam === "serial" ? "serial" : "parallel"

  try {
    const start = Date.now()

    const serviceTasks = [
      { key: "weather" as const, fn: testWeatherConnection },
      { key: "sensors" as const, fn: testSensorNetworkConnection },
      { key: "copernicus" as const, fn: testCopernicusConnection },
    ]

    const serviceResults: Record<string, ServiceStatus> = {}

    if (mode === "serial") {
      for (const service of serviceTasks) {
        serviceResults[service.key] = await service.fn()
      }
    } else {
      const parallelResults = await Promise.all(serviceTasks.map((service) => service.fn()))
      parallelResults.forEach((result, index) => {
        serviceResults[serviceTasks[index].key] = result
      })
    }

    const supabase = checkSupabaseConfiguration()

    const services = {
      weather: serviceResults.weather,
      sensors: serviceResults.sensors,
      copernicus: serviceResults.copernicus,
      supabase,
    }

    const statuses = Object.values(services)
    const hasError = statuses.some((service) => service.status === "error")
    const hasWarning = statuses.some((service) => service.status !== "success")

    const overallStatus = hasError ? "error" : hasWarning ? "degraded" : "healthy"
    const durationMs = Date.now() - start

    return Response.json(
      {
        status: overallStatus,
        timestamp: new Date().toISOString(),
        durationMs,
        mode,
        services,
      },
      {
        status: overallStatus === "healthy" ? 200 : hasError ? 500 : 503,
      },
    )
  } catch (error) {
    return Response.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
        durationMs: 0,
        mode,
      },
      { status: 500 },
    )
  }
}
