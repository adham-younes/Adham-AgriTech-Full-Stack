"use client"

import { useMemo, useState, useEffect } from "react"
import { MapContainer, TileLayer, Marker, Popup, ImageOverlay, useMap } from "react-leaflet"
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

interface OverlayState {
  url: string
  bounds: [[number, number], [number, number]]
  source?: string | null
  capturedAt?: string | null
  cloudCoverage?: number | null
}

const DEFAULT_CENTER: [number, number] = [30.0444, 31.2357] // Cairo, Egypt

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
  const [overlay, setOverlay] = useState<OverlayState | null>(null)
  const [overlayError, setOverlayError] = useState<string | null>(null)
  const [isLoadingOverlay, setIsLoadingOverlay] = useState(false)
  const [lastOverlayFetch, setLastOverlayFetch] = useState<string | null>(null)

  useEffect(() => {
    if (typeof latitude === "number" && typeof longitude === "number") {
      const nextCenter: [number, number] = [latitude, longitude]
      setMapCenter(nextCenter)
    }
  }, [latitude, longitude])

  useEffect(() => {
    if (typeof latitude !== "number" || typeof longitude !== "number") {
      setOverlay(null)
      setOverlayError(null)
      return
    }

    const controller = new AbortController()

    const loadOverlay = async () => {
      try {
        setIsLoadingOverlay(true)
        setOverlayError(null)

        const params = new URLSearchParams({
          lat: latitude.toString(),
          lng: longitude.toString(),
          zoom: zoom.toString(),
          width: "1024",
          height: "1024",
        })

        const response = await fetch(`/api/satellite-image?${params.toString()}`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          const errorBody = await response.text()
          throw new Error(errorBody || "Failed to load satellite imagery")
        }

        const payload = await response.json()
        const image = payload?.image

        if (!image || !image.url || !image.bounds) {
          throw new Error("Satellite imagery payload missing required fields")
        }

        const bounds = image.bounds as {
          north: number
          south: number
          east: number
          west: number
        }

        const overlayBounds: [[number, number], [number, number]] = [
          [bounds.south, bounds.west],
          [bounds.north, bounds.east],
        ]

        setOverlay({
          url: image.url,
          bounds: overlayBounds,
          source: image.source ?? response.headers.get("x-satellite-source"),
          capturedAt: image.date ?? image.capturedAt ?? null,
          cloudCoverage: image.cloud_coverage ?? image.cloudCoverage ?? null,
        })
        setLastOverlayFetch(new Date().toISOString())
      } catch (error) {
        if (controller.signal.aborted) {
          return
        }
        const message = error instanceof Error ? error.message : "Unknown error"
        setOverlay(null)
        setOverlayError(message)
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingOverlay(false)
        }
      }
    }

    loadOverlay()

    return () => {
      controller.abort()
    }
  }, [latitude, longitude, zoom])

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const labels = {
    ar: {
      field: "الحقل",
      ndvi: "مؤشر NDVI",
      health: "الحالة الصحية",
      selectedLocation: "الموقع المحدد",
      latitude: "خط العرض",
      longitude: "خط الطول",
      unknown: "غير متوفر",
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
          {/* Contextual base map */}
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors'
            opacity={0.35}
          />

          {/* EOSDA Crop Monitoring overlay */}
          {overlay && (
            <ImageOverlay
              url={overlay.url}
              bounds={overlay.bounds}
              opacity={0.95}
              className="saturate-125 contrast-110"
            />
          )}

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

      <div className="mt-3 text-xs text-muted-foreground space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            {lang === "ar" ? "مزود الصور:" : "Imagery provider:"}{" "}
            <a
              href="https://crop-monitoring.eos.com"
              target="_blank"
              rel="noreferrer"
              className="text-primary hover:underline"
            >
              EOSDA Crop Monitoring
            </a>
          </span>
          {overlay?.source && (
            <span className="rounded bg-primary/10 px-2 py-0.5 text-primary">
              {lang === "ar" ? `المصدر: ${overlay.source}` : `Source: ${overlay.source}`}
            </span>
          )}
          {isLoadingOverlay && (
            <span className="rounded bg-amber-100/60 px-2 py-0.5 text-amber-700">
              {lang === "ar" ? "جارٍ تحميل صور الأقمار الصناعية..." : "Loading satellite imagery..."}
            </span>
          )}
        </div>
        {overlay?.capturedAt && (
          <div>
            {lang === "ar"
              ? `تاريخ الالتقاط: ${new Date(overlay.capturedAt).toLocaleString("ar-EG")}`
              : `Captured at: ${new Date(overlay.capturedAt).toLocaleString("en-US")}`}
          </div>
        )}
        {typeof overlay?.cloudCoverage === "number" && (
          <div>
            {lang === "ar"
              ? `نسبة الغطاء السحابي: ${overlay.cloudCoverage.toFixed(1)}%`
              : `Cloud coverage: ${overlay.cloudCoverage.toFixed(1)}%`}
          </div>
        )}
        {lastOverlayFetch && (
          <div>
            {lang === "ar"
              ? `آخر تحديث: ${new Date(lastOverlayFetch).toLocaleString("ar-EG")}`
              : `Last refreshed: ${new Date(lastOverlayFetch).toLocaleString("en-US")}`}
          </div>
        )}
        {overlayError && (
          <div className="text-destructive">
            {lang === "ar"
              ? `تعذر تحميل صور EOSDA: ${overlayError}`
              : `Unable to load EOSDA imagery: ${overlayError}`}
          </div>
        )}
      </div>

      {selectedLocation && (
        <div className="mt-4 bg-primary/10 text-primary rounded-lg p-4 text-sm">
          <p className="font-semibold">{activeLabels.selectedLocation}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <p>
              <span className="font-medium">{activeLabels.latitude}:</span> {selectedLocation[0].toFixed(6)}
            </p>
            <p>
              <span className="font-medium">{activeLabels.longitude}:</span> {selectedLocation[1].toFixed(6)}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
