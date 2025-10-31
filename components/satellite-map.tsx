"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import maplibregl, { type Map } from "maplibre-gl"
import "maplibregl/dist/maplibre-gl.css"
import { useAppLanguage } from "@/components/language-provider"
import type { TranslationKey } from "@/lib/i18n/translations"

export interface SatelliteField {
  id: string
  name: { ar: string; en: string }
  crop: { ar: string; en: string }
  centroid: [number, number] // [lng, lat]
  polygon: [number, number][]
  areaHectares: number
  health: number
  analysis: {
    ndvi: number
    moisture: number
    soilHealth: number
    yieldPotential: number
  }
  recommendedAction: { ar: string; en: string }
  alerts: { ar: string; en: string }[]
  irrigationNeeded: boolean
  lastUpdated: string
}

export const SATELLITE_FIELDS: SatelliteField[] = [
  {
    id: "field-alpha",
    name: { ar: "حقل ألفا", en: "Field Alpha" },
    crop: { ar: "قمح", en: "Wheat" },
    centroid: [31.2352, 30.0449],
    polygon: [
      [31.2338, 30.0458],
      [31.2364, 30.0458],
      [31.2364, 30.0438],
      [31.2338, 30.0438],
      [31.2338, 30.0458],
    ],
    areaHectares: 2.6,
    health: 85,
    analysis: {
      ndvi: 0.85,
      moisture: 0.62,
      soilHealth: 0.78,
      yieldPotential: 0.91,
    },
    recommendedAction: {
      ar: "استمر في الري بالتنقيط خلال 3 أيام مع مراقبة الرطوبة يومياً.",
      en: "Continue drip irrigation within the next 3 days and monitor moisture daily.",
    },
    alerts: [
      {
        ar: "مستوى الرطوبة متوسط، يُفضل المراقبة خلال الأسبوع الحالي.",
        en: "Moderate soil moisture, monitor closely this week.",
      },
    ],
    irrigationNeeded: false,
    lastUpdated: "2025-01-21T09:15:00Z",
  },
  {
    id: "field-beta",
    name: { ar: "حقل بيتا", en: "Field Beta" },
    crop: { ar: "ذرة", en: "Corn" },
    centroid: [31.2482, 30.0521],
    polygon: [
      [31.2466, 30.0532],
      [31.2496, 30.0532],
      [31.2496, 30.0509],
      [31.2466, 30.0509],
      [31.2466, 30.0532],
    ],
    areaHectares: 3.1,
    health: 72,
    analysis: {
      ndvi: 0.72,
      moisture: 0.48,
      soilHealth: 0.66,
      yieldPotential: 0.74,
    },
    recommendedAction: {
      ar: "زيادة الري بالتنقيط لمدة 40 دقيقة، وإضافة سماد نيتروجين خفيف.",
      en: "Increase drip irrigation by 40 minutes and apply a light nitrogen supplement.",
    },
    alerts: [
      {
        ar: "انخفاض ملحوظ في الرطوبة، يلزم ري تكميلي خلال 24 ساعة.",
        en: "Notable drop in moisture levels. Apply supplemental irrigation within 24 hours.",
      },
    ],
    irrigationNeeded: true,
    lastUpdated: "2025-01-21T09:45:00Z",
  },
  {
    id: "field-gamma",
    name: { ar: "حقل جاما", en: "Field Gamma" },
    crop: { ar: "أرز", en: "Rice" },
    centroid: [31.2215, 30.0369],
    polygon: [
      [31.2199, 30.0379],
      [31.2231, 30.0379],
      [31.2231, 30.0359],
      [31.2199, 30.0359],
      [31.2199, 30.0379],
    ],
    areaHectares: 1.8,
    health: 91,
    analysis: {
      ndvi: 0.91,
      moisture: 0.83,
      soilHealth: 0.88,
      yieldPotential: 0.93,
    },
    recommendedAction: {
      ar: "تحقق من انتظام التصريف وتابع مؤشرات الأمراض الفطرية.",
      en: "Check drainage consistency and monitor for fungal disease indicators.",
    },
    alerts: [],
    irrigationNeeded: false,
    lastUpdated: "2025-01-21T08:55:00Z",
  },
]

