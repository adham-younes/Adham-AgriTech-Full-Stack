"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import maplibregl, { type StyleSpecification } from "maplibre-gl"
import type { FeatureCollection, Polygon } from "geojson"
import area from "@turf/area"
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client"

interface FieldAnalytics {
  id: string
  name: string
  geometry?: GeoJSON.Polygon | null
  centroid?: [number, number] | null
  ndvi?: number | null
  moisture?: number | null
  yieldPotential?: number | null
  lastUpdated?: string | null
}

interface FarmAnalyticsMapProps {
  fields?: FieldAnalytics[]
  selectedFieldId?: string | null
  onFieldSelect?: (fieldId: string) => void
  height?: number
}

type SatelliteProvider = "eosda" | "esri"

interface InternalFeatureProperties {
  id: string
  name: string
  ndvi: number | null
  moisture: number | null
  yieldPotential: number | null
  lastUpdated: string | null
  areaHa: number | null
}

const ESRI_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
const TRANSPORT_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
const EOSDA_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_EOSDA_TILE_API_KEY ?? process.env.NEXT_PUBLIC_EOSDA_API_KEY
const EOSDA_TILE_URL = EOSDA_PUBLIC_KEY
  ? `https://tiles.eosda.com/v1/satellite/{z}/{x}/{y}?apikey=${EOSDA_PUBLIC_KEY}`
  : null
const defaultProviderEnv = (process.env.NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER ?? "esri").toLowerCase()
const explicitProviderEnv = (process.env.NEXT_PUBLIC_SATELLITE_PROVIDER ?? "").toLowerCase()
const preferredProviderEnv = explicitProviderEnv || defaultProviderEnv
const eosdaConfigured = process.env.NEXT_PUBLIC_EOSDA_CONFIGURED === "true"
const wantsEosda = preferredProviderEnv === "eosda" || (!preferredProviderEnv && eosdaConfigured)
const activeSatelliteProvider: SatelliteProvider = wantsEosda && EOSDA_TILE_URL ? "eosda" : "esri"

function buildSatelliteStyle(): StyleSpecification {
  const style: StyleSpecification = {
    version: 8,
    glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
    sources: {
      esri: {
        type: "raster",
        tiles: [ESRI_TILE_URL],
        tileSize: 256,
        attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
        maxzoom: 22,
      },
      transportation: {
        type: "raster",
        tiles: [TRANSPORT_TILE_URL],
        tileSize: 256,
        attribution: "Roads © Esri",
        maxzoom: 22,
      },
    },
    layers: [
      {
        id: "esri-base",
        type: "raster",
        source: "esri",
        minzoom: 0,
        maxzoom: 22,
        paint:
          activeSatelliteProvider === "eosda"
            ? {
                "raster-opacity": ["interpolate", ["linear"], ["zoom"], 12.5, 0, 14, 1],
              }
            : {},
      },
      {
        id: "transportation-layer",
        type: "raster",
        source: "transportation",
        minzoom: 6,
        maxzoom: 22,
        paint: {
          "raster-opacity": 0.6,
        },
      },
    ],
  }

  if (activeSatelliteProvider === "eosda" && EOSDA_TILE_URL) {
    style.sources.eosda = {
      type: "raster",
      tiles: [EOSDA_TILE_URL],
      tileSize: 256,
      attribution: "Imagery © EOS Data Analytics",
      maxzoom: 15,
    }
    style.layers.unshift({
      id: "eosda-base",
      type: "raster",
      source: "eosda",
      minzoom: 0,
      maxzoom: 15,
      paint: {
        "raster-opacity": ["interpolate", ["linear"], ["zoom"], 12, 1, 14, 0],
      },
    })
  }

  return style
}

const SATELLITE_STYLE = buildSatelliteStyle()

