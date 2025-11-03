"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import maplibregl from "maplibre-gl"
// @ts-expect-error - mapbox-gl-draw types are limited but compatible with maplibre
import MapboxDraw from "mapbox-gl-draw"
import "@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css"
import area from "@turf/area"
import { featureCollection, polygon as turfPolygon } from "@turf/helpers"

type Geometry = GeoJSON.Polygon | null

interface FieldBoundaryEditorProps {
  value?: Geometry
  onChange?: (value: Geometry) => void
  onAreaChange?: (areaSqMeters: number | null) => void
  initialCenter?: [number, number]
  initialZoom?: number
  height?: number | string
  lang?: "ar" | "en"
}

const DEFAULT_CENTER: [number, number] = [30.0444, 31.2357]

const drawStyles = [
  {
    id: "gl-draw-polygon-fill",
    type: "fill",
    filter: ["all", ["==", "$type", "Polygon"], ["!=", "mode", "static"]],
    paint: {
      "fill-color": "#22c55e",
      "fill-outline-color": "#15803d",
      "fill-opacity": 0.1,
    },
  },
  {
    id: "gl-draw-polygon-stroke-active",
    type: "line",
    filter: ["all", ["==", "$type", "Polygon"], ["!=", "mode", "static"]],
    layout: {
      "line-cap": "round",
      "line-join": "round",
    },
    paint: {
      "line-color": "#22c55e",
      "line-dasharray": [0.2, 2],
      "line-width": 2.5,
    },
  },
]

export function FieldBoundaryEditor({
  value = null,
  onChange,
  onAreaChange,
  initialCenter,
  initialZoom = 12,
  height = 360,
  lang = "ar",
}: FieldBoundaryEditorProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<maplibregl.Map | null>(null)
  const drawRef = useRef<MapboxDraw | null>(null)
  const [currentArea, setCurrentArea] = useState<number | null>(null)

  const mapHeightStyle = useMemo(
    () => (typeof height === "number" ? `${height}px` : height),
    [height],
  )

  useEffect(() => {
    if (!mapContainerRef.current) return

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: initialCenter ?? value?.coordinates?.[0]?.[0] ?? DEFAULT_CENTER,
      zoom: value ? initialZoom : 9,
      attributionControl: false,
    })

    mapRef.current = map

    const draw = new MapboxDraw({
      displayControlsDefault: false,
      controls: {
        polygon: true,
        trash: true,
      },
      defaultMode: "draw_polygon",
      styles: drawStyles,
    })
    drawRef.current = draw
    map.addControl(draw, "top-right")
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-left")

    const handleUpdate = () => {
      const data = draw.getAll()
      if (!data.features.length) {
        setCurrentArea(null)
        onChange?.(null)
        onAreaChange?.(null)
        return
      }
      const feature = data.features[0]
      if (feature.geometry.type === "Polygon") {
        const polyArea = area(feature)
        setCurrentArea(polyArea)
        onChange?.(feature.geometry as GeoJSON.Polygon)
        onAreaChange?.(polyArea)
      }
    }

    map.on("draw.create", handleUpdate)
    map.on("draw.update", handleUpdate)
    map.on("draw.delete", handleUpdate)

    if (value) {
      const fc = featureCollection([value])
      draw.add(fc)
      const bounds = new maplibregl.LngLatBounds()
      value.coordinates[0].forEach((coord) => bounds.extend(coord as [number, number]))
      if (bounds.isValid()) {
        map.once("load", () => {
          map.fitBounds(bounds, { padding: 40, duration: 0 })
        })
      }
      setCurrentArea(area(value))
      onAreaChange?.(area(value))
    }

    return () => {
      map.remove()
      mapRef.current = null
      drawRef.current = null
    }
  }, [initialCenter, initialZoom, onChange, value])

  const instructions = lang === "ar"
    ? [
        "انقر لرسم نقاط حول الحقل",
        "انقر مرتين لإنهاء الرسم",
        "استخدم الأزرار للتعديل أو الحذف",
      ]
    : ["Click to drop boundary points", "Double click to close the field", "Use controls to edit or delete"]

  const areaLabel = (() => {
    if (!currentArea) return lang === "ar" ? "لم يتم تحديد مساحة" : "No area defined"
    const hectares = currentArea / 10_000
    const acres = currentArea / 4046.86
    const feddan = currentArea / 4200
    if (lang === "ar") {
      return `المساحة: ${hectares.toFixed(2)} هكتار / ${feddan.toFixed(2)} فدان / ${acres.toFixed(2)} فدان إنجليزي`
    }
    return `Area: ${hectares.toFixed(2)} ha / ${acres.toFixed(2)} acres / ${feddan.toFixed(2)} feddan`
  })()

  return (
    <div className="space-y-3">
      <div
        ref={mapContainerRef}
        className="overflow-hidden rounded-xl border border-primary/30 shadow-lg"
        style={{ height: mapHeightStyle }}
      />
      <div className="rounded-xl border border-dashed border-primary/40 bg-background/40 p-4 text-sm leading-relaxed">
        <p className="font-semibold text-primary">{lang === "ar" ? "إرشادات رسم حدود الحقل" : "How to define your field"}</p>
        <ul className="mt-2 list-disc space-y-1 ps-6 text-muted-foreground">
          {instructions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
        {areaLabel}
      </div>
    </div>
  )
}
