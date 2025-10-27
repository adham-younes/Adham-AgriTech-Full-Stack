"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Cloud, CloudRain, Sun, Wind, Droplets, Eye, Thermometer, MapPin, Loader2 } from "lucide-react"

export default function WeatherPage() {
  const [weatherData, setWeatherData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [location, setLocation] = useState("Cairo, Egypt")
  const [searchLocation, setSearchLocation] = useState("")

  const fetchWeatherData = async (loc: string) => {
    setLoading(true)
    try {
      // Simulate API call to weather service
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      // Mock weather data
      setWeatherData({
        location: loc,
        current: {
          temperature: 28,
          feelsLike: 30,
          humidity: 65,
          windSpeed: 12,
          visibility: 10,
          pressure: 1013,
          uvIndex: 6,
          condition: "Partly Cloudy",
          icon: "partly-cloudy"
        },
        forecast: [
          { day: "Today", high: 30, low: 22, condition: "Partly Cloudy", icon: "partly-cloudy", rainChance: 20 },
          { day: "Tomorrow", high: 32, low: 24, condition: "Sunny", icon: "sunny", rainChance: 5 },
          { day: "Wednesday", high: 29, low: 21, condition: "Cloudy", icon: "cloudy", rainChance: 30 },
          { day: "Thursday", high: 27, low: 20, condition: "Light Rain", icon: "rain", rainChance: 60 },
          { day: "Friday", high: 31, low: 23, condition: "Sunny", icon: "sunny", rainChance: 10 },
          { day: "Saturday", high: 33, low: 25, condition: "Partly Cloudy", icon: "partly-cloudy", rainChance: 15 },
          { day: "Sunday", high: 30, low: 22, condition: "Sunny", icon: "sunny", rainChance: 5 }
        ],
        agricultural: {
          soilTemperature: 26,
          soilMoisture: 45,
          evapotranspiration: 4.2,
          growingDegreeDays: 12,
          frostRisk: "Low",
          optimalPlanting: "Good conditions for wheat, barley"
        },
        lastUpdated: new Date().toISOString()
      })
    } catch (error) {
      console.error("Failed to fetch weather data:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchWeatherData(location)
  }, [])

  const handleSearch = () => {
    if (searchLocation.trim()) {
      setLocation(searchLocation)
      fetchWeatherData(searchLocation)
      setSearchLocation("")
    }
  }

  const getWeatherIcon = (condition: string) => {
    switch (condition) {
      case "sunny":
        return <Sun className="h-6 w-6 text-yellow-500" />
      case "partly-cloudy":
        return <Cloud className="h-6 w-6 text-gray-500" />
      case "cloudy":
        return <Cloud className="h-6 w-6 text-gray-600" />
      case "rain":
        return <CloudRain className="h-6 w-6 text-blue-500" />
      default:
        return <Cloud className="h-6 w-6 text-gray-500" />
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-sky-100 p-4">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="bg-white rounded-2xl p-6 shadow-lg mb-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="h-12 w-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Cloud className="h-6 w-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl font-bold text-gray-900">Weather Forecast</h1>
              <p className="text-gray-600">Get accurate weather data for agricultural planning</p>
            </div>
          </div>
          
          {/* Location Search */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Enter location (city, country)"
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <Button onClick={handleSearch} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Search"}
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-12 shadow-lg text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
            <p className="text-gray-600">Loading weather data...</p>
          </div>
        ) : weatherData ? (
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Current Weather */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">Current Weather</h2>
                    <p className="text-sm text-gray-600 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {weatherData.location}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-4xl font-bold text-gray-900">
                      {weatherData.current.temperature}°C
                    </div>
                    <div className="text-sm text-gray-600">
                      Feels like {weatherData.current.feelsLike}°C
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 rounded-lg p-3 text-center">
                    <Droplets className="h-5 w-5 text-blue-600 mx-auto mb-1" />
                    <div className="text-xs text-gray-600">Humidity</div>
                    <div className="font-semibold text-blue-900">{weatherData.current.humidity}%</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-3 text-center">
                    <Wind className="h-5 w-5 text-green-600 mx-auto mb-1" />
                    <div className="text-xs text-gray-600">Wind Speed</div>
                    <div className="font-semibold text-green-900">{weatherData.current.windSpeed} km/h</div>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-3 text-center">
                    <Eye className="h-5 w-5 text-purple-600 mx-auto mb-1" />
                    <div className="text-xs text-gray-600">Visibility</div>
                    <div className="font-semibold text-purple-900">{weatherData.current.visibility} km</div>
                  </div>
                  <div className="bg-orange-50 rounded-lg p-3 text-center">
                    <Thermometer className="h-5 w-5 text-orange-600 mx-auto mb-1" />
                    <div className="text-xs text-gray-600">UV Index</div>
                    <div className="font-semibold text-orange-900">{weatherData.current.uvIndex}</div>
                  </div>
                </div>
              </div>

              {/* 7-Day Forecast */}
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">7-Day Forecast</h2>
                <div className="space-y-3">
                  {weatherData.forecast.map((day: any, index: number) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-3">
                        {getWeatherIcon(day.icon)}
                        <div>
                          <div className="font-medium text-gray-900">{day.day}</div>
                          <div className="text-sm text-gray-600">{day.condition}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <span className="font-semibold text-gray-900">{day.high}°</span>
                          <span className="text-gray-600 ml-1">{day.low}°</span>
                        </div>
                        <div className="text-right">
                          <div className="text-xs text-blue-600 flex items-center gap-1">
                            <Droplets className="h-3 w-3" />
                            {day.rainChance}%
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Agricultural Insights */}
            <div className="space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Agricultural Data</h2>
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-green-900">Soil Temperature</span>
                      <span className="font-bold text-green-600">{weatherData.agricultural.soilTemperature}°C</span>
                    </div>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-blue-900">Soil Moisture</span>
                      <span className="font-bold text-blue-600">{weatherData.agricultural.soilMoisture}%</span>
                    </div>
                  </div>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-purple-900">Evapotranspiration</span>
                      <span className="font-bold text-purple-600">{weatherData.agricultural.evapotranspiration} mm</span>
                    </div>
                  </div>
                  <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-sm font-medium text-orange-900">Growing Degree Days</span>
                      <span className="font-bold text-orange-600">{weatherData.agricultural.growingDegreeDays}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Farming Recommendations</h2>
                <div className="space-y-3">
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium text-green-900">Frost Risk</span>
                    </div>
                    <p className="text-xs text-green-800">{weatherData.agricultural.frostRisk}</p>
                  </div>
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="h-2 w-2 bg-blue-500 rounded-full"></div>
                      <span className="text-sm font-medium text-blue-900">Optimal Planting</span>
                    </div>
                    <p className="text-xs text-blue-800">{weatherData.agricultural.optimalPlanting}</p>
                  </div>
                </div>
              </div>

              <div className="text-center text-xs text-gray-500">
                Last updated: {new Date(weatherData.lastUpdated).toLocaleString()}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
