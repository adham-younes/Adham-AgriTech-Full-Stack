"use client"

import { useEffect, useMemo, useRef } from "react"
import maplibregl, { type StyleSpecification } from "maplibre-gl"
import { demoFields } from "@/lib/maps/demo-fields"

interface FarmAnalyticsMapProps {
  selectedFieldId?: string | null
  onFieldSelect?: (fieldId: string) => void
  height?: number
}

const EOSDA_TILE_KEY =
  process.env.NEXT_PUBLIC_EOSDA_TILE_API_KEY ?? process.env.NEXT_PUBLIC_EOSDA_API_KEY
const DEFAULT_PROVIDER = (
  process.env.NEXT_PUBLIC_SATELLITE_PROVIDER ??
  process.env.NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER ??
  (EOSDA_TILE_KEY ? "eosda" : "esri")
).toLowerCase()

const ESRI_TILE_URL =
  "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"

const provider =
  DEFAULT_PROVIDER === "eosda" && EOSDA_TILE_KEY
    ? "eosda"
    : DEFAULT_PROVIDER === "esri"
      ? "esri"
      : EOSDA_TILE_KEY
        ? "eosda"
        : "esri"

const satelliteTiles =
  provider === "eosda" && EOSDA_TILE_KEY
    ? `https://tiles.eosda.com/v1/satellite/{z}/{x}/{y}?apikey=${EOSDA_TILE_KEY}`
    : ESRI_TILE_URL

const satelliteAttribution =
  provider === "eosda"
    ? "Imagery © EOS Data Analytics"
    : "Imagery © Esri, Maxar, Earthstar Geographics"

export function FarmAnalyticsMap({ selectedFieldId, onFieldSelect, height = 520 }: FarmAnalyticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const mapReadyRef = useRef(false)
  const usingFallbackRef = useRef(provider !== "eosda")

  const styleSpecification = useMemo<StyleSpecification | string>(() => {
    if (!satelliteTiles) {
      return "https://demotiles.maplibre.org/style.json"
    }

    return {
      version: 8,
      glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
      sources: {
        satellite: {
          type: "raster",
          tiles: [satelliteTiles],
          tileSize: 256,
          attribution: satelliteAttribution,
        },
      },
      layers: [
        {
          id: "satellite-base",
          type: "raster",
          source: "satellite",
          minzoom: 0,
          maxzoom: 22,
        },
      ],
    }
  }, [])

  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: styleSpecification,
      center: demoFields[0]?.center ?? [31.2357, 30.0444],
      zoom: 11,
      pitch: 55,
      bearing: -20,
      antialias: true,
    })

    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right")

    map.on("error", (event) => {
      if (
        provider === "eosda" &&
        !usingFallbackRef.current &&
        (event?.sourceId === "satellite" || event?.source?.id === "satellite")
      ) {
        const satelliteSource = map.getSource("satellite") as (maplibregl.RasterSource & {
          setTiles?: (tiles: string[]) => void
        }) | undefined

        if (satelliteSource?.setTiles) {
          console.warn("[FarmAnalyticsMap] EOSDA tiles unavailable, switching to Esri fallback")
          satelliteSource.setTiles([ESRI_TILE_URL])
          usingFallbackRef.current = true
          map.triggerRepaint()
        }
      }
    })

    map.on("styledata", () => {
      if (provider === "esri" || usingFallbackRef.current) {
        map.setPaintProperty("satellite-base", "raster-brightness-max", 1.05)
        map.setPaintProperty("satellite-base", "raster-contrast", 0.05)
      }
    })

    map.on("load", () => {
      mapReadyRef.current = true

      if (satelliteTiles) {
        map.setFog({
          "range": [0.5, 10],
          "color": "rgba(11, 25, 45, 0.6)",
          "horizon-blend": 0.15,
        })
      }

      // Note: Terrain disabled as demo tiles may not be available
      // Uncomment and configure with valid terrain source if needed
      // map.addSource("terrain-dem", {
      //   type: "raster-dem",
      //   url: "https://demotiles.maplibre.org/terrain-tiles/tiles.json",
      //   tileSize: 256,
      //   maxzoom: 14,
      // })
      // map.setTerrain({ source: "terrain-dem", exaggeration: 1.4 })

      const geojson = {
        type: "FeatureCollection" as const,
        features: demoFields.map((field) => ({
          type: "Feature" as const,
          id: field.id,
          properties: {
            id: field.id,
            name: field.name,
            crop: field.crop,
            ndvi: field.ndvi,
            health: field.health,
            yield: field.yieldPotential,
          },
          geometry: {
            type: "Polygon" as const,
            coordinates: [field.polygon],
          },
        })),
      }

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
      usingFallbackRef.current = provider !== "eosda"
    }
  }, [onFieldSelect, styleSpecification])

  useEffect(() => {
    if (!mapRef.current || !mapReadyRef.current) return
    const map = mapRef.current
    if (map.getLayer("field-selected")) {
      map.setFilter("field-selected", ["==", ["get", "id"], selectedFieldId ?? ""])
    }

    const field = demoFields.find((item) => item.id === selectedFieldId)
    if (field) {
      map.easeTo({
        center: field.center,
        zoom: 13,
        duration: 900,
        essential: true,
      })
    }
  }, [selectedFieldId])

  return <div ref={mapContainerRef} className="w-full rounded-3xl border border-white/10" style={{ height }} />
}

