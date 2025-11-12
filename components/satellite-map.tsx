"use client"

import { useMemo, useState, useEffect } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

type SatelliteProvider = "eosda" | "esri" | "sentinel" | "maptiler"
const PROVIDER_PRIORITY: SatelliteProvider[] = ["sentinel", "maptiler", "eosda", "esri"]

// Tile providers
const EOSDA_TILE_URL = process.env.NEXT_PUBLIC_EOSDA_TILE_URL || ""
const SENTINEL_TILE_URL = process.env.NEXT_PUBLIC_SENTINEL_TILE_URL || ""
const ESRI_TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
const MAPTILER_KEY = process.env.NEXT_PUBLIC_MAPTILER_KEY?.trim() ?? ""
const MAPTILER_TILE_URL =
  process.env.NEXT_PUBLIC_MAPTILER_TILE_URL?.trim() ||
  (MAPTILER_KEY ? `https://api.maptiler.com/tiles/satellite/{z}/{x}/{y}.jpg?key=${MAPTILER_KEY}` : "")

// Get satellite provider from environment
const getSatelliteProvider = (): SatelliteProvider => {
  if (typeof window !== "undefined") {
    const raw = process.env.NEXT_PUBLIC_SATELLITE_PROVIDER
    const normalized = raw?.toLowerCase() as SatelliteProvider | undefined
    if (normalized && PROVIDER_PRIORITY.includes(normalized)) {
      return normalized
    }
  }
  return "esri"
}

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

const inferTileSize = (url?: string) => (/PopularWebMercator512/i.test(url ?? "") ? 512 : 256)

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
  showGeolocate?: boolean
  allowProviderSwitch?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
}

const DEFAULT_CENTER: [number, number] = [30.0444, 31.2357] // Cairo, Egypt

function RecenterOnChange({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center)
  }, [center, map])

  return null
}

