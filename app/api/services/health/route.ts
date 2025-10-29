import { testWeatherConnection } from "@/lib/services/weather"
import { testCopernicusConnection } from "@/lib/services/copernicus"
import { testRemoteSensingConnection } from "@/lib/services/remote-sensing"
import { testCropDiagnosisConnection } from "@/lib/services/crop-diagnosis"
import { testPestMonitoringModels } from "@/lib/services/pest-monitoring"

export async function GET() {
  try {
    const [weather, copernicus, remoteSensing, cropDiagnosis, pestModels] = await Promise.all([
      testWeatherConnection(),
      testCopernicusConnection(),
      testRemoteSensingConnection(),
      testCropDiagnosisConnection(),
      testPestMonitoringModels(),
    ])

    const healthyStatuses = new Set(["success", "skipped"])
    const allHealthy =
      healthyStatuses.has(weather.status) &&
      healthyStatuses.has(copernicus.status) &&
      healthyStatuses.has(remoteSensing.status) &&
      healthyStatuses.has(cropDiagnosis.status) &&
      healthyStatuses.has(pestModels.status)

    return Response.json(
      {
        status: allHealthy ? "healthy" : "degraded",
        timestamp: new Date().toISOString(),
        services: {
          weather,
          remoteSensing,
          cropDiagnosis,
          pestModels,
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
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
