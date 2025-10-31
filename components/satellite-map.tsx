"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polygon,
  useMapEvents,
} from "react-leaflet"
import type { LatLngBounds, LatLngTuple } from "leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

import { createClient } from "@/lib/supabase/client"
import { getSatelliteData } from "@/lib/services/copernicus"

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface SatelliteMapProps {
  center?: LatLngTuple
  zoom?: number
  height?: string
  showControls?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
}

interface RawBoundaryPoint {
  lat?: number
  lng?: number
  latitude?: number
  longitude?: number
  coordinates?: [number, number]
}

export interface SatelliteField {
  id: string
  name: string
  cropType?: string | null
  area?: number | null
  boundaries: LatLngTuple[]
  centroid: LatLngTuple | null
  lastObservationAt?: string | null
}

export interface FieldObservation {
  ndvi: number
  evi: number
  ndwi: number
  savi: number
  timestamp: string
}

interface SatelliteDataContextValue {
  fields: SatelliteField[]
  fieldsLoading: boolean
  fieldsError?: string
  observations: Record<string, FieldObservation | undefined>
  observationErrors: Record<string, string | undefined>
  loadingObservations: Record<string, boolean | undefined>
  refreshFields: () => Promise<void>
  refreshObservation: (fieldId: string) => Promise<void>
  refreshAllObservations: () => Promise<void>
}

const SatelliteDataContext = createContext<SatelliteDataContextValue | undefined>(
  undefined,
)

function normalizeBoundaries(boundaries: unknown): LatLngTuple[] {
  if (!Array.isArray(boundaries)) {
    return []
  }

  const result: LatLngTuple[] = []

  boundaries.forEach((point) => {
    if (Array.isArray(point) && point.length >= 2) {
      const lat = Number(point[0])
      const lng = Number(point[1])
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        result.push([lat, lng])
      }
      return
    }

    if (point && typeof point === "object") {
      const candidate = point as RawBoundaryPoint
      const lat = candidate.lat ?? candidate.latitude ?? candidate.coordinates?.[0]
      const lng = candidate.lng ?? candidate.longitude ?? candidate.coordinates?.[1]
      if (lat != null && lng != null) {
        const latNumber = Number(lat)
        const lngNumber = Number(lng)
        if (Number.isFinite(latNumber) && Number.isFinite(lngNumber)) {
          result.push([latNumber, lngNumber])
        }
      }
    }
  })

  return result
}

function calculateCentroid(points: LatLngTuple[]): LatLngTuple | null {
  if (!points.length) {
    return null
  }

  const sum = points.reduce(
    (acc, [lat, lng]) => {
      acc.lat += lat
      acc.lng += lng
      return acc
    },
    { lat: 0, lng: 0 },
  )

  return [sum.lat / points.length, sum.lng / points.length]
}

function formatDate(value?: string | null) {
  if (!value) return "--"
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) {
    return "--"
  }
  return parsed.toLocaleString()
}

