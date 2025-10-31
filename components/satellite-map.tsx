"use client"

import { useState, useEffect, useRef } from "react"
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

type Language = "ar" | "en"

interface SatelliteMapProps {
  center?: [number, number]
  zoom?: number
  height?: string
  showControls?: boolean
  onLocationSelect?: (lat: number, lng: number) => void
  language?: Language
}

export function SatelliteMap({
  center = [30.0444, 31.2357], // Cairo, Egypt
  zoom = 10,
  height = "400px",
  showControls = true,
  onLocationSelect,
  language = "en",
}: SatelliteMapProps) {
  const [mapCenter, setMapCenter] = useState<[number, number]>(center)
  const [mapZoom, setMapZoom] = useState(zoom)
  const [selectedLocation, setSelectedLocation] = useState<[number, number] | null>(null)
  const [satelliteData, setSatelliteData] = useState<any>(null)

  // Demo satellite data
  const demoFields = [
    {
      id: 1,
      name: { ar: "حقل ألفا", en: "Field Alpha" },
      coordinates: [30.0444, 31.2357] as [number, number],
      crop: { ar: "قمح", en: "Wheat" },
      health: 85,
      area: 2.5,
      lastUpdate: "2025-01-21"
    },
    {
      id: 2,
      name: { ar: "حقل بيتا", en: "Field Beta" },
      coordinates: [30.0544, 31.2457] as [number, number],
      crop: { ar: "ذرة", en: "Corn" },
      health: 72,
      area: 3.2,
      lastUpdate: "2025-01-21"
    },
    {
      id: 3,
      name: { ar: "حقل جاما", en: "Field Gamma" },
      coordinates: [30.0344, 31.2257] as [number, number],
      crop: { ar: "أرز", en: "Rice" },
      health: 91,
      area: 1.8,
      lastUpdate: "2025-01-21"
    }
  ]

  const t = {
    ar: {
      cairo: "القاهرة",
      alexandria: "الإسكندرية",
      luxor: "الأقصر",
      aswan: "أسوان",
      crop: "المحصول",
      area: "المساحة",
      health: "الحالة الصحية",
      lastUpdate: "آخر تحديث",
      viewDetails: "عرض التفاصيل",
      analyze: "تحليل",
      selected: "الموقع المحدد",
      lat: "د.ش",
      lng: "د.ج",
      clear: "مسح التحديد",
      totalFields: "إجمالي الحقول",
      averageHealth: "متوسط الصحة",
      totalArea: "إجمالي المساحة",
      hectares: "هكتار",
      excellent: "ممتاز",
      good: "جيد",
      needsAttention: "يحتاج متابعة",
    },
    en: {
      cairo: "Cairo",
      alexandria: "Alexandria",
      luxor: "Luxor",
      aswan: "Aswan",
      crop: "Crop",
      area: "Area",
      health: "Health",
      lastUpdate: "Last Update",
      viewDetails: "View Details",
      analyze: "Analyze",
      selected: "Selected Location",
      lat: "Lat",
      lng: "Lng",
      clear: "Clear Selection",
      totalFields: "Total Fields Monitored",
      averageHealth: "Average Health",
      totalArea: "Total Area",
      hectares: "hectares",
      excellent: "Excellent",
      good: "Good",
      needsAttention: "Needs Attention",
    },
  }

  const labels = t[language]

  const handleMapClick = (e: any) => {
    const { lat, lng } = e.latlng
    setSelectedLocation([lat, lng])
    onLocationSelect?.(lat, lng)
  }

  const getHealthColor = (health: number) => {
    if (health >= 80) return "text-green-500"
    if (health >= 60) return "text-yellow-500"
    return "text-red-500"
  }

  const getHealthStatus = (health: number) => {
    if (health >= 80) return labels.excellent
    if (health >= 60) return labels.good
    return labels.needsAttention
  }

  return (
    <div className="w-full">
      {showControls && (
        <div className="mb-4 flex flex-wrap gap-2">
          <button
            onClick={() => setMapCenter([30.0444, 31.2357])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            {labels.cairo}
          </button>
          <button
            onClick={() => setMapCenter([31.2001, 29.9187])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            {labels.alexandria}
          </button>
          <button
            onClick={() => setMapCenter([25.6872, 32.6396])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            {labels.luxor}
          </button>
          <button
            onClick={() => setMapCenter([26.8206, 30.8025])}
            className="px-3 py-1 text-xs bg-primary/20 text-primary rounded-lg hover:bg-primary/30 transition-colors"
          >
            {labels.aswan}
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
          onClick={handleMapClick}
        >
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
          {demoFields.map((field) => (
            <Marker key={field.id} position={field.coordinates}>
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <h3 className="font-semibold text-lg mb-2">{field.name[language]}</h3>
                  <div className="space-y-1 text-sm">
                    <p><span className="font-medium">{labels.crop}:</span> {field.crop[language]}</p>
                    <p><span className="font-medium">{labels.area}:</span> {field.area} {labels.hectares}</p>
                    <p><span className="font-medium">{labels.health}:</span>
                      <span className={`ml-1 ${getHealthColor(field.health)}`}>
                        {field.health}% - {getHealthStatus(field.health)}
                      </span>
                    </p>
                    <p><span className="font-medium">{labels.lastUpdate}:</span> {field.lastUpdate}</p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button className="px-2 py-1 text-xs bg-primary text-white rounded hover:bg-primary/80 transition-colors">
                      {labels.viewDetails}
                    </button>
                    <button className="px-2 py-1 text-xs bg-gray-200 text-gray-700 rounded hover:bg-gray-300 transition-colors">
                      {labels.analyze}
                    </button>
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
                  <h3 className="font-semibold mb-2">{labels.selected}</h3>
                  <p className="text-sm">
                    <span className="font-medium">{labels.lat}:</span> {selectedLocation[0].toFixed(6)}
                  </p>
                  <p className="text-sm">
                    <span className="font-medium">{labels.lng}:</span> {selectedLocation[1].toFixed(6)}
                  </p>
                  <button
                    onClick={() => setSelectedLocation(null)}
                    className="mt-2 px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600 transition-colors"
                  >
                    {labels.clear}
                  </button>
                </div>
              </Popup>
            </Marker>
          )}
        </MapContainer>
      </div>

      {/* Satellite Data Summary */}
      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{labels.totalFields}</h3>
          <p className="text-2xl font-bold text-primary">{demoFields.length}</p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{labels.averageHealth}</h3>
          <p className="text-2xl font-bold text-green-500">
            {Math.round(demoFields.reduce((acc, field) => acc + field.health, 0) / demoFields.length)}%
          </p>
        </div>
        <div className="glass-card p-4 rounded-xl">
          <h3 className="font-semibold text-sm mb-2">{labels.totalArea}</h3>
          <p className="text-2xl font-bold text-blue-500">
            {demoFields.reduce((acc, field) => acc + field.area, 0).toFixed(1)} {labels.hectares}
          </p>
        </div>
      </div>
    </div>
  )
}