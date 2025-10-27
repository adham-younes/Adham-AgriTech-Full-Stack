"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Map, MapPin, Layers, Download, AlertCircle } from "lucide-react"

export default function SatelliteMapPage() {
  const [mapLoaded, setMapLoaded] = useState(false)
  const [selectedField, setSelectedField] = useState<any>(null)
  const [ndviData, setNdviData] = useState<any>(null)
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => {
    // Initialize map (simplified for demo)
    setMapLoaded(true)
  }, [])

  const handleFieldDraw = () => {
    // Mock field selection
    setSelectedField({
      id: "field_001",
      name: "North Field",
      area: "12.5 hectares",
      coordinates: [[30.0444, 31.2357], [30.0454, 31.2367], [30.0454, 31.2377], [30.0444, 31.2377]],
      crop: "Wheat",
      plantedDate: "2024-11-15"
    })
  }

  const analyzeField = async () => {
    if (!selectedField) return

    setAnalyzing(true)
    try {
      // Simulate satellite data analysis
      await new Promise(resolve => setTimeout(resolve, 3000))
      
      setNdviData({
        averageNDVI: 0.72,
        healthStatus: "Good",
        lastUpdated: "2024-12-26T10:30:00Z",
        issues: [
          { area: "North-East corner", issue: "Possible water stress", severity: "Low" }
        ],
        recommendations: [
          "Monitor soil moisture in NE corner",
          "Consider additional irrigation in affected area"
        ]
      })
    } catch (error) {
      console.error("Analysis failed:", error)
    } finally {
      setAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 shadow-lg mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Map className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Field Satellite Monitoring</h1>
              <p className="text-gray-600">Draw your field boundaries and get health analysis</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Map Section */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Interactive Map</h2>
              <div className="flex gap-2">
                <Button variant="outline" size="sm">
                  <Layers className="h-4 w-4 mr-1" />
                  Layers
                </Button>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-1" />
                  Export
                </Button>
              </div>
            </div>
            
            {/* Map Container */}
            <div className="relative bg-gray-100 rounded-xl h-96 mb-4 overflow-hidden">
              {!mapLoaded ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Map className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                    <p className="text-gray-500">Loading map...</p>
                  </div>
                </div>
              ) : (
                <div className="relative h-full">
                  {/* Mock map background */}
                  <div className="absolute inset-0 bg-gradient-to-br from-green-100 to-blue-100">
                    <div className="absolute inset-0 bg-grid-pattern opacity-10"></div>
                  </div>
                  
                  {/* Field drawing area */}
                  <div className="absolute inset-4 border-2 border-dashed border-blue-400 rounded-lg flex items-center justify-center">
                    {selectedField ? (
                      <div className="text-center">
                        <MapPin className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                        <p className="text-sm font-medium text-gray-900">{selectedField.name}</p>
                        <p className="text-xs text-gray-600">{selectedField.area}</p>
                      </div>
                    ) : (
                      <div className="text-center">
                        <MapPin className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">Click and drag to draw your field</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Map Controls */}
            <div className="flex gap-2">
              <Button 
                onClick={handleFieldDraw}
                variant={selectedField ? "secondary" : "default"}
                className="flex-1"
              >
                <MapPin className="mr-2 h-4 w-4" />
                {selectedField ? "Field Selected" : "Draw Field"}
              </Button>
              <Button 
                onClick={analyzeField}
                disabled={!selectedField || analyzing}
                className="flex-1 bg-blue-600 hover:bg-blue-700"
              >
                {analyzing ? "Analyzing..." : "Analyze Field"}
              </Button>
            </div>
          </div>

          {/* Field Info & Results Section */}
          <div className="space-y-6">
            {/* Field Information */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Field Information</h2>
              
              {!selectedField ? (
                <div className="text-center py-8">
                  <MapPin className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No field selected</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-gray-500">Field Name</label>
                    <p className="font-medium text-gray-900">{selectedField.name}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Area</label>
                    <p className="font-medium text-gray-900">{selectedField.area}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Crop</label>
                    <p className="font-medium text-gray-900">{selectedField.crop}</p>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Planted Date</label>
                    <p className="font-medium text-gray-900">{selectedField.plantedDate}</p>
                  </div>
                </div>
              )}
            </div>

            {/* NDVI Analysis Results */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">NDVI Analysis</h2>
              
              {!ndviData ? (
                <div className="text-center py-8">
                  <Layers className="h-12 w-12 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">
                    {selectedField ? "Click 'Analyze Field' to get results" : "Select a field first"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-green-900">Health Status</span>
                      <span className="text-lg font-bold text-green-600">{ndviData.healthStatus}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-900">Average NDVI</span>
                      <span className="text-lg font-bold text-green-600">{ndviData.averageNDVI}</span>
                    </div>
                  </div>

                  {ndviData.issues.length > 0 && (
                    <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                        <span className="text-sm font-medium text-yellow-900">Issues Detected</span>
                      </div>
                      <ul className="space-y-1">
                        {ndviData.issues.map((issue: any, index: number) => (
                          <li key={index} className="text-xs text-yellow-800">
                            • {issue.area}: {issue.issue} ({issue.severity})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h3 className="text-sm font-medium text-blue-900 mb-2">Recommendations</h3>
                    <ul className="space-y-1">
                      {ndviData.recommendations.map((rec: string, index: number) => (
                        <li key={index} className="text-xs text-blue-800">
                          • {rec}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="text-xs text-gray-500 text-center">
                    Last updated: {new Date(ndviData.lastUpdated).toLocaleString()}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
