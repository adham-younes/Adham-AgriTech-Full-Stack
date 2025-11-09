"use client"

import { useMemo, useState, useEffect } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Tile providers
const EOSDA_TILE_URL = process.env.NEXT_PUBLIC_EOSDA_TILE_URL || ""
const ESRI_TILE_URL = "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"

// Get satellite provider from environment
const getSatelliteProvider = () => {
  if (typeof window !== 'undefined') {
    return (process.env.NEXT_PUBLIC_SATELLITE_PROVIDER || 'esri') as 'eosda' | 'esri'
  }
  return 'esri'
}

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
  const [satelliteProvider, setSatelliteProvider] = useState<'eosda' | 'esri'>('esri')
  const [providerError, setProviderError] = useState<string | null>(null)

  // Initialize satellite provider
  useEffect(() => {
    const provider = getSatelliteProvider()
    setSatelliteProvider(provider as 'eosda' | 'esri')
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

  // Handle provider fallback
  const handleProviderError = (error: string) => {
    console.error(`[SatelliteMap] Provider ${satelliteProvider} error:`, error)
    setProviderError(error)
    
    if (satelliteProvider === 'eosda') {
      console.log('[SatelliteMap] Falling back to Esri')
      setSatelliteProvider('esri')
      setProviderError(null)
    }
  }

  // Get tile URL based on current provider
  const getTileUrl = () => {
    if (satelliteProvider === 'eosda' && EOSDA_TILE_URL) return EOSDA_TILE_URL
    return ESRI_TILE_URL
  }

  // Get attribution based on current provider
  const getAttribution = () => {
    if (satelliteProvider === 'eosda' && EOSDA_TILE_URL) {
      return '&copy; <a href="https://eosda.com/">EOS Data Analytics</a>'
    }
    // Standard Esri World Imagery attribution
    return 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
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
          {activeLabels.provider}: <span className="font-medium">{satelliteProvider.toUpperCase()}</span>
          {providerError && (
            <span className="ml-2 text-red-500">({providerError})</span>
          )}
        </div>
        {satelliteProvider === 'esri' && (
          <div className="text-xs text-orange-500">
            {lang === 'ar' ? 'مزود احتياطي' : 'Fallback provider'}
          </div>
        )}
      </div>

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