function fallbackPolygon(center: [number, number], sizeMeters = 150): GeoJSON.Polygon {
  const [lat, lng] = center
  const earthCircumference = 40075017
  const dLat = (sizeMeters / earthCircumference) * 360
  const dLng = dLat / Math.cos((lat * Math.PI) / 180)

  return {
    type: "Polygon",
    coordinates: [
      [
        [lng - dLng, lat - dLat],
        [lng + dLng, lat - dLat],
        [lng + dLng, lat + dLat],
        [lng - dLng, lat + dLat],
        [lng - dLng, lat - dLat],
      ],
    ],
  }
}

function computeCentroid(polygon: GeoJSON.Polygon): [number, number] {
  const coords = polygon.coordinates[0]
  let sumLat = 0
  let sumLng = 0
  let count = 0
  coords.forEach(([lng, lat]) => {
    sumLat += lat
    sumLng += lng
    count += 1
  })
  return [sumLat / count, sumLng / count]
}

function buildFeatureCollection(fields: FieldAnalytics[]): FeatureCollection<Polygon, InternalFeatureProperties> {
  const features = fields.map((field, index) => {
    let geometry = field.geometry ?? null
    let centroid = field.centroid ?? null

    if (!geometry) {
      const fallbackCenter: [number, number] =
        centroid ?? [(30.02 + index * 0.002) % 85, (31.23 + index * 0.002) % 180]
      geometry = fallbackPolygon(fallbackCenter)
    }

    if (!centroid) {
      centroid = computeCentroid(geometry)
    }

    const areaHa = geometry ? area(geometry) / 10_000 : null

    return {
      type: "Feature" as const,
      geometry,
      properties: {
        id: field.id,
        name: field.name,
        ndvi: field.ndvi ?? null,
        moisture: field.moisture ?? null,
        yieldPotential: field.yieldPotential ?? null,
        lastUpdated: field.lastUpdated ?? null,
        areaHa,
      },
    }
  })

  return {
    type: "FeatureCollection",
    features,
  }
}

function buildOutlineColorExpression(selectedFieldId?: string | null) {
  return [
    "case",
    ["==", ["get", "id"], selectedFieldId ?? ""],
    "#22d3ee",
    "#fb7185",
  ]
}

function buildOutlineWidthExpression(selectedFieldId?: string | null) {
  return [
    "case",
    ["==", ["get", "id"], selectedFieldId ?? ""],
    4,
    2,
  ]
}

