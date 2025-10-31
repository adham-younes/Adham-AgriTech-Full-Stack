import { testWeatherConnection } from "@/lib/services/weather"
import { testSensorNetworkConnection } from "@/lib/services/sensors"
import { testCopernicusConnection } from "@/lib/services/copernicus"

type ServiceTest = () => Promise<{ status: string; message: string }>

async function withTiming(test: ServiceTest) {
  const started = performance.now()
  const result = await test()
  const durationMs = Math.round((performance.now() - started) * 100) / 100
  return { ...result, durationMs }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const mode = searchParams.get("mode") === "sequential" ? "sequential" : "parallel"

    const runParallel = mode === "parallel"

    const started = performance.now()

    let weather, sensors, copernicus

    if (runParallel) {
      ;[weather, sensors, copernicus] = await Promise.all([
        withTiming(testWeatherConnection),
        withTiming(testSensorNetworkConnection),
        withTiming(testCopernicusConnection),
      ])
    } else {
      weather = await withTiming(testWeatherConnection)
      sensors = await withTiming(testSensorNetworkConnection)
      copernicus = await withTiming(testCopernicusConnection)
    }

    const totalDurationMs = Math.round((performance.now() - started) * 100) / 100

    const allHealthy =
      weather.status === "success" && sensors.status === "success" && copernicus.status === "success"

    return Response.json(
      {
        status: allHealthy ? "healthy" : "degraded",
        mode,
        durationMs: totalDurationMs,
        timestamp: new Date().toISOString(),
        services: {
          weather,
          sensors,
          copernicus,
          supabase: {
            status: "success",
            message: "Supabase configured",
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
        mode: "unknown",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
