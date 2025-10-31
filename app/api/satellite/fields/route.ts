import { createClient } from "@/lib/supabase/server"
import { getSatelliteData } from "@/lib/services/copernicus"

type Coordinates = {
  lat: number
  lng: number
}

type SatelliteIndices = {
  ndvi: number
  evi: number
  ndwi: number
  timestamp: string
}

function parseCoordinates(boundaries: unknown): Coordinates | null {
  if (!boundaries) {
    return null
  }

  let parsed: unknown = boundaries

  if (typeof boundaries === "string") {
    try {
      parsed = JSON.parse(boundaries)
    } catch {
      return null
    }
  }

  const points: Coordinates[] = []

  const pushPoint = (lat: unknown, lng: unknown) => {
    const latitude = typeof lat === "number" ? lat : typeof lat === "string" ? Number(lat) : NaN
    const longitude = typeof lng === "number" ? lng : typeof lng === "string" ? Number(lng) : NaN

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return
    }

    points.push({ lat: latitude, lng: longitude })
  }

  const handleEntry = (entry: unknown) => {
    if (!entry) return

    if (Array.isArray(entry)) {
      if (
        entry.length >= 2 &&
        (typeof entry[0] === "number" || typeof entry[0] === "string") &&
        (typeof entry[1] === "number" || typeof entry[1] === "string")
      ) {
        pushPoint(entry[0], entry[1])
      } else {
        entry.forEach((nested) => handleEntry(nested))
      }
      return
    }

    if (typeof entry === "object") {
      const record = entry as Record<string, unknown>
      if ("lat" in record || "lng" in record) {
        pushPoint(record.lat, record.lng ?? record.long ?? record.lon)
        return
      }

      if ("latitude" in record || "longitude" in record) {
        pushPoint(record.latitude, record.longitude)
        return
      }

      if ("coordinates" in record) {
        handleEntry(record.coordinates)
      }
    }
  }

  if (Array.isArray(parsed)) {
    parsed.forEach((entry) => handleEntry(entry))
  } else if (typeof parsed === "object" && parsed !== null) {
    const record = parsed as Record<string, unknown>

    if (Array.isArray(record.coordinates)) {
      record.coordinates.forEach((entry) => handleEntry(entry))
    }

    if ("geometry" in record) {
      const geometry = record.geometry as Record<string, unknown>
      if ("coordinates" in geometry) {
        handleEntry(geometry.coordinates)
      }
    }
  }

  if (!points.length) {
    return null
  }

  const centroid = points.reduce(
    (acc, point) => {
      acc.lat += point.lat
      acc.lng += point.lng
      return acc
    },
    { lat: 0, lng: 0 },
  )

  return {
    lat: centroid.lat / points.length,
    lng: centroid.lng / points.length,
  }
}

export async function GET(_request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: fields, error: fieldsError } = await supabase
      .from("fields")
      .select("id, name, area, crop_type, boundaries, updated_at")
      .order("updated_at", { ascending: false })

    if (fieldsError) {
      console.error("[v0] Failed to load fields:", fieldsError)
      return Response.json({ error: "Failed to load fields" }, { status: 500 })
    }

    const fieldEntries = fields ?? []

    const results = await Promise.all(
      fieldEntries.map(async (field) => {
        const coordinates = parseCoordinates(field.boundaries)

        let indices: SatelliteIndices | null = null

        if (coordinates) {
          const satellite = await getSatelliteData(coordinates.lat, coordinates.lng)
          indices = {
            ndvi: satellite.ndvi,
            evi: satellite.evi,
            ndwi: satellite.ndwi,
            timestamp: satellite.timestamp,
          }
        }

        const areaValue =
          typeof field.area === "number"
            ? field.area
            : field.area !== null && field.area !== undefined
              ? Number(field.area)
              : null
        const normalizedArea = typeof areaValue === "number" && Number.isFinite(areaValue) ? areaValue : null

        return {
          id: field.id,
          name: field.name,
          area: normalizedArea,
          cropType: field.crop_type,
          coordinates,
          indices,
          updatedAt: field.updated_at,
        }
      }),
    )

    return Response.json({ fields: results })
  } catch (error) {
    console.error("[v0] Error in satellite fields route:", error)
    const message = error instanceof Error ? error.message : "Unexpected error"
    return Response.json({ error: message }, { status: 500 })
  }
}