interface SatelliteMapProps {
  height?: string
  selectedFieldId?: string | null
  onFieldSelect?: (field: SatelliteField | null) => void
  onLocationSelect?: (lat: number, lng: number) => void
}

const buildFieldsGeoJson = () => ({
  type: "FeatureCollection" as const,
  features: SATELLITE_FIELDS.map((field) => ({
    type: "Feature" as const,
    id: field.id,
    properties: {
      id: field.id,
      health: field.health,
      name_ar: field.name.ar,
      name_en: field.name.en,
      crop_ar: field.crop.ar,
      crop_en: field.crop.en,
      centroid: field.centroid,
      height: field.health * 4 + 30,
      lastUpdated: field.lastUpdated,
    },
    geometry: {
      type: "Polygon" as const,
      coordinates: [field.polygon],
    },
  })),
})

const renderPopupHtml = (field: SatelliteField, language: "ar" | "en", translate: (key: TranslationKey) => string) => {
  const crop = field.crop[language]
  const name = field.name[language]
  const updated = new Date(field.lastUpdated).toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
    hour12: false,
  })

  return `
    <div class="text-sm leading-relaxed min-w-[220px]">
      <h3 class="font-semibold text-base mb-2">${name}</h3>
      <div class="space-y-1">
        <p><strong>${translate("satellitePopupCrop")}:</strong> ${crop}</p>
        <p><strong>${translate("satellitePopupHealth")}:</strong> ${field.health}%</p>
        <p><strong>${translate("satelliteLastUpdated")}:</strong> ${updated}</p>
      </div>
    </div>
  `
}

