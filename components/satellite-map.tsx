"use client"

import { useMemo, useState, useEffect, useCallback } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents, ImageOverlay } from "react-leaflet"
import type { LeafletEvent } from "leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

type SatelliteProvider = "eosda" | "esri"
type ProviderAlert = "missing-key" | "tile-error" | null

const EOSDA_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_EOSDA_TILE_API_KEY ?? process.env.NEXT_PUBLIC_EOSDA_API_KEY
const EOSDA_TILE_URL = EOSDA_PUBLIC_KEY
  ? `https://tiles.eosda.com/v1/satellite/{z}/{x}/{y}?apikey=${EOSDA_PUBLIC_KEY}`
  : null
const ESRI_TILE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"

const EOSDA_MAX_ZOOM = Number(process.env.NEXT_PUBLIC_EOSDA_MAX_ZOOM ?? 13)
const defaultProviderEnv = (process.env.NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER ?? "esri").toLowerCase()
const explicitProviderEnv = (process.env.NEXT_PUBLIC_SATELLITE_PROVIDER ?? "").toLowerCase()
const preferredProviderEnv = explicitProviderEnv || defaultProviderEnv
const eosdaConfigured = process.env.NEXT_PUBLIC_EOSDA_CONFIGURED === "true"
const wantsEosda = preferredProviderEnv === "eosda" || (!preferredProviderEnv && eosdaConfigured)

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface SatelliteMapProps {
  fieldId?: string | null
  latitude?: number | null
  longitude?: number | null
  boundary?: GeoJSON.Polygon | null
  fieldName?: string | null
  ndviValue?: number | null
  healthStatus?: string | null
  lang?: "ar" | "en"
  zoom?: number
  height?: string
  showControls?: boolean
  allowProviderSwitch?: boolean
  showGeolocate?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
}

const DEFAULT_CENTER: [number, number] = [30.0444, 31.2357] // Cairo, Egypt
const initialProvider: SatelliteProvider = wantsEosda && EOSDA_TILE_URL ? "eosda" : "esri"
const initialProviderAlert: ProviderAlert = wantsEosda && !EOSDA_TILE_URL ? "missing-key" : null

function RecenterOnChange({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center)
  }, [center, map])

  return null
}

function ZoomFallbackHandler({
  provider,
  onFallback,
}: {
  provider: SatelliteProvider
  onFallback: () => void
}) {
  useMapEvents({
    zoomend(event) {
      if (provider !== "eosda") return
      const zoom = event.target.getZoom()
      if (zoom > EOSDA_MAX_ZOOM) {
        onFallback()
      }
    },
  })
  return null
}

