"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Loader2, TrendingUp, Eye, Droplets, Sun } from "lucide-react"
import Link from "next/link"

interface CropData {
  id: string
  field: string
  crop: string
  health: number
  growthStage: string
  lastUpdate: string
  ndvi: number
  moisture: number
  temperature: number
}

export default function CropMonitoringPage() {
  const [monitoring, setMonitoring] = useState<CropData[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedField, setSelectedField] = useState<CropData | null>(null)

  useEffect(() => {
    fetchMonitoring()
  }, [])

  async function fetchMonitoring() {
    try {
      // Mock data for demo
      const mockData: CropData[] = [
        {
          id: "1",
          field: "Field Alpha",
          crop: "Wheat",
          health: 85,
          growthStage: "Flowering",
          lastUpdate: "2025-01-21",
          ndvi: 0.72,
          moisture: 65,
          temperature: 28
        },
        {
          id: "2",
          field: "Field Beta",
          crop: "Corn",
          health: 92,
          growthStage: "Mature",
          lastUpdate: "2025-01-21",
          ndvi: 0.78,
          moisture: 70,
          temperature: 30
        },
        {
          id: "3",
          field: "Field Gamma",
          crop: "Tomatoes",
          health: 78,
          growthStage: "Growing",
          lastUpdate: "2025-01-20",
          ndvi: 0.65,
          moisture: 60,
          temperature: 26
        }
      ]
      
      setMonitoring(mockData)
    } catch (error) {
      console.error("Error fetching crop monitoring:", error)
    } finally {
      setLoading(false)
    }
  }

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

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold">Crop Monitoring</h2>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add Monitoring
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Eye className="h-5 w-5" />
            Field Overview
          </h3>
          <div className="space-y-4">
            {monitoring.map((crop) => (
              <div
                key={crop.id}
                className="p-4 border rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setSelectedField(crop)}
              >
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h4 className="font-semibold">{crop.field}</h4>
                    <p className="text-sm text-gray-600">{crop.crop}</p>
                  </div>
                  <Badge className={getHealthColor(crop.health)}>
                    {crop.health}% - {getHealthStatus(crop.health)}
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3" />
                    <span>NDVI: {crop.ndvi}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Droplets className="h-3 w-3" />
                    <span>Moisture: {crop.moisture}%</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Sun className="h-3 w-3" />
                    <span>{crop.temperature}°C</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Stage: {crop.growthStage} • {crop.lastUpdate}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">Satellite View</h3>
          <div className="bg-gray-100 rounded-lg h-96 flex items-center justify-center border border-gray-300">
            <div className="text-center">
              <Eye className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">Satellite Map Component</p>
              <p className="text-sm text-gray-500">
                Interactive map would be rendered here with real satellite imagery
              </p>
            </div>
          </div>
        </Card>
      </div>

      {selectedField && (
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">
            {selectedField.field} - Detailed Analysis
          </h3>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{selectedField.health}%</div>
              <div className="text-sm text-gray-600">Health Score</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{selectedField.ndvi}</div>
              <div className="text-sm text-gray-600">NDVI Index</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-600">{selectedField.moisture}%</div>
              <div className="text-sm text-gray-600">Soil Moisture</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{selectedField.temperature}°C</div>
              <div className="text-sm text-gray-600">Temperature</div>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}
