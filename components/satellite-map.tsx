"use client"

import { useCallback, useMemo, useState } from "react"
import DeckGL from "@deck.gl/react"
import { GeoJsonLayer, ScatterplotLayer } from "@deck.gl/layers"
import { AmbientLight, LightingEffect, PointLight } from "@deck.gl/core"
import Map, { NavigationControl, ScaleControl } from "react-map-gl/maplibre"
import maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { farmFields, type FarmField } from "@/lib/data/farm-fields"
import { useLanguageContext } from "@/lib/i18n/language-context"

interface SatelliteMapProps {
  height?: string
  selectedFieldId?: string
  onFieldSelect?: (field: FarmField) => void
  onLocationSelect?: (lat: number, lng: number) => void
}

const INITIAL_VIEW = {
  latitude: 30.0444,
  longitude: 31.2357,
  zoom: 11.2,
  pitch: 48,
  bearing: -25,
}

const getFieldColor = (status: FarmField["status"]) => {
  switch (status) {
    case "excellent":
      return [34, 197, 94, 220]
    case "good":
      return [234, 179, 8, 220]
    default:
      return [248, 113, 113, 220]
  }
}

const getStatusLabel = (status: FarmField["status"], language: "ar" | "en") => {
  if (status === "excellent") {
    return language === "ar" ? "ممتاز" : "Excellent"
  }
  if (status === "good") {
    return language === "ar" ? "جيد" : "Good"
  }
  return language === "ar" ? "بحاجة لمتابعة" : "Needs Attention"
}

