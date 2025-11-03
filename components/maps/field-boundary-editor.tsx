"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import maplibregl, { type StyleSpecification } from "maplibre-gl"
import area from "@turf/area"
import type { FeatureCollection } from "geojson"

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

const ESRI_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
const TRANSPORT_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"

const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    satellite: {
      type: "raster",
      tiles: [ESRI_TILE_URL],
      tileSize: 256,
      attribution: "Imagery © Esri, Maxar, Earthstar Geographics",
    },
    transportation: {
      type: "raster",
      tiles: [TRANSPORT_TILE_URL],
      tileSize: 256,
      attribution: "Roads © Esri",
    },
  },
  layers: [
    {
      id: "satellite-layer",
      type: "raster",
      source: "satellite",
      minzoom: 0,
      maxzoom: 20,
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

const DRAW_SCRIPT_SRC = "/vendor/mapbox-gl-draw.js"
const DRAW_STYLESHEET_HREF = "/vendor/mapbox-gl-draw.css"

declare global {
  interface Window {
    MapboxDraw?: any
  }
}

function ensureMapboxDraw(): Promise<any> {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined") {
      resolve(null)
      return
    }

    if (!document.querySelector('link[data-mapbox-draw-css="true"]')) {
      const link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = DRAW_STYLESHEET_HREF
      link.dataset.mapboxDrawCss = "true"
      document.head.appendChild(link)
    }

    if (window.MapboxDraw) {
      resolve(window.MapboxDraw)
      return
    }

    const finalize = () => {
      if (window.MapboxDraw) {
        resolve(window.MapboxDraw)
      } else {
        reject(new Error("MapboxDraw script loaded but constructor missing"))
      }
    }

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-mapbox-draw="true"]')
    if (existingScript) {
      existingScript.addEventListener("load", finalize, { once: true })
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Failed to load Mapbox Draw script")),
        { once: true },
      )
      return
    }

    const script = document.createElement("script")
    script.src = DRAW_SCRIPT_SRC
    script.async = true
    script.dataset.mapboxDraw = "true"
    script.onload = finalize
    script.onerror = () => reject(new Error("Failed to load Mapbox Draw script"))
    document.head.appendChild(script)
  })
}

function polygonsEqual(a: Geometry, b: Geometry): boolean {
  if (!a && !b) return true
  if (!a || !b) return false
  const ringA = a.coordinates?.[0] ?? []
  const ringB = b.coordinates?.[0] ?? []
  if (ringA.length !== ringB.length) return false
  for (let i = 0; i < ringA.length; i += 1) {
    const [ax, ay] = ringA[i] ?? []
    const [bx, by] = ringB[i] ?? []
    if (Math.abs(ax - bx) > 1e-9 || Math.abs(ay - by) > 1e-9) {
      return false
    }
  }
  return true
}

