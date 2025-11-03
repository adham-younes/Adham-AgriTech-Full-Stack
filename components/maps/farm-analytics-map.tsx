"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import maplibregl from "maplibre-gl"
import type { FeatureCollection, Polygon } from "geojson"
import area from "@turf/area"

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

interface InternalFeatureProperties {
  id: string
  name: string
  ndvi: number | null
  moisture: number | null
  yieldPotential: number | null
  lastUpdated: string | null
  areaHa: number | null
}

const SATELLITE_STYLE = "https://demotiles.maplibre.org/style.json"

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

export function FarmAnalyticsMap({
  fields = [],
  selectedFieldId,
  onFieldSelect,
  height = 520,
}: FarmAnalyticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const [isReady, setIsReady] = useState(false)

  const featureCollection = useMemo(() => buildFeatureCollection(fields), [fields])

  const defaultCenter = useMemo<[number, number]>(() => {
    if (featureCollection.features.length === 0) return [30.0444, 31.2357]
    const first = featureCollection.features[0]
    return computeCentroid(first.geometry)
  }, [featureCollection])

  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: SATELLITE_STYLE,
      center: defaultCenter.slice().reverse() as [number, number],
      zoom: 12,
      attributionControl: false,
    })

    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-right")

    map.on("load", () => {
      map.addSource("fields-polygons", {
        type: "geojson",
        data: featureCollection,
      })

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

      map.addLayer({
        id: "field-outline",
        type: "line",
        source: "fields-polygons",
        paint: {
          "line-color": [
            "case",
            ["==", ["get", "id"], selectedFieldId ?? ""],
            "#22d3ee",
            "#fb7185",
          ],
          "line-width": [
            "case",
            ["==", ["get", "id"], selectedFieldId ?? ""],
            4,
            2,
          ],
        },
      })

      map.on("click", "field-fill", (event) => {
        const feature = event.features?.[0]
        if (feature?.properties?.id && onFieldSelect) {
          onFieldSelect(String(feature.properties.id))
        }
      })

      setIsReady(true)
    })

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [defaultCenter, featureCollection, onFieldSelect, selectedFieldId])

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

  return (
    <div
      ref={mapContainerRef}
      className="w-full overflow-hidden rounded-3xl border border-white/10 shadow-3xl"
      style={{ height }}
    />
  )
}