function MapResizer() {
  const map = useMap()
  useEffect(() => {
    map.whenReady(() => {
      map.invalidateSize()
      const ro = new ResizeObserver(() => {
        map.invalidateSize()
      })
      const container = map.getContainer()
      ro.observe(container)
      return () => ro.disconnect()
    })
  }, [map])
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
  showGeolocate = false,
  allowProviderSwitch = true,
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
  const [satelliteProvider, setSatelliteProvider] = useState<SatelliteProvider>("esri")
  const [providerError, setProviderError] = useState<string | null>(null)

  // Initialize satellite provider
  useEffect(() => {
    const provider = getSatelliteProvider()
    setSatelliteProvider(provider)
    console.log(`[SatelliteMap] Using provider: ${provider}`)
  }, [])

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

  function withDefaultSentinelParams(url?: string) {
    if (!url) return url
    const hasTime = /([&?])TIME=/.test(url)
    const hasMaxcc = /([&?])maxcc=/.test(url)
    let result = url
    if (!hasTime) {
      const now = new Date()
      const start = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)
      const iso = (d: Date) => d.toISOString().split('T')[0]
      const sep = result.includes('?') ? '&' : '?'
      result += `${sep}TIME=${iso(start)}/${iso(now)}`
    }
    if (!hasMaxcc) {
      const sep = result.includes('?') ? '&' : '?'
      result += `${sep}maxcc=80`
    }
    return result
  }

  const sentinelProxyTemplate = (() => {
    const now = new Date()
    const start = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)
    const iso = (d: Date) => d.toISOString().split('T')[0]
    return `/api/sentinel/tiles/{z}/{x}/{y}?tileMatrixSet=PopularWebMercator512&layer=SENTINEL-2-L2A&time=${iso(start)}/${iso(now)}`
  })()

  const activeSentinelTiles = SENTINEL_TILE_URL
    ? withDefaultSentinelParams(SENTINEL_TILE_URL)
    : sentinelProxyTemplate

  const isProviderAvailable = (provider: SatelliteProvider) => {
    switch (provider) {
      case "eosda":
        return Boolean(EOSDA_TILE_URL)
      case "sentinel":
        return Boolean(activeSentinelTiles)
      case "maptiler":
        return Boolean(MAPTILER_TILE_URL)
      case "esri":
      default:
        return true
    }
  }

  // Handle provider fallback
  const handleProviderError = (error: string) => {
    console.error(`[SatelliteMap] Provider ${satelliteProvider} error:`, error)
    setProviderError(error)

    const fallbackSequence = PROVIDER_PRIORITY.filter((provider) => provider !== satelliteProvider)
    const nextProvider = fallbackSequence.find((candidate) => isProviderAvailable(candidate))

    if (nextProvider && nextProvider !== satelliteProvider) {
      console.log(`[SatelliteMap] Falling back to ${nextProvider}`)
      setSatelliteProvider(nextProvider)
      setProviderError(null)
    }
  }

  // Get tile URL based on current provider
  const getTileUrl = () => {
    if (satelliteProvider === "eosda" && EOSDA_TILE_URL) return EOSDA_TILE_URL
    if (satelliteProvider === "sentinel" && activeSentinelTiles) return activeSentinelTiles
    if (satelliteProvider === "maptiler" && MAPTILER_TILE_URL) return MAPTILER_TILE_URL
    return ESRI_TILE_URL
  }

  // Get attribution based on current provider
  const getAttribution = () => {
    if (satelliteProvider === "eosda" && EOSDA_TILE_URL) {
      return '&copy; <a href="https://eosda.com/">EOS Data Analytics</a>'
    }
    if (satelliteProvider === "sentinel" && activeSentinelTiles) {
      return '&copy; <a href="https://www.sentinel-hub.com/">Sentinel Hub</a>'
    }
    if (satelliteProvider === "maptiler" && MAPTILER_TILE_URL) {
      return '&copy; <a href="https://www.maptiler.com/">MapTiler</a> & contributors'
    }
    // Standard Esri World Imagery attribution
    return 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
  }

  const providerDisplayNames: Record<SatelliteProvider, { ar: string; en: string }> = {
    sentinel: { ar: "سنتينل (HD)", en: "Sentinel Hub (HD)" },
    maptiler: { ar: "MapTiler (HD)", en: "MapTiler (HD)" },
    eosda: { ar: "EOSDA", en: "EOSDA" },
    esri: { ar: "Esri World Imagery", en: "Esri World Imagery" },
  }

  const availableProviders = useMemo(
    () => PROVIDER_PRIORITY.filter((provider) => isProviderAvailable(provider)),
    [activeSentinelTiles],
  )

  const activeProviderLabel = providerDisplayNames[satelliteProvider][lang]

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
      {/* Provider Info */}
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs text-muted-foreground">
          {activeLabels.provider}: <span className="font-medium">{activeProviderLabel}</span>
          {providerError && (
            <span className="ml-2 text-red-500">({providerError})</span>
          )}
        </div>
        {satelliteProvider === "esri" && !SENTINEL_TILE_URL && !MAPTILER_TILE_URL && !EOSDA_TILE_URL && (
          <div className="text-xs text-orange-500">
            {lang === "ar" ? "���� �������" : "Fallback provider"}
          </div>
        )}
      </div>

      {allowProviderSwitch && availableProviders.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {availableProviders.map((providerId) => {
            const isActive = providerId === satelliteProvider
            return (
              <button
                key={providerId}
                onClick={() => {
                  setProviderError(null)
                  setSatelliteProvider(providerId)
                }}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  isActive
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/80 text-muted-foreground hover:border-primary/60"
                }`}
                aria-pressed={isActive}
              >
                {providerDisplayNames[providerId][lang]}
              </button>
            )
          })}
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
          {showGeolocate && (
            <button
              onClick={() => {
                if (!navigator.geolocation) return
                navigator.geolocation.getCurrentPosition((pos) => {
                  const lat = pos.coords.latitude
                  const lng = pos.coords.longitude
                  setMapCenter([lat, lng])
                  onLocationSelect?.(lat, lng)
                })
              }}
              className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
            >
              {lang === 'ar' ? 'استخدم موقعي الحالي' : 'Use my location'}
            </button>
          )}
        </div>
      )}

      <div 
        className="rounded-xl overflow-hidden border border-primary/20 shadow-lg"
        style={{ height }}
      >
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          minZoom={2}
          maxZoom={19}
          preferCanvas
          style={{ height: "100%", width: "100%" }}
          onClick={handleMapClick}
        >
          <RecenterOnChange center={mapCenter} />
          <MapResizer />
          {/* Satellite Layer */}
          <TileLayer
            url={getTileUrl()}
            tileSize={
              satelliteProvider === "sentinel"
                ? inferTileSize(activeSentinelTiles)
                : satelliteProvider === "maptiler"
                  ? 512
                  : 256
            }
            attribution={getAttribution()}
            eventHandlers={{
              tileerror: () => {
                handleProviderError('Tile loading failed')
              },
            }}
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
    </div>
  )
}