export function SatelliteMap({
  fieldId = null,
  latitude,
  longitude,
  boundary = null,
  fieldName,
  ndviValue,
  healthStatus,
  lang = "ar",
  zoom = 13,
  height = "400px",
  showControls = false,
  allowProviderSwitch = true,
  showGeolocate = false,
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
  const [satelliteProvider, setSatelliteProvider] = useState<SatelliteProvider>(initialProvider)
  const [providerAlert, setProviderAlert] = useState<ProviderAlert>(initialProviderAlert)
  const [isLocating, setIsLocating] = useState(false)
  const [overlayStatus, setOverlayStatus] = useState<"idle" | "loading" | "error">("idle")
  const [highResOverlay, setHighResOverlay] = useState<{
    imageUrl: string
    bounds: [number, number, number, number]
  } | null>(null)
  const [autoFallBackNotified, setAutoFallbackNotified] = useState(false)

  useEffect(() => {
    console.log(`[SatelliteMap] Using provider: ${satelliteProvider}`)
  }, [satelliteProvider])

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

  const handleProviderError = useCallback((reason: string) => {
    console.error("[SatelliteMap] Provider error:", reason)
    setProviderAlert("tile-error")
    setSatelliteProvider((current) => {
      if (current === "eosda") {
        console.warn("[SatelliteMap] Falling back to Esri imagery")
        return "esri"
      }
      return current
    })
  }, [])

  useEffect(() => {
    if (satelliteProvider === "eosda") {
      setProviderAlert(null)
      setAutoFallbackNotified(false)
    }
  }, [satelliteProvider])

  useEffect(() => {
    if (!boundary || boundary.coordinates?.[0]?.length < 4 || satelliteProvider !== "eosda") {
      setHighResOverlay(null)
      if (satelliteProvider !== "eosda") {
        setOverlayStatus("idle")
      }
      return
    }

    const polygon = boundary.coordinates[0]
    setOverlayStatus("loading")
    const controller = new AbortController()

    fetch("/api/eosda/imagery", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        fieldId: fieldId ?? undefined,
        polygon,
      }),
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(await response.text())
        }
        return response.json()
      })
      .then((payload) => {
        if (!payload?.imagery?.imageUrl || !payload?.imagery?.bounds) {
          throw new Error("Invalid imagery payload")
        }
        setHighResOverlay({
          imageUrl: payload.imagery.imageUrl,
          bounds: payload.imagery.bounds,
        })
        setOverlayStatus("idle")
      })
      .catch((error) => {
        if (controller.signal.aborted) return
        console.error("[SatelliteMap] Failed to load EOSDA overlay:", error)
        setOverlayStatus("error")
        setHighResOverlay(null)
      })

    return () => controller.abort()
  }, [boundary, satelliteProvider, fieldId])

  const tileUrl =
    satelliteProvider === "eosda" && EOSDA_TILE_URL ? EOSDA_TILE_URL : ESRI_TILE_URL
  const tileAttribution =
    satelliteProvider === "eosda" && EOSDA_TILE_URL
      ? '&copy; <a href="https://eosda.com/">EOSDA</a>'
      : '&copy; <a href="https://www.esri.com/">Esri</a>'
  const tileMaxNativeZoom =
    satelliteProvider === "eosda" ? Math.max(10, Math.floor(EOSDA_MAX_ZOOM)) : 20

  const labels = {
    ar: {
      field: "الحقل",
      ndvi: "مؤشر NDVI",
      health: "الحالة الصحية",
      selectedLocation: "الموقع المحدد",
      latitude: "خط العرض",
      longitude: "خط الطول",
      unknown: "غير متوفر",
      provider: "مزود الصور",
      providerConfigured: "مفعّل",
      providerFallback: "الوضع الاحتياطي",
      providerAlerts: {
        missingKey: "مفتاح EOSDA غير مهيأ، تم استخدام النسخة الاحتياطية",
        tileError: "تعذر تحميل بلاطات EOSDA، تم التحويل إلى النسخة الاحتياطية",
      },
      actions: {
        selectProvider: "اختيار مزود الصور",
        eosda: "صور EOSDA",
        esri: "صور Esri",
      },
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
      provider: "Image Provider",
      providerConfigured: "Configured",
      providerFallback: "Fallback mode",
      providerAlerts: {
        missingKey: "EOSDA tile key missing, using fallback imagery",
        tileError: "Failed to load EOSDA tiles, switched to fallback",
      },
      actions: {
        selectProvider: "Select imagery provider",
        eosda: "EOSDA imagery",
        esri: "Esri imagery",
      },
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

  const handleUseMyLocation = () => {
    if (!showGeolocate) return
    if (typeof window === "undefined" || !navigator.geolocation) {
      setProviderAlert("tile-error")
      console.warn("[SatelliteMap] Geolocation not supported on this device")
      return
    }

    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: [number, number] = [position.coords.latitude, position.coords.longitude]
        setMapCenter(coords)
        setSelectedLocation(coords)
        onLocationSelect?.(coords[0], coords[1])
        setIsLocating(false)
      },
      (error) => {
        console.error("[SatelliteMap] Geolocation error:", error)
        setIsLocating(false)
        setProviderAlert("tile-error")
      },
      {
        enableHighAccuracy: true,
        timeout: 8000,
        maximumAge: 0,
      },
    )
  }

  return (
    <div className="w-full">
      {/* Provider Info */}
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {activeLabels.provider}: <span className="font-medium">{satelliteProvider.toUpperCase()}</span>
          {satelliteProvider === "eosda" && eosdaConfigured && (
            <span className="ml-2 text-green-500">{activeLabels.providerConfigured}</span>
          )}
          {satelliteProvider === "esri" && wantsEosda && (
            <span className="ml-2 text-orange-500">{activeLabels.providerFallback}</span>
          )}
          {providerAlert && (
            <span className="ml-2 text-red-500">
              {providerAlert === "missing-key"
                ? activeLabels.providerAlerts.missingKey
                : activeLabels.providerAlerts.tileError}
            </span>
          )}
        </div>
      </div>

      {allowProviderSwitch && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="font-medium">{activeLabels.actions.selectProvider}</span>
          <div className="flex gap-2 rounded-full border border-primary/30 bg-background/80 p-1">
            <button
              type="button"
              onClick={() => {
                if (EOSDA_TILE_URL) {
                  setSatelliteProvider("eosda")
                } else {
                  setProviderAlert("missing-key")
                }
              }}
              className={`rounded-full px-3 py-1 transition ${
                satelliteProvider === "eosda"
                  ? "bg-primary text-primary-foreground shadow"
                  : "text-muted-foreground hover:text-primary"
              }`}
              disabled={!EOSDA_TILE_URL}
            >
              {activeLabels.actions.eosda}
            </button>
            <button
              type="button"
              onClick={() => setSatelliteProvider("esri")}
              className={`rounded-full px-3 py-1 transition ${
                satelliteProvider === "esri"
                  ? "bg-primary text-primary-foreground shadow"
                  : "text-muted-foreground hover:text-primary"
              }`}
            >
              {activeLabels.actions.esri}
            </button>
          </div>
        </div>
      )}

      {showGeolocate && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="rounded-full bg-primary/20 px-3 py-1 font-medium text-primary transition hover:bg-primary/30 disabled:opacity-60"
            disabled={isLocating}
          >
            {isLocating
              ? lang === "ar"
                ? "جاري تحديد موقعك..."
                : "Locating..."
              : lang === "ar"
                ? "استخدم موقعي الحالي"
                : "Use my current location"}
          </button>
          <span>
            {lang === "ar"
              ? "انقر على الخريطة لتحديد الحقل أو استخدم موقعك الحالي."
              : "Tap the map to drop a pin or use your current location."}
          </span>
        </div>
      )}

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

      <div className="relative rounded-xl overflow-hidden border border-primary/20 shadow-lg" style={{ height }}>
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          maxZoom={21}
          style={{ height: "100%", width: "100%" }}
          onClick={handleMapClick}
        >
          <ZoomFallbackHandler
            provider={satelliteProvider}
            onFallback={() => {
              if (!autoFallBackNotified) {
                setAutoFallbackNotified(true)
                setProviderAlert("tile-error")
              }
              setSatelliteProvider("esri")
            }}
          />
          <RecenterOnChange center={mapCenter} />
          {/* Satellite Layer */}
          <TileLayer
            key={satelliteProvider}
            url={tileUrl}
            attribution={tileAttribution}
            maxZoom={21}
            maxNativeZoom={tileMaxNativeZoom}
            eventHandlers={{
              tileerror: (event: LeafletEvent) => {
                handleProviderError(event.type)
              },
            }}
          />

          {/* Roads Layer */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            opacity={0.7}
          />

          {highResOverlay && (
            <ImageOverlay
              url={highResOverlay.imageUrl}
              bounds={[
                [highResOverlay.bounds[1], highResOverlay.bounds[0]],
                [highResOverlay.bounds[3], highResOverlay.bounds[2]],
              ]}
              opacity={0.85}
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
        {overlayStatus === "loading" && (
          <div className="pointer-events-none absolute right-6 top-6 rounded-full border border-white/20 bg-black/60 px-3 py-1 text-xs text-white">
            جارٍ تحميل صورة EOSDA عالية الدقة…
          </div>
        )}
        {overlayStatus === "error" && (
          <div className="pointer-events-none absolute right-6 top-6 rounded-full border border-red-400/30 bg-red-500/20 px-3 py-1 text-xs text-red-100">
            تعذر تحميل الصورة المتقدمة، تم استخدام المزود الاحتياطي.
          </div>
        )}
      </div>
    </div>
  )
}