export function SatelliteDataProvider({ children }: { children: ReactNode }) {
  const [fields, setFields] = useState<SatelliteField[]>([])
  const [fieldsLoading, setFieldsLoading] = useState(true)
  const [fieldsError, setFieldsError] = useState<string | undefined>(undefined)
  const [observations, setObservations] = useState<
    Record<string, FieldObservation | undefined>
  >({})
  const [loadingObservations, setLoadingObservations] = useState<
    Record<string, boolean | undefined>
  >({})
  const [observationErrors, setObservationErrors] = useState<
    Record<string, string | undefined>
  >({})

  const loadFields = useCallback(async () => {
    const supabase = createClient()
    setFieldsLoading(true)
    setFieldsError(undefined)

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError) {
        throw new Error(authError.message)
      }

      if (!authData?.user) {
        throw new Error("Authentication required to load fields")
      }

      const { data, error } = await supabase
        .from("fields")
        .select("id,name,crop_type,area,boundaries,status")
        .eq("status", "active")

      if (error) {
        throw new Error(error.message)
      }

      const rows = data ?? []
      const fieldIds = rows.map((field) => field.id)
      const latestImageryByField: Record<string, string | null> = {}

      if (fieldIds.length > 0) {
        const { data: monitoringData, error: monitoringError } = await supabase
          .from("crop_monitoring")
          .select("field_id,monitoring_date")
          .in("field_id", fieldIds)
          .order("monitoring_date", { ascending: false })

        if (!monitoringError && monitoringData) {
          monitoringData.forEach((record) => {
            if (!latestImageryByField[record.field_id]) {
              latestImageryByField[record.field_id] = record.monitoring_date
            }
          })
        }
      }

      const normalized = rows.map((field) => {
        const boundaries = normalizeBoundaries(field.boundaries)
        const centroid = calculateCentroid(boundaries)
        return {
          id: field.id,
          name: field.name,
          cropType: field.crop_type,
          area: field.area,
          boundaries,
          centroid,
          lastObservationAt: latestImageryByField[field.id] ?? null,
        } satisfies SatelliteField
      })

      setFields(normalized)
    } catch (error) {
      console.error("[satellite-map] Failed to load fields", error)
      setFields([])
      setFieldsError(
        error instanceof Error ? error.message : "Unable to load fields from Supabase",
      )
    } finally {
      setFieldsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFields()
  }, [loadFields])

  const refreshObservation = useCallback(
    async (fieldId: string) => {
      const field = fields.find((item) => item.id === fieldId)
      if (!field) {
        return
      }

      if (!field.centroid) {
        setObservationErrors((prev) => ({
          ...prev,
          [fieldId]: "Field boundaries are missing",
        }))
        return
      }

      if (loadingObservations[fieldId]) {
        return
      }

      setLoadingObservations((prev) => ({ ...prev, [fieldId]: true }))
      setObservationErrors((prev) => ({ ...prev, [fieldId]: undefined }))

      try {
        const data = await getSatelliteData(field.centroid[0], field.centroid[1])
        setObservations((prev) => ({ ...prev, [fieldId]: data }))
        setFields((prev) =>
          prev.map((existing) =>
            existing.id === fieldId
              ? { ...existing, lastObservationAt: data.timestamp }
              : existing,
          ),
        )
      } catch (error) {
        console.error(`[satellite-map] Failed to load metrics for ${fieldId}`, error)
        setObservationErrors((prev) => ({
          ...prev,
          [fieldId]:
            error instanceof Error ? error.message : "Unable to fetch satellite metrics",
        }))
      } finally {
        setLoadingObservations((prev) => ({ ...prev, [fieldId]: false }))
      }
    },
    [fields, loadingObservations],
  )

  const refreshAllObservations = useCallback(async () => {
    await Promise.all(fields.map((field) => refreshObservation(field.id)))
  }, [fields, refreshObservation])

  const value = useMemo(
    () => ({
      fields,
      fieldsLoading,
      fieldsError,
      observations,
      observationErrors,
      loadingObservations,
      refreshFields: loadFields,
      refreshObservation,
      refreshAllObservations,
    }),
    [
      fields,
      fieldsLoading,
      fieldsError,
      observations,
      observationErrors,
      loadingObservations,
      loadFields,
      refreshObservation,
      refreshAllObservations,
    ],
  )

  return (
    <SatelliteDataContext.Provider value={value}>
      {children}
    </SatelliteDataContext.Provider>
  )
}

export function useSatelliteData() {
  const context = useContext(SatelliteDataContext)
  if (!context) {
    throw new Error("useSatelliteData must be used within a SatelliteDataProvider")
  }
  return context
}

function MapBoundsHandler({
  onBoundsChange,
}: {
  onBoundsChange: (bounds: LatLngBounds) => void
}) {
  const map = useMapEvents({
    moveend: () => onBoundsChange(map.getBounds()),
    zoomend: () => onBoundsChange(map.getBounds()),
  })

  useEffect(() => {
    onBoundsChange(map.getBounds())
  }, [map, onBoundsChange])

  return null
}

function getHealthColorClass(ndvi?: number) {
  if (ndvi == null) return "text-gray-400"
  if (ndvi >= 0.7) return "text-green-500"
  if (ndvi >= 0.45) return "text-yellow-500"
  return "text-red-500"
}

function getHealthStatus(ndvi?: number) {
  if (ndvi == null) return "No data"
  if (ndvi >= 0.7) return "Excellent"
  if (ndvi >= 0.45) return "Good"
  return "Needs Attention"
}

function getPolygonColor(ndvi?: number) {
  if (ndvi == null) return "#9ca3af"
  if (ndvi >= 0.7) return "#22c55e"
  if (ndvi >= 0.45) return "#eab308"
  return "#ef4444"
}

