import { areRemoteServicesDisabled } from "@/lib/utils"

interface PestMonitoringStatus {
  status: "success" | "error" | "skipped"
  message: string
}

export async function testPestMonitoringModels(): Promise<PestMonitoringStatus> {
  if (areRemoteServicesDisabled()) {
    return {
      status: "skipped",
      message: "Remote services disabled during build",
    }
  }

  const weatherKey = process.env.OPENWEATHER_API_KEY
  const forecastKey = process.env.AGRI_PEST_MODEL_API_KEY

  if (!weatherKey) {
    return {
      status: "error",
      message: "OpenWeather API key not configured",
    }
  }

  if (!forecastKey) {
    return {
      status: "error",
      message: "Pest model API key not configured",
    }
  }

  return {
    status: "success",
    message: "Pest risk modeling credentials configured",
  }
}
