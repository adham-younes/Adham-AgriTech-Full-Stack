"use client"

import { useState, useEffect, useMemo } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import useSWR from "swr"
import { Loader2, RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

type SatelliteField = {
  id: string
  name: string
  area: number | null
  cropType: string | null
  coordinates: { lat: number; lng: number } | null
  indices: { ndvi: number; evi: number; ndwi: number; timestamp: string } | null
  updatedAt: string | null
}

type SatelliteFieldsResponse = {
  fields: SatelliteField[]
}

export type SatelliteMapStatus = {
  isLoading: boolean
  isRefreshing: boolean
  error: string | null
  lastUpdated: string | null
}

const fetchSatelliteFields = async (url: string): Promise<SatelliteFieldsResponse> => {
  const response = await fetch(url, { cache: "no-store" })

  if (!response.ok) {
    let message = "Failed to fetch satellite fields"
    try {
      const body = await response.json()
      if (body && typeof body.error === "string") {
        message = body.error
      }
    } catch {
      // Ignore JSON parsing errors and use default message
    }

    throw new Error(message)
  }

  if (response.status === 204) {
    return { fields: [] }
  }

  return (await response.json()) as SatelliteFieldsResponse
}

function MapViewUpdater({ center }: { center: [number, number] }) {
  const map = useMap()

  useEffect(() => {
    map.setView(center)
  }, [center, map])

  return null
}

interface SatelliteMapProps {
  center?: [number, number]
  zoom?: number
  height?: string
  showControls?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
  onStatusChange?: (status: SatelliteMapStatus) => void
  onRefetch?: (refetch: () => Promise<void>) => void
}

export function SatelliteMap({
  center = [30.0444, 31.2357], // Cairo, Egypt
  zoom = 10,
  height = "400px",
  showControls = true,
  onLocationSelect,
  onStatusChange,
  onRefetch
}: SatelliteMapProps) {
  const [mapCenter, setMapCenter] = useState<[number, number]>(center)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)
  const [hasCentered, setHasCentered] = useState(false)

  useEffect(() => {
    setMapCenter(center)
  }, [center])

  const { data, error, isLoading, isValidating, mutate } = useSWR<SatelliteFieldsResponse>(
    "/api/satellite/fields",
    fetchSatelliteFields,
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: true,
    },
  )

  const fields = data?.fields ?? []

  const fieldsWithCoordinates = useMemo(
    () =>
      fields.filter((field): field is SatelliteField & { coordinates: { lat: number; lng: number } } =>
        Boolean(field.coordinates),
      ),
    [fields],
  )

  const fieldsWithIndices = useMemo(
    () =>
      fields.filter((field): field is SatelliteField & { indices: { ndvi: number; evi: number; ndwi: number; timestamp: string } } =>
        Boolean(field.indices),
      ),
    [fields],
  )

  useEffect(() => {
    if (!hasCentered && fieldsWithCoordinates.length) {
      const firstField = fieldsWithCoordinates[0]
      setMapCenter([firstField.coordinates.lat, firstField.coordinates.lng])
      setHasCentered(true)
    }
  }, [fieldsWithCoordinates, hasCentered])

  useEffect(() => {
    if (onRefetch) {
      onRefetch(async () => {
        await mutate()
      })
    }
  }, [mutate, onRefetch])

  const isRefreshing = isValidating && !isLoading
  const errorMessage = error instanceof Error ? error.message : error ? String(error) : null

  const latestTimestamp = useMemo(() => {
    const timestamps = fields
      .map((field) => field.indices?.timestamp ?? field.updatedAt)
      .filter((value): value is string => Boolean(value))

    if (!timestamps.length) {
      return null
    }

    return timestamps.sort().at(-1) ?? null
  }, [fields])

  useEffect(() => {
    onStatusChange?.({
      isLoading,
      isRefreshing,
      error: errorMessage,
      lastUpdated: latestTimestamp,
    })
  }, [errorMessage, isLoading, isRefreshing, latestTimestamp, onStatusChange])

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const formatIndexValue = (value: number | null | undefined) => {
    if (typeof value !== "number" || Number.isNaN(value)) {
      return "N/A"
    }
    return value.toFixed(2)
  }

  const getIndexColor = (value: number | null | undefined) => {
    if (typeof value !== "number") return "text-muted-foreground"
    if (value >= 0.7) return "text-green-500"
    if (value >= 0.45) return "text-yellow-500"
    return "text-red-500"
  }

  const getIndexBadgeClasses = (value: number | null | undefined) => {
    if (typeof value !== "number") return "bg-muted text-muted-foreground"
    if (value >= 0.7) return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
    if (value >= 0.45) return "bg-amber-500/10 text-amber-400 border border-amber-500/30"
    return "bg-rose-500/10 text-rose-400 border border-rose-500/30"
  }

  const getIndexStatus = (value: number | null | undefined) => {
    if (typeof value !== "number") return "No data"
    if (value >= 0.7) return "Healthy"
    if (value >= 0.45) return "Moderate"
    return "Needs attention"
  }

  const totalArea = useMemo(
    () => fields.reduce((acc, field) => acc + (typeof field.area === "number" ? field.area : 0), 0),
    [fields],
  )

  const averageIndices = useMemo(() => {
    if (!fieldsWithIndices.length) {
      return { ndvi: null, evi: null, ndwi: null }
    }

    const totals = fieldsWithIndices.reduce(
      (acc, field) => {
        acc.ndvi += field.indices.ndvi
        acc.evi += field.indices.evi
        acc.ndwi += field.indices.ndwi
        return acc
      },
      { ndvi: 0, evi: 0, ndwi: 0 },
    )

    const divider = fieldsWithIndices.length

    return {
      ndvi: totals.ndvi / divider,
      evi: totals.evi / divider,
      ndwi: totals.ndwi / divider,
    }
  }, [fieldsWithIndices])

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

      <div className="rounded-xl overflow-hidden border border-primary/20 shadow-lg relative" style={{ height }}>
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
          onClick={handleMapClick}
        >
          <MapViewUpdater center={mapCenter} />
          {/* Satellite Layer */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
          />
          
          {/* Roads Layer */}
          <TileLayer
            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}"
            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
            opacity={0.7}
          />

          {/* Field Markers */}
          {fieldsWithCoordinates.map((field) => (
            <Marker key={field.id} position={[field.coordinates.lat, field.coordinates.lng]}>
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <h3 className="font-semibold text-lg mb-2">{field.name}</h3>
                  <div className="space-y-1 text-sm">
                    <p>
                      <span className="font-medium">Crop:</span> {field.cropType ?? "Unknown"}
                    </p>
                    <p>
                      <span className="font-medium">Area:</span>{" "}
                      {field.area != null ? `${field.area.toFixed(2)} ha` : "N/A"}
                    </p>
                    <p>
                      <span className="font-medium">NDVI:</span>{" "}
                      <span className={`${getIndexColor(field.indices?.ndvi)} font-semibold`}>
                        {formatIndexValue(field.indices?.ndvi)} ({getIndexStatus(field.indices?.ndvi)})
                      </span>
                    </p>
                    <p>
                      <span className="font-medium">EVI:</span>{" "}
                      <span className={getIndexColor(field.indices?.evi)}>
                        {formatIndexValue(field.indices?.evi)}
                      </span>
                    </p>
                    <p>
                      <span className="font-medium">NDWI:</span>{" "}
                      <span className={getIndexColor(field.indices?.ndwi)}>
                        {formatIndexValue(field.indices?.ndwi)}
                      </span>
                    </p>
                    <p>
                      <span className="font-medium">Last Update:</span>{" "}
                      {field.indices?.timestamp
                        ? new Date(field.indices.timestamp).toLocaleString()
                        : field.updatedAt
                          ? new Date(field.updatedAt).toLocaleString()
                          : "N/A"}
                    </p>
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}

          {/* Selected Location Marker */}
          {selectedLocation && (
            <Marker position={selectedLocation}>
              <Popup>
                <div className="p-2">
                  <h3 className="font-semibold mb-2">Selected Location</h3>
                  <p className="text-sm">
                    <span className="font-medium">Lat:</span> {selectedLocation[0].toFixed(6)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">Lng:</span> {selectedLocation[1].toFixed(6)}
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

        {(isLoading || isRefreshing) && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-sm">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              {isLoading ? "Loading satellite fields..." : "Refreshing satellite indices..."}
            </p>
          </div>
        )}

        {errorMessage && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-background/90 backdrop-blur-md">
            <p className="text-sm text-red-500 text-center max-w-xs">
              {errorMessage}
            </p>
            <Button variant="outline" size="sm" onClick={() => mutate()}>
              <RefreshCw className="h-4 w-4 mr-2" /> Try again
            </Button>
          </div>
        )}

        {!errorMessage && !isLoading && !fieldsWithCoordinates.length && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-sm">
            <p className="text-sm text-muted-foreground">No satellite-enabled fields found yet.</p>
            <p className="text-xs text-muted-foreground">Add field boundaries in Supabase to start receiving data.</p>
          </div>
        )}
      </div>

      {/* Satellite Data Summary */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Total Fields Monitored</h3>
          <p className="text-2xl font-bold text-primary">{fields.length}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Total Area</h3>
          <p className="text-2xl font-bold text-blue-500">{totalArea.toFixed(2)} ha</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Average NDVI</h3>
          <p className={`text-2xl font-bold ${getIndexColor(averageIndices.ndvi)}`}>
            {formatIndexValue(averageIndices.ndvi)}
          </p>
          <p className="text-xs text-muted-foreground">{getIndexStatus(averageIndices.ndvi)}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Average EVI</h3>
          <p className={`text-2xl font-bold ${getIndexColor(averageIndices.evi)}`}>
            {formatIndexValue(averageIndices.evi)}
          </p>
          <p className="text-xs text-muted-foreground">{getIndexStatus(averageIndices.evi)}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Average NDWI</h3>
          <p className={`text-2xl font-bold ${getIndexColor(averageIndices.ndwi)}`}>
            {formatIndexValue(averageIndices.ndwi)}
          </p>
          <p className="text-xs text-muted-foreground">{getIndexStatus(averageIndices.ndwi)}</p>
        </div>
      </div>

      <div className="mt-2 text-xs text-muted-foreground">
        {latestTimestamp
          ? `Last satellite update: ${new Date(latestTimestamp).toLocaleString()}`
          : "Waiting for satellite observations..."}
      </div>

      {/* Field index legend */}
      <div className="mt-6 space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Field Index Overview
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3">
          {fields.length === 0 ? (
            <div className="glass-card rounded-xl border border-dashed border-primary/30 p-4 text-sm text-muted-foreground">
              Connect your farms and define field boundaries to populate live satellite metrics here.
            </div>
          ) : (
            fields.map((field) => (
              <div key={field.id} className="glass-card rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm">{field.name}</p>
                    {field.cropType && <p className="text-xs text-muted-foreground">{field.cropType}</p>}
                  </div>
                  {field.indices?.timestamp && (
                    <span className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {new Date(field.indices.timestamp).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">NDVI</span>
                    <Badge variant="secondary" className={`${getIndexBadgeClasses(field.indices?.ndvi)} w-fit`}>
                      {formatIndexValue(field.indices?.ndvi)}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">EVI</span>
                    <Badge variant="secondary" className={`${getIndexBadgeClasses(field.indices?.evi)} w-fit`}>
                      {formatIndexValue(field.indices?.evi)}
                    </Badge>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-medium">NDWI</span>
                    <Badge variant="secondary" className={`${getIndexBadgeClasses(field.indices?.ndwi)} w-fit`}>
                      {formatIndexValue(field.indices?.ndwi)}
                    </Badge>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>{field.area != null ? `${field.area.toFixed(2)} ha` : "Area unknown"}</span>
                  {field.coordinates && (
                    <span>
                      {field.coordinates.lat.toFixed(3)}, {field.coordinates.lng.toFixed(3)}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}