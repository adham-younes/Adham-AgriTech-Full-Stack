"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface SatelliteMapProps {
  latitude?: number | null
  longitude?: number | null
  fieldName?: string | null
  ndviValue?: number | null
  healthStatus?: string | null
  lang?: "ar" | "en"
  zoom?: number
  height?: string
  showControls?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
}

const DEFAULT_CENTER: [number, number] = [30.0444, 31.2357] // Cairo, Egypt

type TileSource = {
  id: string
  url: string
  attribution: string
}

const EOS_TILE_LAYER = process.env.NEXT_PUBLIC_EOS_TILE_LAYER?.trim() || "ndvi"
const EOS_TILE_TIME = process.env.NEXT_PUBLIC_EOS_TILE_TIME?.trim()
const EOS_TILE_TOKEN = process.env.NEXT_PUBLIC_EOS_TILE_TOKEN?.trim()
const EOS_TILE_TOKEN_PARAM = process.env.NEXT_PUBLIC_EOS_TILE_TOKEN_PARAM?.trim() || "token"
const CONFIGURED_EOS_TILE_URL = process.env.NEXT_PUBLIC_EOS_TILE_URL?.trim()
const EOS_ATTRIBUTION =
  process.env.NEXT_PUBLIC_EOS_TILE_ATTRIBUTION?.trim() ||
  '<a href="https://crop-monitoring.eos.com" target="_blank" rel="noopener">EOSDA Crop Monitoring</a>'

const FALLBACK_TILE_SOURCE: TileSource = {
  id: "esri-world-imagery",
  url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
  attribution: '&copy; <a href="https://www.esri.com/">Esri</a>',
}

function appendToken(url: string, token?: string, tokenParam: string = "token") {
  if (!token) return url
  const separator = url.includes("?") ? "&" : "?"
  return `${url}${separator}${tokenParam}=${encodeURIComponent(token)}`
}

const DEFAULT_EOS_TILE_SOURCE: TileSource = {
  id: "eosda-crop-monitoring",
  url: appendToken(
    CONFIGURED_EOS_TILE_URL ||
      `https://crop-monitoring.eos.com/tiles/${EOS_TILE_LAYER}/${EOS_TILE_TIME ? `${EOS_TILE_TIME}/` : ""}{z}/{x}/{y}.png`,
    EOS_TILE_TOKEN,
    EOS_TILE_TOKEN_PARAM,
  ),
  attribution: `Imagery © ${EOS_ATTRIBUTION}`,
}

function RecenterOnChange({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center)
  }, [center, map])

  return null
}

