"use client"

import { useState, useEffect, useRef } from "react"
import { MapContainer, TileLayer, Marker, Popup, Rectangle, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix for default markers in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
})

interface FieldData {
  id: string
  name: string
  bounds: [[number, number], [number, number]]
  crop: string
  health: number
  ndvi: number
  area: number
  lastUpdate: string
}

interface SatelliteMapProps {
  center?: [number, number]
  zoom?: number
  height?: string
  showControls?: boolean
  onFieldSelect?: (field: FieldData) => void
  enableFieldSelection?: boolean
}

function MapEvents({ onFieldSelect, enableFieldSelection }: { 
  onFieldSelect?: (bounds: [[number, number], [number, number]]) => void
  enableFieldSelection?: boolean 
}) {
  const [isSelecting, setIsSelecting] = useState(false)
  const [startPoint, setStartPoint] = useState<L.LatLng | null>(null)
  const [currentBounds, setCurrentBounds] = useState<[[number, number], [number, number]] | null>(null)

  useMapEvents({
    mousedown: (e) => {
      if (enableFieldSelection) {
        setIsSelecting(true)
        setStartPoint(e.latlng)
      }
    },
    mousemove: (e) => {
      if (isSelecting && startPoint) {
        const bounds: [[number, number], [number, number]] = [
          [startPoint.lat, startPoint.lng],
          [e.latlng.lat, e.latlng.lng]
        ]
        setCurrentBounds(bounds)
      }
    },
    mouseup: (e) => {
      if (isSelecting && startPoint && onFieldSelect) {
        const bounds: [[number, number], [number, number]] = [
          [startPoint.lat, startPoint.lng],
          [e.latlng.lat, e.latlng.lng]
        ]
        onFieldSelect(bounds)
        setIsSelecting(false)
        setStartPoint(null)
        setCurrentBounds(null)
      }
    }
  })

  return currentBounds ? (
    <Rectangle
      bounds={currentBounds}
      pathOptions={{ color: '#10b981', weight: 2, fillOpacity: 0.2 }}
    />
  ) : null
}

export function SatelliteMap({ 
  center = [30.0444, 31.2357], // Cairo, Egypt
  zoom = 10,
  height = "400px",
  showControls = true,
  onFieldSelect,
  enableFieldSelection = true
}: SatelliteMapProps) {
  const [mapCenter, setMapCenter] = useState<[number, number]>(center)
  const [mapZoom, setMapZoom] = useState(zoom)
  const [selectedField, setSelectedField] = useState<FieldData | null>(null)
  const [satelliteData, setSatelliteData] = useState<FieldData[]>([])

  // Demo satellite data with real field boundaries
  const demoFields: FieldData[] = [
    {
      id: "1",
      name: "Field Alpha - Wheat",
      bounds: [[30.0400, 31.2300], [30.0500, 31.2400]],
      crop: "Wheat",
      health: 85,
      ndvi: 0.72,
      area: 2.5,
      lastUpdate: "2025-01-21"
    },
    {
      id: "2", 
      name: "Field Beta - Corn",
      bounds: [[30.0550, 31.2450], [30.0650, 31.2550]],
      crop: "Corn",
      health: 92,
      ndvi: 0.78,
      area: 3.1,
      lastUpdate: "2025-01-21"
    },
    {
      id: "3",
      name: "Field Gamma - Tomatoes",
      bounds: [[30.0350, 31.2250], [30.0450, 31.2350]],
      crop: "Tomatoes",
      health: 78,
      ndvi: 0.65,
      area: 1.8,
      lastUpdate: "2025-01-20"
    }
  ]

  useEffect(() => {
    setSatelliteData(demoFields)
  }, [])

  const handleFieldSelect = (field: FieldData) => {
    setSelectedField(field)
    if (onFieldSelect) {
      onFieldSelect(field)
    }
  }

  const handleNewFieldSelection = (bounds: [[number, number], [number, number]]) => {
    // Calculate area and create new field
    const newField: FieldData = {
      id: Date.now().toString(),
      name: `New Field ${satelliteData.length + 1}`,
      bounds,
      crop: "Unknown",
      health: 0,
      ndvi: 0,
      area: calculateArea(bounds),
      lastUpdate: new Date().toISOString().split('T')[0]
    }
    
    setSatelliteData([...satelliteData, newField])
    handleFieldSelect(newField)
  }

  const calculateArea = (bounds: [[number, number], [number, number]]): number => {
    // Simple area calculation (rough approximation)
    const latDiff = Math.abs(bounds[1][0] - bounds[0][0])
    const lngDiff = Math.abs(bounds[1][1] - bounds[0][1])
    return Math.round((latDiff * lngDiff * 111 * 111) * 100) / 100 // Convert to km²
  }

  const getHealthColor = (health: number): string => {
    if (health >= 80) return '#10b981' // green
    if (health >= 60) return '#f59e0b' // amber  
    return '#ef4444' // red
  }

  return (
    <div className="relative w-full" style={{ height }}>
      <MapContainer
        center={mapCenter}
        zoom={mapZoom}
        style={{ height: '100%', width: '100%' }}
        className="z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://www.mapbox.com/">Mapbox</a>'
          url="https://api.mapbox.com/styles/v1/mapbox/satellite-v9/tiles/{z}/{x}/{y}?access_token=pk.eyJ1IjoiYWRoYW15b3VuZXMiLCJhIjoiY21oNG9hazRhMXU3ZDJtcjQ3dHRuc294eCJ9.HxS1sq3AKWkeq4r_Yx73MA"
        />
        
        <MapEvents 
          onFieldSelect={handleNewFieldSelection}
          enableFieldSelection={enableFieldSelection}
        />

        {satelliteData.map((field) => (
          <Rectangle
            key={field.id}
            bounds={field.bounds}
            pathOptions={{
              color: getHealthColor(field.health),
              weight: 2,
              fillOpacity: 0.3,
              fillColor: getHealthColor(field.health)
            }}
            eventHandlers={{
              click: () => handleFieldSelect(field)
            }}
          >
            <Popup>
              <div className="text-sm">
                <h3 className="font-bold">{field.name}</h3>
                <p>Crop: {field.crop}</p>
                <p>Health: {field.health}%</p>
                <p>NDVI: {field.ndvi}</p>
                <p>Area: {field.area} km²</p>
                <p>Last Update: {field.lastUpdate}</p>
              </div>
            </Popup>
          </Rectangle>
        ))}
      </MapContainer>

      {showControls && (
        <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <h3 className="font-semibold text-sm mb-2">Legend</h3>
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-green-500 rounded"></div>
              <span>Healthy (80%+)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-amber-500 rounded"></div>
              <span>Moderate (60-79%)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded"></div>
              <span>Poor (&lt;60%)</span>
            </div>
          </div>
        </div>
      )}

      {enableFieldSelection && (
        <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
          <p className="text-xs text-gray-600">Click and drag to select field area</p>
        </div>
      )}
    </div>
  )
}