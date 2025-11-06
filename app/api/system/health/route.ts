import { getPlatformHealth } from "@/lib/services/health-check"

export async function GET() {
  try {
    const snapshot = await getPlatformHealth()
    return Response.json(snapshot)
  } catch (error: any) {
    console.error("[SystemHealth] Failed to build health snapshot", error)
    return Response.json(
      {
        error: "Failed to build platform health snapshot",
        details: error?.message ?? "Unknown error",
      },
      { status: 500 },
    )
  }
}