export function SatelliteMap({
  center = [30.0444, 31.2357],
  zoom = 10,
  height = "400px",
  showControls = true,
  onLocationSelect,
}: SatelliteMapProps) {
  const {
    fields,
    fieldsLoading,
    fieldsError,
    observations,
    observationErrors,
    loadingObservations,
    refreshObservation,
  } = useSatelliteData()

  const [mapCenter, setMapCenter] = useState<LatLngTuple>(center)
  const [mapZoom, setMapZoom] = useState(zoom)
  const [selectedLocation, setSelectedLocation] = useState<LatLngTuple | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const [bounds, setBounds] = useState<LatLngBounds | null>(null)

  useEffect(() => {
    const fallbackCenter = center
    const fieldWithCentroid = fields.find((field) => field.centroid)
    if (fieldWithCentroid?.centroid) {
      setMapCenter(fieldWithCentroid.centroid)
      const nextZoom = Math.max(mapRef.current?.getZoom() ?? zoom, 12)
      setMapZoom(nextZoom)
      if (mapRef.current) {
        mapRef.current.flyTo(fieldWithCentroid.centroid, nextZoom, {
          duration: 1,
        })
      }
      return
    }

    setMapCenter(fallbackCenter)
  }, [fields, center, zoom])

  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.setView(mapCenter, mapZoom)
    }
  }, [mapCenter, mapZoom])

  useEffect(() => {
    if (!bounds) return
    const visibleFields = fields.filter((field) => {
      if (field.boundaries.length > 0) {
        return field.boundaries.some(([lat, lng]) =>
          bounds.contains(L.latLng(lat, lng)),
        )
      }

      if (field.centroid) {
        return bounds.contains(L.latLng(field.centroid[0], field.centroid[1]))
      }

      return false
    })

    visibleFields.forEach((field) => {
      if (!observations[field.id] && !loadingObservations[field.id]) {
        void refreshObservation(field.id)
      }
    })
  }, [bounds, fields, observations, loadingObservations, refreshObservation])

  const handleMapClick = (e: L.LeafletMouseEvent) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const averageNdvi = useMemo(() => {
    const values = fields
      .map((field) => observations[field.id]?.ndvi)
      .filter((value): value is number => value != null)
    if (!values.length) return null
    return values.reduce((acc, value) => acc + value, 0) / values.length
  }, [fields, observations])

  const totalArea = useMemo(() => {
    return fields.reduce((acc, field) => acc + (Number(field.area) || 0), 0)
  }, [fields])

  const fieldsNeedingAttention = useMemo(() => {
    return fields.filter((field) => {
      const ndvi = observations[field.id]?.ndvi
      return ndvi != null && ndvi < 0.45
    })
  }, [fields, observations])

  return (
    <div className="w-full space-y-4">
      {showControls && (
        <div className="mb-2 flex flex-wrap gap-2">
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
          zoom={mapZoom}
          style={{ height: "100%", width: "100%" }}
          whenCreated={(map) => {
            mapRef.current = map
            setBounds(map.getBounds())
          }}
          onClick={handleMapClick}
        >
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
          />

          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            opacity={0.7}
          />

          <MapBoundsHandler onBoundsChange={setBounds} />

          {fields.map((field) => {
            const observation = observations[field.id]
            const isLoadingObservation = loadingObservations[field.id]
            const error = observationErrors[field.id]
            const polygonColor = getPolygonColor(observation?.ndvi)

            if (field.boundaries.length === 0 && field.centroid) {
              return (
                <Marker key={field.id} position={field.centroid}>
                  <Popup>
                    <div className="p-2 min-w-[200px] space-y-2 text-sm">
                      <div>
                        <h3 className="font-semibold text-lg">{field.name}</h3>
                        <p className="text-xs text-gray-400">{field.cropType ?? "Unknown crop"}</p>
                      </div>
                      <div className="space-y-1">
                        <p>
                          <span className="font-medium">Area:</span>{" "}
                          {field.area ? `${Number(field.area).toFixed(2)} ha` : "--"}
                        </p>
                        <p>
                          <span className="font-medium">Health:</span>{" "}
                          <span className={getHealthColorClass(observation?.ndvi)}>
                            {observation?.ndvi?.toFixed(2) ?? "--"} ({getHealthStatus(observation?.ndvi)})
                          </span>
                        </p>
                      <p>
                        <span className="font-medium">Last imagery:</span>{" "}
                        {formatDate(observation?.timestamp ?? field.lastObservationAt)}
                      </p>
                      </div>
                      {error && <p className="text-xs text-red-400">{error}</p>}
                      <button
                        onClick={() => void refreshObservation(field.id)}
                        className="px-2 py-1 text-xs bg-primary text-white rounded hover:bg-primary/80 transition-colors"
                      >
                        {isLoadingObservation ? "Loading..." : "Refresh"}
                      </button>
                    </div>
                  </Popup>
                </Marker>
              )
            }

            if (field.boundaries.length === 0) {
              return null
            }

            return (
              <Polygon
                key={field.id}
                positions={field.boundaries}
                pathOptions={{
                  color: polygonColor,
                  fillColor: polygonColor,
                  fillOpacity: 0.35,
                  weight: 2,
                }}
              >
                <Popup>
                  <div className="p-2 min-w-[220px] space-y-2 text-sm">
                    <div>
                      <h3 className="font-semibold text-lg">{field.name}</h3>
                      <p className="text-xs text-gray-400">{field.cropType ?? "Unknown crop"}</p>
                    </div>
                    <div className="space-y-1">
                      <p>
                        <span className="font-medium">Area:</span>{" "}
                        {field.area ? `${Number(field.area).toFixed(2)} ha` : "--"}
                      </p>
                      <p>
                        <span className="font-medium">NDVI:</span>{" "}
                        <span className={getHealthColorClass(observation?.ndvi)}>
                          {observation?.ndvi?.toFixed(2) ?? "--"} ({getHealthStatus(observation?.ndvi)})
                        </span>
                      </p>
                      <p>
                        <span className="font-medium">EVI:</span>{" "}
                        {observation?.evi?.toFixed(2) ?? "--"}
                      </p>
                      <p>
                        <span className="font-medium">Last imagery:</span>{" "}
                        {formatDate(observation?.timestamp ?? field.lastObservationAt)}
                      </p>
                      {observation?.timestamp && (
                        <p className="text-xs text-gray-500">
                          Updated {formatDate(observation.timestamp)}
                        </p>
                      )}
                    </div>
                    {error && <p className="text-xs text-red-400">{error}</p>}
                    <button
                      onClick={() => void refreshObservation(field.id)}
                      className="px-2 py-1 text-xs bg-primary text-white rounded hover:bg-primary/80 transition-colors"
                    >
                      {isLoadingObservation ? "Loading..." : "Refresh"}
                    </button>
                  </div>
                </Popup>
              </Polygon>
            )
          })}

          {selectedLocation && (
            <Marker position={selectedLocation}>
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold mb-2">Selected Location</h3>
                  <p className="text-sm">
                    <span className="font-medium">Lat:</span>{" "}
                    {selectedLocation[0].toFixed(6)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Lng:</span>{" "}
                    {selectedLocation[1].toFixed(6)}
                  </p>
                  <button
                    onClick={() => setSelectedLocation(null)}
                    className="mt-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                  >
                    Clear Selection
                  </button>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-xl space-y-1">
          <h3 className="font-semibold text-sm text-gray-300">Total Fields Monitored</h3>
          {fieldsLoading ? (
            <div className="h-6 w-16 bg-white/10 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-primary">{fields.length}</p>
          )}
        </div>
        <div className="glass-card p-4 rounded-xl space-y-1">
          <h3 className="font-semibold text-sm text-gray-300">Average NDVI</h3>
          {fieldsLoading ? (
            <div className="h-6 w-20 bg-white/10 animate-pulse rounded" />
          ) : averageNdvi != null ? (
            <p className="text-2xl font-bold text-green-500">{averageNdvi.toFixed(2)}</p>
          ) : (
            <p className="text-sm text-gray-400">Awaiting satellite metrics</p>
          )}
        </div>
        <div className="glass-card p-4 rounded-xl space-y-1">
          <h3 className="font-semibold text-sm text-gray-300">Fields Needing Attention</h3>
          {fieldsLoading ? (
            <div className="h-6 w-20 bg-white/10 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-red-400">{fieldsNeedingAttention.length}</p>
          )}
        </div>
        <div className="glass-card p-4 rounded-xl space-y-1 md:col-span-3 lg:col-span-1">
          <h3 className="font-semibold text-sm text-gray-300">Total Area</h3>
          {fieldsLoading ? (
            <div className="h-6 w-24 bg-white/10 animate-pulse rounded" />
          ) : (
            <p className="text-2xl font-bold text-blue-400">{totalArea.toFixed(2)} ha</p>
          )}
        </div>
      </div>

      {fieldsError && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {fieldsError}
        </div>
      )}
    </div>
  )
}