export function FarmAnalyticsMap({
  fields = [],
  selectedFieldId,
  onFieldSelect,
  height = 520,
}: FarmAnalyticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [isReady, setIsReady] = useState(false)
  const clickHandlerRef = useRef<((event: maplibregl.MapLayerMouseEvent) => void) | null>(null)
  const [imageryCache, setImageryCache] = useState<
    Record<
      string,
      {
        imageUrl: string
        bounds: [number, number, number, number]
        capturedAt?: string
        sceneId?: string
      }
    >
  >({})
  const [imageryStatus, setImageryStatus] = useState<"idle" | "loading" | "error">("idle")
  const supabase = useMemo(() => createSupabaseBrowserClient(), [])

  const featureCollection = useMemo(() => buildFeatureCollection(fields), [fields])

  const defaultCenter = useMemo<[number, number]>(() => {
    if (featureCollection.features.length === 0) return [30.0444, 31.2357]
    const first = featureCollection.features[0]
    return computeCentroid(first.geometry)
  }, [featureCollection])
  const initialCenterRef = useRef<[number, number]>(defaultCenter)

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: SATELLITE_STYLE,
      center: initialCenterRef.current.slice().reverse() as [number, number],
      zoom: 12,
      maxZoom: activeSatelliteProvider === "eosda" ? 19 : 22,
      attributionControl: false,
    })

    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right")
    map.on("load", () => setIsReady(true))

    return () => {
      if (clickHandlerRef.current) {
        map.off("click", "field-fill", clickHandlerRef.current)
        clickHandlerRef.current = null
      }
      map.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!isReady || !mapRef.current) return
    const map = mapRef.current

    if (!map.getSource("fields-polygons")) {
      map.addSource("fields-polygons", {
        type: "geojson",
        data: featureCollection,
      })
    }

    if (!map.getLayer("field-fill")) {
      map.addLayer({
        id: "field-fill",
        type: "fill",
        source: "fields-polygons",
        paint: {
          "fill-color": [
            "case",
            ["has", "ndvi"],
            [
              "interpolate",
              ["linear"],
              ["coalesce", ["get", "ndvi"], 0],
              0,
              "#ef4444",
              0.4,
              "#fbbf24",
              0.7,
              "#34d399",
              1,
              "#22c55e",
            ],
            "#0ea5e9",
          ],
          "fill-opacity": 0.45,
        },
      })
    }

    if (!map.getLayer("field-outline")) {
      map.addLayer({
        id: "field-outline",
        type: "line",
        source: "fields-polygons",
        paint: {
          "line-color": buildOutlineColorExpression(selectedFieldId),
          "line-width": buildOutlineWidthExpression(selectedFieldId),
        },
      })
    }

    if (!clickHandlerRef.current && onFieldSelect) {
      const handler = (event: any) => {
        const feature = event.features?.[0]
        if (feature?.properties?.id) {
          onFieldSelect(String(feature.properties.id))
        }
      }
      map.on("click", "field-fill", handler)
      clickHandlerRef.current = handler
    }
  }, [featureCollection, isReady, onFieldSelect, selectedFieldId])

  useEffect(() => {
    if (!isReady || !mapRef.current) return
    const map = mapRef.current
    const source = map.getSource("fields-polygons") as maplibregl.GeoJSONSource | undefined
    if (source) {
      source.setData(featureCollection)
    }

    if (selectedFieldId) {
      const targetFeature = featureCollection.features.find(
        (feature) => feature.properties?.id === selectedFieldId,
      )
      if (targetFeature) {
        const bounds = new maplibregl.LngLatBounds()
        targetFeature.geometry.coordinates[0].forEach(([lng, lat]) => bounds.extend([lng, lat]))
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: 60, duration: 600 })
        }
      }
    }
  }, [featureCollection, isReady, selectedFieldId])

  useEffect(() => {
    if (!isReady || !mapRef.current) return
    const map = mapRef.current
    if (map.getLayer("field-outline")) {
      map.setPaintProperty("field-outline", "line-color", buildOutlineColorExpression(selectedFieldId))
      map.setPaintProperty("field-outline", "line-width", buildOutlineWidthExpression(selectedFieldId))
    }
  }, [isReady, selectedFieldId])

  useEffect(() => {
    if (!isReady || !mapRef.current) return
    const map = mapRef.current
    if (defaultCenter) {
      const [lat, lng] = defaultCenter
      map.flyTo({ center: [lng, lat], essential: false, zoom: Math.max(map.getZoom(), 9) })
    }
  }, [defaultCenter, isReady])

  useEffect(() => {
    if (!isReady || !mapRef.current || !selectedFieldId) return
    const overlay = imageryCache[selectedFieldId]
    const map = mapRef.current

    if (!overlay) {
      if (map.getLayer("field-imagery-layer")) {
        map.removeLayer("field-imagery-layer")
      }
      if (map.getSource("field-imagery")) {
        map.removeSource("field-imagery")
      }
      return
    }

    const coordinates: [number, number][] = [
      [overlay.bounds[0], overlay.bounds[3]],
      [overlay.bounds[2], overlay.bounds[3]],
      [overlay.bounds[2], overlay.bounds[1]],
      [overlay.bounds[0], overlay.bounds[1]],
    ]

    if (map.getLayer("field-imagery-layer")) {
      map.removeLayer("field-imagery-layer")
    }
    if (map.getSource("field-imagery")) {
      map.removeSource("field-imagery")
    }

    map.addSource("field-imagery", {
      type: "image",
      url: overlay.imageUrl,
      coordinates,
    })

    map.addLayer(
      {
        id: "field-imagery-layer",
        type: "raster",
        source: "field-imagery",
        paint: {
          "raster-opacity": 0.85,
        },
      },
      "field-fill",
    )
  }, [imageryCache, isReady, selectedFieldId])

  useEffect(() => {
    if (!selectedFieldId) return
    const selected = fields.find((field) => field.id === selectedFieldId)
    const geometry = selected?.geometry ?? null
    if (!geometry) return

    const polygon = geometry.coordinates?.[0]
    if (!polygon) return

    let cancelled = false

    const loadSnapshot = async () => {
      let hasSnapshot = false

      try {
        const { data, error } = await supabase
          .from("field_satellite_snapshots")
          .select("field_id, scene_id, image_url, bounds, captured_at")
          .eq("field_id", selected.id)
          .order("captured_at", { ascending: false, nullsLast: false })
          .limit(1)
          .maybeSingle()

        if (!cancelled && !error && data?.image_url && Array.isArray(data.bounds) && data.bounds.length === 4) {
          hasSnapshot = true
          setImageryCache((prev) => ({
            ...prev,
            [selected.id]: {
              imageUrl: data.image_url,
              bounds: data.bounds as [number, number, number, number],
              capturedAt: data.captured_at ?? undefined,
              sceneId: data.scene_id ?? undefined,
            },
          }))
          setImageryStatus("idle")
        }
      } catch (error) {
        console.error("[FarmAnalyticsMap] Supabase snapshot fetch error:", error)
      }

      if (cancelled) return
      if (hasSnapshot) {
        return
      }

      setImageryStatus("loading")

      try {
        const response = await fetch("/api/eosda/imagery", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            fieldId: selected.id,
            polygon,
          }),
        })

        if (!response.ok) {
          throw new Error(await response.text())
        }

        const payload = await response.json()
        const snapshot = payload?.snapshot

        let imageUrl: string | undefined
        let boundsArray: [number, number, number, number] | undefined
        let capturedAt: string | undefined = snapshot?.capturedAt ?? payload?.capturedAt ?? payload?.imagery?.renderedAt
        let sceneId: string | undefined = snapshot?.sceneId ?? payload?.sceneId

        if (snapshot?.imageUrl && Array.isArray(snapshot.bounds) && snapshot.bounds.length === 4) {
          imageUrl = snapshot.imageUrl
          boundsArray = snapshot.bounds as [number, number, number, number]
        } else if (payload?.imagery?.imageUrl && Array.isArray(payload.imagery.bounds) && payload.imagery.bounds.length === 4) {
          imageUrl = payload.imagery.imageUrl
          boundsArray = payload.imagery.bounds as [number, number, number, number]
        } else if (payload?.imagery?.imageUrl && Array.isArray(payload.imagery.bbox) && payload.imagery.bbox.length === 4) {
          imageUrl = payload.imagery.imageUrl
          boundsArray = payload.imagery.bbox as [number, number, number, number]
        }

        if (!imageUrl || !boundsArray) {
          throw new Error("Invalid imagery payload")
        }

        setImageryCache((prev) => ({
          ...prev,
          [selected.id]: {
            imageUrl,
            bounds: boundsArray,
            capturedAt,
            sceneId,
          },
        }))
        setImageryStatus("idle")
      } catch (error) {
        console.error("[FarmAnalyticsMap] EOSDA imagery error:", error)
        setImageryStatus("error")
      }
    }

    void loadSnapshot()

    return () => {
      cancelled = true
    }
  }, [fields, selectedFieldId, supabase])

  return (
    <div className="relative w-full">
      <div
        ref={mapContainerRef}
        className="w-full overflow-hidden rounded-3xl border border-white/10 shadow-3xl"
        style={{ height }}
      />
      {imageryStatus === "loading" && (
        <div className="pointer-events-none absolute right-4 top-4 rounded-full border border-white/20 bg-black/50 px-3 py-1 text-xs text-white">
          جارٍ تحميل صور الأقمار الصناعية عالية الدقة…
        </div>
      )}
      {imageryStatus === "error" && (
        <div className="pointer-events-none absolute right-4 top-4 rounded-full border border-red-400/40 bg-red-500/20 px-3 py-1 text-xs text-red-100">
          تعذر تحميل صور EOSDA، تم الإبقاء على الخريطة الحالية.
        </div>
      )}
    </div>
  )
}