export function SatelliteMap({
  latitude,
  longitude,
  fieldName,
  ndviValue,
  healthStatus,
  lang = "ar",
  zoom = 13,
  height = "400px",
  showControls = false,
  onLocationSelect,
}: SatelliteMapProps) {
  const initialCenter = useMemo(() => {
    if (typeof latitude === "number" && typeof longitude === "number") {
      return [latitude, longitude] as [number, number]
    }
    return DEFAULT_CENTER
  }, [latitude, longitude])

  const [mapCenter, setMapCenter] = useState<[number, number]>(initialCenter)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)
  const [tileSource, setTileSource] = useState<TileSource>(() =>
    DEFAULT_EOS_TILE_SOURCE.url ? DEFAULT_EOS_TILE_SOURCE : FALLBACK_TILE_SOURCE,
  )
  const [usingFallbackTiles, setUsingFallbackTiles] = useState(
    !DEFAULT_EOS_TILE_SOURCE.url || DEFAULT_EOS_TILE_SOURCE.id === FALLBACK_TILE_SOURCE.id,
  )

  useEffect(() => {
    if (typeof latitude === "number" && typeof longitude === "number") {
      const nextCenter: [number, number] = [latitude, longitude]
      setMapCenter(nextCenter)
    }
  }, [latitude, longitude])

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const handleTileError = useCallback(() => {
    setTileSource((current) => {
      if (current.id === FALLBACK_TILE_SOURCE.id) {
        return current
      }

      console.warn("[satellite-map] EOSDA tile load failed, falling back to Esri imagery", {
        failedUrl: current.url,
      })
      return FALLBACK_TILE_SOURCE
    })
  }, [])

  useEffect(() => {
    setUsingFallbackTiles(tileSource.id === FALLBACK_TILE_SOURCE.id)
  }, [tileSource.id])

  const labels = {
    ar: {
      field: "الحقل",
      ndvi: "مؤشر NDVI",
      health: "الحالة الصحية",
      selectedLocation: "الموقع المحدد",
      latitude: "خط العرض",
      longitude: "خط الطول",
      unknown: "غير متوفر",
      imagerySource: "مزود الصور",
      primaryImagery: "EOSDA Crop Monitoring",
      fallbackImagery: "Esri World Imagery",
      healthStatuses: {
        excellent: "ممتاز",
        good: "جيد",
        fair: "متوسط",
        poor: "ضعيف",
        critical: "حرج",
      } as Record<string, string>,
    },
    en: {
      field: "Field",
      ndvi: "NDVI",
      health: "Health Status",
      selectedLocation: "Selected Location",
      latitude: "Latitude",
      longitude: "Longitude",
      unknown: "N/A",
      imagerySource: "Imagery Source",
      primaryImagery: "EOSDA Crop Monitoring",
      fallbackImagery: "Esri World Imagery",
      healthStatuses: {
        excellent: "Excellent",
        good: "Good",
        fair: "Fair",
        poor: "Poor",
        critical: "Critical",
      } as Record<string, string>,
    },
  }

  const activeLabels = labels[lang]

  const fieldPosition =
    typeof latitude === "number" && typeof longitude === "number"
      ? ([latitude, longitude] as [number, number])
      : null

  const getHealthColor = (health?: string | null) => {
    switch (health) {
      case "excellent":
        return "text-green-500"
      case "good":
        return "text-emerald-400"
      case "fair":
        return "text-yellow-500"
      case "poor":
        return "text-orange-500"
      case "critical":
        return "text-red-500"
      default:
        return "text-gray-500"
    }
  }

  const formatHealthStatus = (health?: string | null) => {
    if (!health) return activeLabels.unknown
    const translated = activeLabels.healthStatuses[health]
    if (translated) return translated
    return health
  }

  return (
    <div className="w-full">
      {showControls && (
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => setMapCenter([30.0444, 31.2357])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            Cairo
          </button>
          <button
            onClick={() => setMapCenter([31.2001, 29.9187])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            Alexandria
          </button>
          <button
            onClick={() => setMapCenter([25.6872, 32.6396])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            Luxor
          </button>
          <button
            onClick={() => setMapCenter([26.8206, 30.8025])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            Aswan
          </button>
        </div>
      )}

      <div 
        className="rounded-xl overflow-hidden border border-primary/20 shadow-lg"
        style={{ height }}
      >
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          onClick={handleMapClick}
        >
          <RecenterOnChange center={mapCenter} />
          {/* Satellite Layer */}
          <TileLayer
            key={tileSource.id}
            url={tileSource.url}
            attribution={tileSource.attribution}
            eventHandlers={{ tileerror: handleTileError }}
          />

          {/* Roads Layer */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            opacity={0.7}
          />

          {/* Field Marker */}
          {fieldPosition && (
            <Marker position={fieldPosition}>
              <Popup>
                <div className="p-2 min-w-[200px] space-y-2">
                  <div>
                    <p className="text-xs text-muted-foreground">{activeLabels.field}</p>
                    <h3 className="font-semibold text-lg">{fieldName || activeLabels.unknown}</h3>
                  </div>
                  <div className="space-y-1 text-sm">
                    <p>
                      <span className="font-medium">{activeLabels.ndvi}:</span>{" "}
                      {typeof ndviValue === "number" ? ndviValue.toFixed(2) : activeLabels.unknown}
                    </p>
                    <p>
                      <span className="font-medium">{activeLabels.health}:</span>{" "}
                      <span className={getHealthColor(healthStatus)}>{formatHealthStatus(healthStatus)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activeLabels.latitude}: {fieldPosition[0].toFixed(5)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activeLabels.longitude}: {fieldPosition[1].toFixed(5)}
                    </p>
                  </div>
                </div>
              </Popup>
            </Marker>
          )}

          {/* Selected Location Marker */}
          {selectedLocation && (
            <Marker position={selectedLocation}>
              <Popup>
                <div className="p-2 space-y-2">
                  <h3 className="font-semibold">{activeLabels.selectedLocation}</h3>
                  <p className="text-sm">
                    <span className="font-medium">{activeLabels.latitude}:</span> {selectedLocation[0].toFixed(6)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">{activeLabels.longitude}:</span> {selectedLocation[1].toFixed(6)}
                  </p>
                  <button
                    onClick={() => setSelectedLocation(null)}
                    className="mt-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                  >
                    {lang === "ar" ? "مسح التحديد" : "Clear Selection"}
                  </button>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {activeLabels.imagerySource}: {usingFallbackTiles ? activeLabels.fallbackImagery : activeLabels.primaryImagery}
      </p>
    </div>
  )
}
