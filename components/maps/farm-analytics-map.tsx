"use client"

import { useEffect, useRef, useState } from "react"
import maplibregl from "maplibre-gl"
import { createBrowserClient } from "@supabase/ssr"

interface FarmAnalyticsMapProps {
  selectedFieldId?: string | null
  onFieldSelect?: (fieldId: string) => void
  height?: number
}

export function FarmAnalyticsMap({ selectedFieldId, onFieldSelect, height = 520 }: FarmAnalyticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const mapReadyRef = useRef(false)
  const [initialCenter, setInitialCenter] = useState<[number, number]>([31.2357, 30.0444])
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  type FieldRow = {
    id: string
    name: string
    crop_type: string | null
    area: number
    boundaries: any
    farms: { latitude: number; longitude: number } | null
  }

  async function fetchFieldsGeoJSON() {
    const { data, error } = await supabase
      .from('fields')
      .select('id, name, crop_type, area, boundaries, farms(latitude, longitude)')

    if (error) {
      console.error('[FarmAnalyticsMap] Failed to fetch fields', error)
      return { type: 'FeatureCollection' as const, features: [] as any[] }
    }

    const rows = (data || []) as FieldRow[]

    const normalizeToLngLat = (pt: any): [number, number] => {
      if (!pt) return [31.2357, 30.0444]
      if (Array.isArray(pt) && pt.length === 2) {
        const a = Number(pt[0])
        const b = Number(pt[1])
        // Stored as [lat, lng]? swap to [lng, lat]
        if (Math.abs(a) <= 90 && Math.abs(b) <= 180) {
          return [b, a]
        }
        return [a, b]
      }
      if (typeof pt === 'object' && pt.lat !== undefined && pt.lng !== undefined) {
        return [Number(pt.lng), Number(pt.lat)]
      }
      return [31.2357, 30.0444]
    }

    const features = await Promise.all(rows.map(async (row) => {
      let polygon: [number, number][] | null = null
      try {
        const points: any[] = Array.isArray(row.boundaries) ? row.boundaries : []
        if (points.length >= 3) {
          polygon = points.map(normalizeToLngLat)
          // Ensure closed polygon
          if (polygon.length > 0 && (polygon[0][0] !== polygon[polygon.length-1][0] || polygon[0][1] !== polygon[polygon.length-1][1])) {
            polygon.push(polygon[0])
          }
        }
      } catch {}

      // Fallback small square around farm location
      if (!polygon && row.farms) {
        const center: [number, number] = [row.farms.longitude, row.farms.latitude]
        const d = 0.002
        polygon = [
          [center[0]-d, center[1]-d],
          [center[0]+d, center[1]-d],
          [center[0]+d, center[1]+d],
          [center[0]-d, center[1]+d],
          [center[0]-d, center[1]-d],
        ]
      }

      // Latest monitoring metrics (optional)
      let ndvi = 0.6
      let yieldPotential = 80
      try {
        const { data: mon } = await supabase
          .from('crop_monitoring')
          .select('ndvi_value, monitoring_date')
          .eq('field_id', row.id)
          .order('monitoring_date', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (mon?.ndvi_value != null) ndvi = Number(mon.ndvi_value)
      } catch {}

      return {
        type: 'Feature' as const,
        id: row.id,
        properties: {
          id: row.id,
          name: row.name,
          crop: row.crop_type ?? '—',
          ndvi,
          health: Math.max(0, Math.min(1, ndvi)),
          yield: yieldPotential,
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [polygon!],
        },
      }
    }))

    // Center on first field if available
    const first = rows[0]
    if (first?.farms) setInitialCenter([first.farms.longitude, first.farms.latitude])

    return { type: 'FeatureCollection' as const, features }
  }

  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: initialCenter,
      zoom: 11,
      pitch: 55,
      bearing: -20,
      antialias: true,
    })

    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right")

    map.on("load", async () => {
      mapReadyRef.current = true

      // Note: Terrain disabled as demo tiles may not be available
      // Uncomment and configure with valid terrain source if needed
      // map.addSource("terrain-dem", {
      //   type: "raster-dem",
      //   url: "https://demotiles.maplibre.org/terrain-tiles/tiles.json",
      //   tileSize: 256,
      //   maxzoom: 14,
      // })
      // map.setTerrain({ source: "terrain-dem", exaggeration: 1.4 })

      const geojson = await fetchFieldsGeoJSON()

      if (!map.getSource("farm-fields")) {
        map.addSource("farm-fields", {
          type: "geojson",
          data: geojson,
          promoteId: "id",
        })
      }

      map.addLayer({
        id: "field-extrusions",
        type: "fill-extrusion",
        source: "farm-fields",
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["get", "ndvi"],
            0.4,
            "#f59e0b",
            0.6,
            "#84cc16",
            0.8,
            "#22c55e",
            1,
            "#16a34a",
          ],
          "fill-extrusion-height": ["*", ["get", "yield"], 6],
          "fill-extrusion-opacity": 0.82,
        },
      })

      map.addLayer({
        id: "field-outline",
        type: "line",
        source: "farm-fields",
        paint: {
          "line-color": "#10b981",
          "line-width": 1.5,
          "line-opacity": 0.8,
        },
      })

      map.addLayer({
        id: "field-selected",
        type: "line",
        source: "farm-fields",
        paint: {
          "line-color": "#38bdf8",
          "line-width": 3,
        },
        filter: ["==", ["get", "id"], ""],
      })

      map.on("click", "field-extrusions", (event) => {
        const feature = event.features?.[0]
        if (feature?.id) {
          onFieldSelect?.(String(feature.id))
        }
      })

      map.on("mousemove", "field-extrusions", () => {
        map.getCanvas().style.cursor = "pointer"
      })

      map.on("mouseleave", "field-extrusions", () => {
        map.getCanvas().style.cursor = ""
      })
    })

    return () => {
      map.remove()
      mapRef.current = null
      mapReadyRef.current = false
    }
  }, [onFieldSelect, initialCenter])

  useEffect(() => {
    if (!mapRef.current || !mapReadyRef.current) return
    const map = mapRef.current
    if (map.getLayer("field-selected")) {
      map.setFilter("field-selected", ["==", ["get", "id"], selectedFieldId ?? ""])
    }

    if (selectedFieldId) {
      map.easeTo({
        // Keep current center (we do not know area center precisely); zoom in smoothly
        center: map.getCenter(),
        zoom: 13,
        duration: 900,
        essential: true,
      })
    }
  }, [selectedFieldId])

  return <div ref={mapContainerRef} className="w-full rounded-3xl border border-white/10" style={{ height }} />
}

