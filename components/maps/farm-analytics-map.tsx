"use client"

import { useEffect, useRef } from "react"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { demoFields } from "@/lib/maps/demo-fields"

interface FarmAnalyticsMapProps {
  selectedFieldId?: string | null
  onFieldSelect?: (fieldId: string) => void
  height?: number
}

export function FarmAnalyticsMap({ selectedFieldId, onFieldSelect, height = 520 }: FarmAnalyticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const mapReadyRef = useRef(false)

  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: demoFields[0]?.center ?? [31.2357, 30.0444],
      zoom: 11,
      pitch: 55,
      bearing: -20,
      antialias: true,
    })

    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right")

    map.on("load", () => {
      mapReadyRef.current = true

      map.addSource("terrain-dem", {
        type: "raster-dem",
        url: "https://demotiles.maplibre.org/terrain-dem/tiles.json",
        tileSize: 256,
        maxzoom: 14,
      })

      map.setTerrain({ source: "terrain-dem", exaggeration: 1.4 })

      if (!map.getLayer("sky")) {
        map.addLayer({
          id: "sky",
          type: "sky",
          paint: {
            "sky-type": "atmosphere",
            "sky-atmosphere-sun": [0.0, 0.0],
            "sky-atmosphere-sun-intensity": 15,
          },
        })
      }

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
    }
  }, [onFieldSelect])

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

