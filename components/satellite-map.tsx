"use client"

import { Fragment, useMemo, useState, useEffect } from "react"
import { MapContainer, TileLayer, Marker, Polygon, Popup } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface FieldObservationOnMap {
  id: string
  name: string
  centroid: [number, number]
  boundaries: [number, number][]
  cropType?: string | null
  observation?: {
    observedAt: string
    ndvi: number
    evi: number
    ndwi: number
    savi: number
    cloudCover?: number | null
  } | null
}

interface SatelliteMapProps {
  center?: [number, number]
  zoom?: number
  height?: string
  showControls?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
  fields?: FieldObservationOnMap[]
}

function ndviToHealth(ndvi: number): { label: string; value: number } {
  const healthPercent = Math.min(Math.max(((ndvi + 1) / 2) * 100, 0), 100)
  let label = "Needs Attention"
  if (healthPercent >= 75) label = "Excellent"
  else if (healthPercent >= 55) label = "Good"
  else if (healthPercent >= 35) label = "Fair"
  return { label, value: Math.round(healthPercent) }
}

export function SatelliteMap({
  center,
  zoom = 11,
  height = "400px",
  showControls = true,
  onLocationSelect,
  fields = [],
}: SatelliteMapProps) {
  const defaultCenter: [number, number] = center ?? fields[0]?.centroid ?? [30.0444, 31.2357]
  const [mapCenter, setMapCenter] = useState<[number, number]>(defaultCenter)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)

  useEffect(() => {
    setMapCenter(defaultCenter)
  }, [defaultCenter[0], defaultCenter[1]])

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const summary = useMemo(() => {
    if (!fields.length) {
      return {
        total: 0,
        avgNdvi: 0,
        avgEvi: 0,
        observed: 0,
      }
    }

    const observed = fields.filter((field) => field.observation)
    if (observed.length === 0) {
      return {
        total: fields.length,
        avgNdvi: 0,
        avgEvi: 0,
        observed: 0,
      }
    }

    const totals = observed.reduce(
      (acc, field) => {
        if (!field.observation) return acc
        acc.ndvi += field.observation.ndvi
        acc.evi += field.observation.evi
        return acc
      },
      { ndvi: 0, evi: 0 },
    )

    return {
      total: fields.length,
      avgNdvi: totals.ndvi / observed.length,
      avgEvi: totals.evi / observed.length,
      observed: observed.length,
    }
  }, [fields])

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

      <div className="rounded-xl overflow-hidden border border-primary/20 shadow-lg" style={{ height }}>
        <MapContainer
          center={mapCenter}
          zoom={zoom}
          style={{ height: "100%", width: "100%" }}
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

          {fields.map((field) => (
            <Fragment key={field.id}>
              {field.boundaries.length > 0 && (
                <Polygon
                  positions={field.boundaries.map(([lat, lng]) => [lat, lng])}
                  pathOptions={{ color: "#22c55e", weight: 2, fillOpacity: 0.1 }}
                />
              )}
              <Marker position={field.centroid}>
                <Popup>
                  <div className="p-2 min-w-[220px] space-y-2">
                    <div>
                      <h3 className="font-semibold text-lg">{field.name}</h3>
                      {field.cropType && <p className="text-xs text-muted-foreground">{field.cropType}</p>}
                    </div>
                    {field.observation ? (
                      <div className="space-y-1 text-sm">
                        <p>
                          <span className="font-medium">Observed:</span> {new Date(field.observation.observedAt).toLocaleString()}
                        </p>
                        <p>
                          <span className="font-medium">NDVI:</span> {field.observation.ndvi.toFixed(3)}
                        </p>
                        <p>
                          <span className="font-medium">EVI:</span> {field.observation.evi.toFixed(3)}
                        </p>
                        <p>
                          <span className="font-medium">NDWI:</span> {field.observation.ndwi.toFixed(3)}
                        </p>
                        <p>
                          <span className="font-medium">SAVI:</span> {field.observation.savi.toFixed(3)}
                        </p>
                        {field.observation.cloudCover !== undefined && (
                          <p>
                            <span className="font-medium">Cloud cover:</span> {field.observation.cloudCover?.toFixed(1) ?? "0"}%
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {(() => {
                            const health = ndviToHealth(field.observation!.ndvi)
                            return `${health.label} • ${health.value}%`
                          })()}
                        </p>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">No recent imagery.</p>
                    )}
                  </div>
                </Popup>
              </Marker>
            </Fragment>
          ))}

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
      </div>

      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Total Fields Monitored</h3>
          <p className="text-2xl font-bold text-primary">{summary.total}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Average NDVI</h3>
          <p className="text-2xl font-bold text-primary">{summary.avgNdvi.toFixed(3)}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">Fields with Recent Imagery</h3>
          <p className="text-2xl font-bold text-primary">{summary.observed}</p>
        </div>
      </div>
    </div>
  )
}