export function SatelliteMap({
  height = "600px",
  selectedFieldId,
  onFieldSelect,
  onLocationSelect,
}: SatelliteMapProps) {
  const { language, t } = useLanguageContext()
  const [viewState, setViewState] = useState(INITIAL_VIEW)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)

  const lightingEffect = useMemo(() => {
    const ambientLight = new AmbientLight({ color: [255, 255, 255], intensity: 0.6 })
    const pointLight = new PointLight({
      color: [255, 255, 255],
      intensity: 1,
      position: [viewState.longitude - 0.05, viewState.latitude + 0.05, 8000],
    })
    return new LightingEffect({ ambientLight, pointLight })
  }, [viewState.latitude, viewState.longitude])

  const fieldFeatures = useMemo(() => {
    return farmFields.map((field) => ({
      type: "Feature" as const,
      geometry: {
        type: "Polygon" as const,
        coordinates: [field.boundary.map(([lat, lng]) => [lng, lat])],
      },
      properties: {
        id: field.id,
        ndvi: field.ndvi,
        name: language === "ar" ? field.name.ar : field.name.en,
        crop: language === "ar" ? field.crop.ar : field.crop.en,
        area: field.areaHectares,
        status: field.status,
        lastUpdate: field.lastUpdate,
        moisture: field.moisture,
        soilPh: field.soilPh,
        yieldPotential: field.yieldPotential,
      },
    }))
  }, [language])

  const layers = useMemo(() => {
    const fieldLayer = new GeoJsonLayer({
      id: "fields-layer",
      data: {
        type: "FeatureCollection" as const,
        features: fieldFeatures,
      },
      pickable: true,
      stroked: true,
      filled: true,
      extruded: true,
      wireframe: false,
      elevationScale: 1200,
      getElevation: (d: any) => (d.properties?.ndvi || 0.5) * 400,
      getFillColor: (d: any) => {
        const color = getFieldColor(d.properties?.status)
        if (d.properties?.id === selectedFieldId) {
          return [color[0], color[1], color[2], 255]
        }
        return color
      },
      getLineColor: [255, 255, 255, 120],
      lineWidthMinPixels: 2,
      autoHighlight: true,
      highlightColor: [255, 255, 255, 200],
      onClick: (info) => {
        const field = farmFields.find((item) => item.id === info.object?.properties?.id)
        if (field) {
          onFieldSelect?.(field)
          setSelectedLocation(null)
        }
      },
      updateTriggers: {
        getFillColor: [language, selectedFieldId],
      },
    })

    const sensorLayer = new ScatterplotLayer({
      id: "sensors-layer",
      data: farmFields.flatMap((field) =>
        field.sensors.map((sensor) => ({
          fieldId: field.id,
          position: [sensor.position[1], sensor.position[0]],
          status: sensor.status,
          name: language === "ar" ? sensor.name.ar : sensor.name.en,
          value: sensor.metric,
          unit: sensor.unit,
        })),
      ),
      getPosition: (d: any) => d.position,
      pickable: true,
      getRadius: 80,
      radiusScale: 4,
      radiusMinPixels: 6,
      getFillColor: (d: any) => (d.status === "online" ? [45, 212, 191, 220] : [248, 113, 113, 220]),
      parameters: {
        depthTest: false,
      },
    })

    const selectionLayer = selectedLocation
      ? new ScatterplotLayer({
          id: "selection-layer",
          data: [selectedLocation],
          getPosition: (d: [number, number]) => [d[1], d[0]],
          getRadius: 120,
          radiusScale: 4,
          radiusMinPixels: 8,
          getFillColor: [250, 204, 21, 200],
          parameters: { depthTest: false },
        })
      : null

    return selectionLayer ? [fieldLayer, sensorLayer, selectionLayer] : [fieldLayer, sensorLayer]
  }, [fieldFeatures, language, selectedFieldId, selectedLocation, onFieldSelect])

  const handleClick = useCallback(
    (info: any) => {
      if (info.object?.properties?.id) {
        const field = farmFields.find((item) => item.id === info.object.properties.id)
        if (field) {
          onFieldSelect?.(field)
          setSelectedLocation(null)
        }
      } else if (info.coordinate) {
        const [lng, lat] = info.coordinate
        setSelectedLocation([lat, lng])
        onLocationSelect?.(lat, lng)
      }
    },
    [onFieldSelect, onLocationSelect],
  )

  const getTooltip = useCallback(
    (info: any) => {
      if (!info.object) return null

      if (info.layer?.id === "fields-layer") {
        const props = info.object.properties
        const healthLabel = language === "ar" ? "الحالة" : "Health"
        return {
          html: `
            <div style="padding:12px;min-width:220px;background:rgba(8,15,12,0.9);border-radius:12px;color:#fff;">
              <div style="font-weight:600;font-size:16px;margin-bottom:4px;">${props.name}</div>
              <div style="font-size:13px;opacity:0.9;">${t("crop")}: ${props.crop}</div>
              <div style="font-size:13px;opacity:0.9;">${t("areaHectares")}: ${props.area.toFixed(1)}</div>
              <div style="font-size:13px;opacity:0.9;">NDVI: ${(props.ndvi * 100).toFixed(0)}%</div>
              <div style="font-size:13px;opacity:0.9;">${t("moistureLevel")}: ${(props.moisture * 100).toFixed(0)}%</div>
              <div style="font-size:13px;opacity:0.9;">${t("soilPh")}: ${props.soilPh.toFixed(1)}</div>
              <div style="font-size:13px;opacity:0.9;">${t("yieldPotential")}: ${props.yieldPotential.toFixed(1)} t/ha</div>
              <div style="font-size:13px;margin-top:6px;">${t("lastUpdate")}: ${new Date(props.lastUpdate).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US")}</div>
              <div style="font-size:12px;opacity:0.8;margin-top:6px;">${healthLabel}: ${getStatusLabel(props.status, language)}</div>
            </div>
          `,
          style: {
            backgroundColor: "transparent",
            color: "#fff",
            boxShadow: "none",
          },
        }
      }

      if (info.layer?.id === "sensors-layer") {
        const props = info.object
        return {
          html: `
            <div style="padding:10px 12px;background:rgba(12,18,20,0.92);border-radius:10px;color:#fff;">
              <div style="font-weight:600;font-size:14px;">${props.name}</div>
              <div style="font-size:12px;opacity:0.85;">${props.status === "online" ? (language === "ar" ? "نشط" : "Online") : (language === "ar" ? "متوقف" : "Offline")}</div>
              ${props.unit ? `<div style="margin-top:4px;font-size:12px;">${props.value} ${props.unit}</div>` : ""}
            </div>
          `,
          style: {
            backgroundColor: "transparent",
            color: "#fff",
            boxShadow: "none",
          },
        }
      }

      return null
    },
    [language, t],
  )

  return (
    <div className="w-full space-y-4">
      <div className="rounded-xl overflow-hidden border border-primary/20 shadow-lg" style={{ height }}>
        <DeckGL
          layers={layers}
          effects={[lightingEffect]}
          controller={{ dragRotate: true }}
          viewState={viewState}
          onViewStateChange={({ viewState: nextViewState }) => setViewState(nextViewState)}
          onClick={handleClick}
          getTooltip={getTooltip}
        >
          <Map
            reuseMaps
            mapLib={maplibregl}
            viewState={viewState}
            mapStyle="https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json"
          >
            <NavigationControl position="top-left" showCompass={false} />
            <ScaleControl position="bottom-left" maxWidth={140} unit={language === "ar" ? "metric" : "metric"} />
          </Map>
        </DeckGL>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{t("totalFields")}</h3>
          <p className="text-2xl font-bold text-primary">{farmFields.length}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{t("averageHealth")}</h3>
          <p className="text-2xl font-bold text-green-500">
            {Math.round((farmFields.reduce((acc, field) => acc + field.ndvi, 0) / farmFields.length) * 100)}%
          </p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{t("totalArea")}</h3>
          <p className="text-2xl font-bold text-blue-500">
            {farmFields.reduce((acc, field) => acc + field.areaHectares, 0).toFixed(1)} ha
          </p>
        </div>
      </div>
    </div>
  )
}