import { fieldDataHub } from "@/lib/field-data/hub"

export async function GET() {
  try {
    const services = fieldDataHub.getServiceHealth()
    const hasError = services.some((service) => service.status === "error")
    const hasWarning = services.some((service) => service.status === "warning")
    const status = hasError ? "error" : hasWarning ? "degraded" : "healthy"

    return Response.json(
      {
        status,
        timestamp: new Date().toISOString(),
        services: services.reduce(
          (acc, service) => {
            acc[service.id] = {
              status: service.status,
              message: service.message,
              latencyMs: service.latencyMs,
              lastIngestedAt: service.lastIngestedAt,
              coverage: service.coverage,
            }
            return acc
          },
          {} as Record<string, any>,
        ),
      },
      {
        status: hasError ? 500 : hasWarning ? 503 : 200,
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
