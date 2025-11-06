import { NextResponse } from "next/server"
import { demoFields } from "@/lib/maps/demo-fields"
import {
  isEOSDAConfigured,
  searchEOSDAScenes,
  renderEOSDAImagery,
  fetchEOSDAStatistics,
} from "@/lib/services/eosda"
import { upsertFieldImagerySnapshot } from "@/lib/maps/field-imagery-cache"
import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

function polygonToGeoJSON(polygon: [number, number][]) {
  return {
    type: "Polygon" as const,
    coordinates: [polygon],
  }
}

function computeBBox(polygon: [number, number][]): [number, number, number, number] {
  let minLng = Number.POSITIVE_INFINITY
  let minLat = Number.POSITIVE_INFINITY
  let maxLng = Number.NEGATIVE_INFINITY
  let maxLat = Number.NEGATIVE_INFINITY

  polygon.forEach(([lng, lat]) => {
    if (lng < minLng) minLng = lng
    if (lng > maxLng) maxLng = lng
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
  })

  return [minLng, minLat, maxLng, maxLat]
}

export async function POST(request: Request) {
  if (!isEOSDAConfigured()) {
    return NextResponse.json({ error: "EOSDA integration not configured" }, { status: 503 })
  }

  let payload: { fieldId?: string; polygon?: [number, number][]; index?: string } | null = null

  try {
    payload = await request.json()
  } catch (error) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  const field = payload?.fieldId ? demoFields.find((item) => item.id === payload?.fieldId) : undefined
  const polygon = payload?.polygon ?? field?.polygon

  if (!polygon || polygon.length < 4) {
    return NextResponse.json({ error: "Polygon coordinates required" }, { status: 400 })
  }

  const geometry = polygonToGeoJSON(polygon)
  const bbox = computeBBox(polygon)

  try {
    const scenes = await searchEOSDAScenes({
      geometry,
      limit: 3,
      cloudCoverMax: 25,
      startDate: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
      endDate: new Date().toISOString(),
    })

    if (!scenes.length) {
      return NextResponse.json({ error: "No satellite scenes available" }, { status: 404 })
    }

    const scene = scenes[0]
    const render = await renderEOSDAImagery({
      sceneId: scene.id,
      bbox: scene.bounds ?? bbox,
      width: 1024,
      height: 1024,
      index: payload?.index ?? "ndvi",
      colormap: "rdylgn",
    })

    const statistics = await fetchEOSDAStatistics({
      geometry,
      startDate: scene.datetime,
      endDate: scene.datetime,
      index: payload?.index ?? "ndvi",
    })

    let snapshot = null

    if (payload?.fieldId) {
      try {
        const supabase = await createSupabaseServerClient()
        snapshot = await upsertFieldImagerySnapshot(
          {
            fieldId: payload.fieldId,
            sceneId: scene.id,
            imageUrl: render.imageUrl,
            bounds: render.bounds,
            index: payload?.index ?? "ndvi",
            capturedAt: scene.datetime,
            provider: scene.platform,
            cloudCover: scene.cloudCover,
            statistics: {
              index: payload?.index ?? "ndvi",
              mean: statistics.mean,
              min: statistics.min,
              max: statistics.max,
              stdDev: statistics.stdDev,
            },
          },
          { supabase },
        )
      } catch (error) {
        console.error("[EOSDA] Failed to persist imagery snapshot", error)
      }
    }

    return NextResponse.json(
      {
        fieldId: payload?.fieldId ?? null,
        sceneId: scene.id,
        platform: scene.platform,
        cloudCover: scene.cloudCover,
        capturedAt: scene.datetime,
        imagery: render,
        statistics,
        snapshot,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("[EOSDA] imagery route error", error)
    return NextResponse.json({ error: "Failed to fetch imagery" }, { status: 500 })
  }
}