export function SatelliteMap({
  height = "520px",
  selectedFieldId,
  onFieldSelect,
  onLocationSelect,
}: SatelliteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<Map | null>(null)
  const popupRef = useRef<maplibregl.Popup | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [activeFieldId, setActiveFieldId] = useState<string | null>(selectedFieldId ?? null)
  const { language, t } = useAppLanguage()
  const languageRef = useRef(language)
  const translateRef = useRef(t)
  const onFieldSelectRef = useRef(onFieldSelect)
  const onLocationSelectRef = useRef(onLocationSelect)

  const geoJson = useMemo(() => buildFieldsGeoJson(), [])

  useEffect(() => {
    languageRef.current = language
  }, [language])

  useEffect(() => {
    translateRef.current = t
  }, [t])

  useEffect(() => {
    onFieldSelectRef.current = onFieldSelect
  }, [onFieldSelect])

  useEffect(() => {
    onLocationSelectRef.current = onLocationSelect
  }, [onLocationSelect])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return
    }

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: "https://demotiles.maplibre.org/style.json",
      center: [31.2357, 30.0444],
      zoom: 12,
      pitch: 60,
      bearing: -30,
      antialias: true,
    })

    mapRef.current = map

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right")
    map.addControl(new maplibregl.FullscreenControl(), "top-right")
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }))

    map.on("load", () => {
      setMapLoaded(true)

      map.addSource("terrain", {
        type: "raster-dem",
        url: "https://demotiles.maplibre.org/terrain-tiles/tiles.json",
        tileSize: 256,
        maxzoom: 14,
      })

      map.setTerrain({ source: "terrain", exaggeration: 1.8 })

      map.addLayer({
        id: "sky",
        type: "sky",
        paint: {
          "sky-type": "atmosphere",
          "sky-atmosphere-sun": [0.0, 0.0],
          "sky-atmosphere-sun-intensity": 15,
        },
      })

      map.addSource("fields", {
        type: "geojson",
        data: geoJson,
        promoteId: "id",
      })

      map.addLayer({
        id: "fields-extrusion",
        type: "fill-extrusion",
        source: "fields",
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["get", "health"],
            0,
            "#ef4444",
            60,
            "#f59e0b",
            100,
            "#22c55e",
          ],
          "fill-extrusion-height": ["get", "height"],
          "fill-extrusion-base": 10,
          "fill-extrusion-opacity": 0.9,
        },
      })

      map.addLayer({
        id: "fields-outline",
        type: "line",
        source: "fields",
        paint: {
          "line-width": 1.5,
          "line-color": "#0ea5e9",
          "line-opacity": 0.8,
        },
      })
    })

    map.on("click", "fields-extrusion", (event) => {
      const feature = event.features?.[0]
      const fieldId = feature?.properties?.id as string | undefined

      if (!fieldId) return

      const field = SATELLITE_FIELDS.find((item) => item.id === fieldId) || null
      setActiveFieldId(field?.id ?? null)
      onFieldSelectRef.current?.(field)

      if (field) {
        const currentLanguage = languageRef.current
        const translator = translateRef.current
        popupRef.current?.remove()
        popupRef.current = new maplibregl.Popup({ closeButton: false, closeOnMove: true })
          .setLngLat(field.centroid)
          .setHTML(renderPopupHtml(field, currentLanguage, translator))
          .addTo(map)

        map.flyTo({ center: field.centroid, zoom: 14, pitch: 65, bearing: -25, duration: 1200 })
        onLocationSelectRef.current?.(field.centroid[1], field.centroid[0])
      }
    })

    map.on("mousemove", "fields-extrusion", () => {
      map.getCanvas().style.cursor = "pointer"
    })

    map.on("mouseleave", "fields-extrusion", () => {
      map.getCanvas().style.cursor = ""
    })

    map.on("click", (event) => {
      const features = map.queryRenderedFeatures(event.point, { layers: ["fields-extrusion"] })
      if (features.length === 0) {
        setActiveFieldId(null)
        onFieldSelectRef.current?.(null)
        popupRef.current?.remove()
        onLocationSelectRef.current?.(event.lngLat.lat, event.lngLat.lng)
      }
    })

    return () => {
      popupRef.current?.remove()
      map.remove()
    }
  }, [geoJson])

  useEffect(() => {
    if (selectedFieldId !== undefined) {
      setActiveFieldId(selectedFieldId)
    }
  }, [selectedFieldId])

  useEffect(() => {
    if (!mapRef.current || !mapLoaded) return
    const map = mapRef.current

    if (map.getLayer("fields-extrusion")) {
      const highlightExpression: any = [
        "case",
        ["==", ["get", "id"], activeFieldId ?? ""],
        "#22d3ee",
        [
          "interpolate",
          ["linear"],
          ["get", "health"],
          0,
          "#ef4444",
          60,
          "#f59e0b",
          100,
          "#22c55e",
        ],
      ]

      map.setPaintProperty("fields-extrusion", "fill-extrusion-color", highlightExpression)
    }

    if (map.getLayer("fields-outline")) {
      const outlineExpression: any = [
        "case",
        ["==", ["get", "id"], activeFieldId ?? ""],
        "#22d3ee",
        "#0ea5e9",
      ]

      map.setPaintProperty("fields-outline", "line-color", outlineExpression)
    }

    if (activeFieldId) {
      const field = SATELLITE_FIELDS.find((item) => item.id === activeFieldId)
      if (field) {
        const currentLanguage = languageRef.current
        const translator = translateRef.current
        popupRef.current?.remove()
        popupRef.current = new maplibregl.Popup({ closeButton: false, closeOnMove: true })
          .setLngLat(field.centroid)
          .setHTML(renderPopupHtml(field, currentLanguage, translator))
          .addTo(map)
      }
    }
  }, [activeFieldId, mapLoaded])

  return <div ref={containerRef} className="w-full rounded-2xl overflow-hidden border border-primary/20 shadow-lg" style={{ height }} />
}