function polygonToFeatureCollection(polygon: GeoJSON.Polygon): FeatureCollection<GeoJSON.Polygon> {
  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        geometry: polygon,
        properties: {},
      },
    ],
  }
}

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
  const drawRef = useRef<any>(null)
  const updateHandlerRef = useRef<((event: any) => void) | null>(null)

  const [currentArea, setCurrentArea] = useState<number | null>(null)
  const [drawReady, setDrawReady] = useState(false)

  const onChangeRef = useRef(onChange)
  const onAreaChangeRef = useRef(onAreaChange)
  const lastPolygonRef = useRef<Geometry>(value ?? null)
  const initialValueRef = useRef<Geometry>(value ?? null)

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  useEffect(() => {
    onAreaChangeRef.current = onAreaChange
  }, [onAreaChange])

  const mapHeightStyle = useMemo(
    () => (typeof height === "number" ? `${height}px` : height),
    [height],
  )

  const initialCenterRef = useRef<[number, number]>(
    (initialValueRef.current?.coordinates?.[0]?.[0] as [number, number]) ??
      (initialCenter as [number, number]) ??
      DEFAULT_CENTER,
  )
  const initialZoomRef = useRef(initialZoom)

  useEffect(() => {
    if (!mapContainerRef.current) return
    let isCancelled = false

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: SATELLITE_STYLE,
      center: initialCenterRef.current,
      zoom: initialValueRef.current ? initialZoomRef.current : 9,
      attributionControl: false,
    })

    map.doubleClickZoom.disable()
    mapRef.current = map
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: false }), "top-left")

    const initializeDraw = async () => {
      try {
        const DrawConstructor = await ensureMapboxDraw()
        if (!DrawConstructor || isCancelled || !mapRef.current) return

        const draw = new DrawConstructor({
          displayControlsDefault: false,
          controls: {
            polygon: true,
            trash: true,
          },
          defaultMode: "draw_polygon",
          styles: drawStyles,
        })

        drawRef.current = draw
        mapRef.current.addControl(draw, "top-right")

        const handleUpdate = () => {
          if (!drawRef.current) return
          const data = drawRef.current.getAll()
          if (!data?.features?.length) {
            setCurrentArea(null)
            lastPolygonRef.current = null
            onChangeRef.current?.(null)
            onAreaChangeRef.current?.(null)
            return
          }

          const feature = data.features[0]
          if (feature.geometry?.type === "Polygon") {
            const polygonGeometry = feature.geometry as GeoJSON.Polygon
            lastPolygonRef.current = polygonGeometry
            const polygonArea = area(feature)
            setCurrentArea(polygonArea)
            onChangeRef.current?.(polygonGeometry)
            onAreaChangeRef.current?.(polygonArea)
          }
        }

        updateHandlerRef.current = handleUpdate

        mapRef.current.on("draw.create", handleUpdate)
        mapRef.current.on("draw.update", handleUpdate)
        mapRef.current.on("draw.delete", handleUpdate)

        setDrawReady(true)

        const initialValue = initialValueRef.current
        if (initialValue) {
          const fc = polygonToFeatureCollection(initialValue)
          draw.add(fc)
          lastPolygonRef.current = initialValue

          const bounds = new maplibregl.LngLatBounds()
          initialValue.coordinates[0]?.forEach((coord) => bounds.extend(coord as [number, number]))
          if (bounds.isValid()) {
            mapRef.current.fitBounds(bounds, { padding: 40, duration: 0 })
          }

          const initialArea = area(initialValue)
          setCurrentArea(initialArea)
          onAreaChangeRef.current?.(initialArea)
        }
      } catch (error) {
        console.error("[FieldBoundaryEditor] Failed to initialize drawing tools:", error)
      }
    }

    map.on("load", initializeDraw)

    return () => {
      isCancelled = true
      map.off("load", initializeDraw)

      if (mapRef.current && updateHandlerRef.current) {
        mapRef.current.off("draw.create", updateHandlerRef.current)
        mapRef.current.off("draw.update", updateHandlerRef.current)
        mapRef.current.off("draw.delete", updateHandlerRef.current)
      }

      if (mapRef.current && drawRef.current) {
        mapRef.current.removeControl(drawRef.current)
      }

      map.remove()
      mapRef.current = null
      drawRef.current = null
      updateHandlerRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!drawReady || !drawRef.current) return
    if (polygonsEqual(value, lastPolygonRef.current)) return

    drawRef.current.deleteAll()

    if (value) {
      const fc = polygonToFeatureCollection(value)
      drawRef.current.add(fc)
      lastPolygonRef.current = value

      const bounds = new maplibregl.LngLatBounds()
      value.coordinates[0]?.forEach((coord) => bounds.extend(coord as [number, number]))
      if (mapRef.current && bounds.isValid()) {
        mapRef.current.fitBounds(bounds, { padding: 40, duration: 400 })
      }

      const polygonArea = area(value)
      setCurrentArea(polygonArea)
      onAreaChangeRef.current?.(polygonArea)
    } else {
      lastPolygonRef.current = null
      setCurrentArea(null)
      onAreaChangeRef.current?.(null)
    }
  }, [drawReady, value])

  const instructions =
    lang === "ar"
      ? [
          "انقر على زر المضلع لبدء الرسم (الخيار الأول في أعلى الخريطة).",
          "ارسم نقاطًا حول حدود الحقل ثم انقر نقرتين أو استخدم زر الحذف لإنهاء الشكل.",
          "استخدم زر الحذف لإزالة الحدود وإعادة المحاولة عند الحاجة.",
        ]
      : [
          "Select the polygon tool to start drawing (first button on the map toolbar).",
          "Click around the field boundary and double-click or use the trash icon to finish.",
          "Use the trash icon to clear the boundary and draw again if needed.",
        ]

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
        <p className="font-semibold text-primary">
          {lang === "ar" ? "إرشادات رسم حدود الحقل" : "How to define your field"}
        </p>
        <ul className="mt-2 list-disc space-y-1 ps-6 text-muted-foreground">
          {instructions.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-medium text-primary">
        {areaLabel}
      </div>
      {!drawReady && (
        <div className="rounded-xl border border-orange-400/30 bg-orange-500/10 px-4 py-2 text-sm text-orange-200">
          {lang === "ar"
            ? "جاري تحميل أدوات الرسم... قد يستغرق الأمر لحظات قليلة."
            : "Loading drawing tools… this may take a moment."}
        </div>
      )}
    </div>
  )
}
