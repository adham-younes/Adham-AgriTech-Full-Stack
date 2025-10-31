"use client"

import { useMemo } from "react"
import {
  SatelliteMap,
  SatelliteDataProvider,
  useSatelliteData,
} from "@/components/satellite-map"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Satellite,
  Activity,
  TrendingUp,
  AlertTriangle,
  Download,
  RefreshCw,
  Eye,
} from "lucide-react"

function SatelliteDashboardContent() {
  const {
    fields,
    fieldsLoading,
    fieldsError,
    observations,
    loadingObservations,
    observationErrors,
    refreshAllObservations,
  } = useSatelliteData()

  const isFetchingMetrics = useMemo(() => {
    return Object.values(loadingObservations).some(Boolean)
  }, [loadingObservations])

  const averageNdvi = useMemo(() => {
    const values = fields
      .map((field) => observations[field.id]?.ndvi)
      .filter((value): value is number => value != null)
    if (!values.length) return null
    return values.reduce((acc, value) => acc + value, 0) / values.length
  }, [fields, observations])

  const bestField = useMemo(() => {
    return fields.reduce<{ name: string; ndvi: number } | null>((acc, field) => {
      const ndvi = observations[field.id]?.ndvi
      if (ndvi == null) return acc
      if (!acc || ndvi > acc.ndvi) {
        return { name: field.name, ndvi }
      }
      return acc
    }, null)
  }, [fields, observations])

  const lowestField = useMemo(() => {
    return fields.reduce<{ name: string; ndvi: number } | null>((acc, field) => {
      const ndvi = observations[field.id]?.ndvi
      if (ndvi == null) return acc
      if (!acc || ndvi < acc.ndvi) {
        return { name: field.name, ndvi }
      }
      return acc
    }, null)
  }, [fields, observations])

  const coverage = useMemo(() => {
    const withData = fields.filter((field) => observations[field.id])
    const withoutData = fields.length - withData.length
    return {
      withData: withData.length,
      withoutData,
    }
  }, [fields, observations])

  const unresolvedAlerts = useMemo(() => {
    return fields.filter((field) => {
      const observation = observations[field.id]
      if (!observation) return false
      return observation.ndvi < 0.45
    })
  }, [fields, observations])

  const lastErrorField = useMemo(() => {
    return Object.entries(observationErrors).find(([, error]) => Boolean(error))
  }, [observationErrors])

  const handleLocationSelect = (lat: number, lng: number) => {
    console.log("Selected location:", lat, lng)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Satellite Monitoring
          </h1>
          <p className="text-gray-400 mt-2">
            Real-time satellite imagery and field analysis
          </p>
          {fieldsError && (
            <p className="mt-2 text-sm text-red-300">
              Unable to load fields: {fieldsError}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={fieldsLoading || isFetchingMetrics}
            onClick={() => void refreshAllObservations()}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            {isFetchingMetrics ? "Refreshing" : "Refresh Data"}
          </Button>
          <Button variant="outline" size="sm" disabled={fieldsLoading}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Satellite className="h-5 w-5 text-primary" />
            Live Satellite View
          </CardTitle>
          <CardDescription>
            Interactive satellite imagery with field monitoring and analysis
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SatelliteMap
            height="600px"
            showControls={true}
            onLocationSelect={handleLocationSelect}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5 text-green-500" />
              NDVI Overview
            </CardTitle>
            <CardDescription>
              Vegetation health summary across monitored fields
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {fieldsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-white/10 rounded animate-pulse" />
                <div className="h-4 bg-white/10 rounded animate-pulse" />
                <div className="h-4 bg-white/10 rounded animate-pulse" />
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span>Average NDVI</span>
                  <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                    {averageNdvi != null ? averageNdvi.toFixed(2) : "--"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Healthiest field</span>
                  <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                    {bestField ? `${bestField.name} (${bestField.ndvi.toFixed(2)})` : "--"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span>Lowest NDVI</span>
                  <Badge variant="secondary" className="bg-orange-500/20 text-orange-300">
                    {lowestField ? `${lowestField.name} (${lowestField.ndvi.toFixed(2)})` : "--"}
                  </Badge>
                </div>
                {isFetchingMetrics && (
                  <p className="text-xs text-gray-400">
                    Fetching latest satellite metrics...
                  </p>
                )}
                {lastErrorField && (
                  <p className="text-xs text-red-300">
                    Failed to update field {lastErrorField[0]}: {lastErrorField[1]}
                  </p>
                )}
              </div>
            )}
            <Button className="w-full" size="sm" disabled={fieldsLoading}>
              <Eye className="h-4 w-4 mr-2" />
              View Analysis
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Data Coverage
            </CardTitle>
            <CardDescription>
              Current monitoring coverage across your fields
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {fieldsLoading ? (
              <div className="space-y-2">
                <div className="h-4 bg-white/10 rounded animate-pulse" />
                <div className="h-4 bg-white/10 rounded animate-pulse" />
                <div className="h-4 bg-white/10 rounded animate-pulse" />
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Fields with live data</span>
                  <span className="text-blue-400">{coverage.withData}</span>
                </div>
                <div className="flex justify-between">
                  <span>Awaiting updates</span>
                  <span className="text-blue-400">{coverage.withoutData}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total monitored fields</span>
                  <span className="text-blue-400">{fields.length}</span>
                </div>
              </div>
            )}
            <Button className="w-full" size="sm" variant="outline" disabled={fieldsLoading}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Coverage
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              Field Alerts
            </CardTitle>
            <CardDescription>
              Issues requiring attention based on vegetation health
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            {fieldsLoading ? (
              <div className="space-y-2">
                <div className="h-16 bg-white/10 rounded animate-pulse" />
                <div className="h-16 bg-white/10 rounded animate-pulse" />
              </div>
            ) : unresolvedAlerts.length ? (
              <div className="space-y-3">
                {unresolvedAlerts.map((field) => (
                  <div
                    key={field.id}
                    className="p-3 rounded-lg bg-orange-500/10 border border-orange-500/20"
                  >
                    <p className="text-sm font-medium text-orange-400">{field.name}</p>
                    <p className="text-xs text-gray-400">
                      NDVI {observations[field.id]?.ndvi?.toFixed(2) ?? "--"} - check irrigation and crop health
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No alerts detected</p>
            )}
            <Button className="w-full" size="sm" variant="outline" disabled={fieldsLoading}>
              View All Alerts
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common satellite monitoring tasks
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col gap-2" disabled={fieldsLoading}>
              <Activity className="h-6 w-6" />
              <span className="text-xs">NDVI Analysis</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" disabled={fieldsLoading}>
              <TrendingUp className="h-6 w-6" />
              <span className="text-xs">Growth Tracking</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" disabled={fieldsLoading}>
              <AlertTriangle className="h-6 w-6" />
              <span className="text-xs">Issue Detection</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2" disabled={fieldsLoading}>
              <Download className="h-6 w-6" />
              <span className="text-xs">Export Data</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function SatellitePage() {
  return (
    <SatelliteDataProvider>
      <SatelliteDashboardContent />
    </SatelliteDataProvider>
  )
}
