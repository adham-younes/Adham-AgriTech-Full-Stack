export async function testSensorNetworkConnection(): Promise<{ status: string; message: string }> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SENSORHUB_API_URL

    if (!baseUrl) {
      return {
        status: "error",
        message: "Sensor hub API URL not configured",
      }
    }

    const url = `${baseUrl.replace(/\/$/, "")}/health`
    const response = await fetch(url, {
      headers: {
        "Content-Type": "application/json",
        ...(process.env.SENSORHUB_API_KEY ? { "X-API-Key": process.env.SENSORHUB_API_KEY } : {}),
      },
      cache: "no-store",
    })

    if (!response.ok) {
      return {
        status: "error",
        message: `Sensor hub error: ${response.status} ${response.statusText}`,
      }
    }

    const payload = await response.json().catch(() => null)

    if (payload?.status && payload.status !== "ok") {
      return {
        status: "error",
        message: payload.message || "Sensor hub reported a degraded status",
      }
    }

    return {
      status: "success",
      message: "Sensor network reachable",
    }
  } catch (error) {
    return {
      status: "error",
      message: `Sensor hub connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}
