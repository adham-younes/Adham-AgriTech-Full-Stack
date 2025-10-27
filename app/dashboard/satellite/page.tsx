"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  Satellite, 
  MapPin, 
  Activity, 
  TrendingUp, 
  AlertTriangle,
  Download,
  RefreshCw,
  Eye
} from "lucide-react"

interface FieldData {
  id: string
  name: string
  location: string
  crop: string
  health: number
  ndvi: number
  area: number
  lastUpdate: string
  coordinates: { lat: number; lng: number }
}

export default function SatellitePage() {
  const [fields, setFields] = useState<FieldData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedField, setSelectedField] = useState<FieldData | null>(null)

  useEffect(() => {
    // Mock data for demo
    const mockFields: FieldData[] = [
      {
        id: "1",
        name: "Field Alpha",
        location: "Nile Delta, Egypt",
        crop: "Wheat",
        health: 85,
        ndvi: 0.72,
        area: 120,
        lastUpdate: "2025-01-21",
        coordinates: { lat: 30.0626, lng: 31.2497 }
      },
      {
        id: "2",
        name: "Field Beta",
        location: "Upper Egypt",
        crop: "Corn",
        health: 92,
        ndvi: 0.78,
        area: 85,
        lastUpdate: "2025-01-21",
        coordinates: { lat: 26.8206, lng: 30.8025 }
      },
      {
        id: "3",
        name: "Field Gamma",
        location: "Western Desert",
        crop: "Tomatoes",
        health: 78,
        ndvi: 0.65,
        area: 45,
        lastUpdate: "2025-01-20",
        coordinates: { lat: 25.2854, lng: 32.6421 }
      }
    ]
    
    setTimeout(() => {
      setFields(mockFields)
      setLoading(false)
    }, 1000)
  }, [])

  const getHealthColor = (health: number) => {
    if (health >= 80) return "bg-green-500"
    if (health >= 60) return "bg-yellow-500"
    return "bg-red-500"
  }

  const getHealthStatus = (health: number) => {
    if (health >= 80) return "Excellent"
    if (health >= 60) return "Good"
    return "Needs Attention"
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Satellite Monitoring
          </h1>
          <p className="text-gray-400 mt-2">
            Real-time satellite imagery and field analysis
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh Data
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      {/* Map Placeholder */}
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Satellite className="h-5 w-5" />
            Satellite View
          </CardTitle>
          <CardDescription>
            Interactive map with field boundaries and health indicators
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="bg-gray-900 rounded-lg h-96 flex items-center justify-center border border-gray-700">
            <div className="text-center">
              <Satellite className="h-16 w-16 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 mb-2">Satellite Map Component</p>
              <p className="text-sm text-gray-500">
                Interactive map would be rendered here with real satellite imagery
              </p>
              <div className="mt-4 space-y-2">
                {fields.map((field) => (
                  <div key={field.id} className="flex items-center justify-between bg-gray-800 rounded p-2 max-w-md mx-auto">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-green-400" />
                      <span className="text-sm text-white">{field.name}</span>
                    </div>
                    <Badge className={getHealthColor(field.health)}>
                      {field.health}%
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Field Analysis */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {fields.map((field) => (
          <Card 
            key={field.id} 
            className="glass-card cursor-pointer hover:border-green-500/50 transition-all"
            onClick={() => setSelectedField(field)}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{field.name}</CardTitle>
                <Badge className={getHealthColor(field.health)}>
                  {getHealthStatus(field.health)}
                </Badge>
              </div>
              <CardDescription className="flex items-center gap-1">
                <MapPin className="h-4 w-4" />
                {field.location}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Crop</p>
                    <p className="font-semibold">{field.crop}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">Area</p>
                    <p className="font-semibold">{field.area} ha</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-400">Health Score</p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-700 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${getHealthColor(field.health)}`}
                          style={{ width: `${field.health}%` }}
                        />
                      </div>
                      <span className="text-sm font-medium">{field.health}%</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-gray-400">NDVI</p>
                    <p className="font-semibold text-green-400">{field.ndvi}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-gray-700">
                  <p className="text-xs text-gray-500">
                    Last updated: {field.lastUpdate}
                  </p>
                  <Button variant="ghost" size="sm">
                    <Eye className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Selected Field Details */}
      {selectedField && (
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              {selectedField.name} - Detailed Analysis
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{selectedField.health}%</div>
                <div className="text-sm text-gray-400">Health Score</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">{selectedField.ndvi}</div>
                <div className="text-sm text-gray-400">NDVI Index</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{selectedField.area} ha</div>
                <div className="text-sm text-gray-400">Field Area</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-400">{selectedField.crop}</div>
                <div className="text-sm text-gray-400">Current Crop</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}