import { performance } from "perf_hooks"
import { testWeatherConnection } from "@/lib/services/weather"
import { testSensorNetworkConnection } from "@/lib/services/sensors"
import { testCopernicusConnection } from "@/lib/services/copernicus"

async function withTiming<T>(fn: () => Promise<T>) {
  const started = performance.now()
  const result = await fn()
  const latencyMs = performance.now() - started
  return { result, latencyMs }
}

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const mode = url.searchParams.get("mode") === "sequential" ? "sequential" : "parallel"

    const started = performance.now()

    let weather
    let sensors
    let copernicus

    if (mode === "sequential") {
      weather = await withTiming(() => testWeatherConnection())
      sensors = await withTiming(() => testSensorNetworkConnection())
      copernicus = await withTiming(() => testCopernicusConnection())
    } else {
      ;[weather, sensors, copernicus] = await Promise.all([
        withTiming(() => testWeatherConnection()),
        withTiming(() => testSensorNetworkConnection()),
        withTiming(() => testCopernicusConnection()),
      ])
    }

    const allHealthy =
      weather.result.status === "success" &&
      sensors.result.status === "success" &&
      copernicus.result.status === "success"

    const durationMs = performance.now() - started

    return Response.json(
      {
        status: allHealthy ? "healthy" : "degraded",
        timestamp: new Date().toISOString(),
        executionMode: mode,
        durationMs,
        services: {
          weather: { ...weather.result, latencyMs: weather.latencyMs },
          sensors: { ...sensors.result, latencyMs: sensors.latencyMs },
          copernicus: { ...copernicus.result, latencyMs: copernicus.latencyMs },
          supabase: {
            status: "success",
            message: "Supabase configured",
            latencyMs: 0,
          },
        },
      },
      {
        status: allHealthy ? 200 : 503,
      },
    )
  } catch (error) {
    return Response.json(
      {
        status: "error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
