import { NextRequest } from "next/server"
import { SatelliteService } from "@/lib/domain/services/SatelliteService"
import type { GeoCoordinate } from "@/lib/domain/types"

const DEFAULT_ZOOM = 13
const DEFAULT_SIZE = { width: 768, height: 768 }

function parseNumber(value: string | null, fallback: number): number {
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url)
  const latParam = url.searchParams.get("lat")
  const lngParam = url.searchParams.get("lng")

  if (latParam === null || lngParam === null) {
    return Response.json({ error: "Missing coordinates" }, { status: 400 })
  }

  const latitude = Number.parseFloat(latParam)
  const longitude = Number.parseFloat(lngParam)

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return Response.json({ error: "Invalid coordinates" }, { status: 400 })
  }

  const zoom = parseNumber(url.searchParams.get("zoom"), DEFAULT_ZOOM)
  const width = parseNumber(url.searchParams.get("width"), DEFAULT_SIZE.width)
  const height = parseNumber(url.searchParams.get("height"), DEFAULT_SIZE.height)

  const center: GeoCoordinate = { latitude, longitude }

  try {
    const image = await SatelliteService.getSatelliteImage(center, zoom, { width, height })

    return Response.json(
      { image },
      {
        headers: {
          "x-satellite-source": image.source,
          ...(image.id ? { "x-satellite-request-id": image.id } : {}),
        },
      },
    )
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    console.error("[satellite-image] Failed to fetch imagery", {
      error: message,
      stack: error instanceof Error ? error.stack : undefined,
      githubRunId: process.env.GITHUB_RUN_ID ?? "local",
      githubActor: process.env.GITHUB_ACTOR ?? "local",
      timestamp: new Date().toISOString(),
    })
    return Response.json({ error: "Failed to fetch satellite image" }, { status: 500 })
  }
}
