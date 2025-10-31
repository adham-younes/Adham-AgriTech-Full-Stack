import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { SatelliteMap } from "@/components/satellite-map"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Satellite, MapPin, Activity, TrendingUp, AlertTriangle, Download, RefreshCw } from "lucide-react"
import { fetchLatestSentinelObservation } from "@/lib/services/copernicus"
import { getLatestObservationForField, saveObservation } from "@/lib/services/satellite-storage"
import { reportSatelliteError } from "@/lib/services/satellite-logger"
import type { Polygon } from "geojson"

interface FieldRecord {
  id: string
  name: string
  area: number | null
  crop_type: string | null
  boundaries: any
  farms: {
    name: string
    latitude: number
    longitude: number
  } | null
}

interface FieldWithObservation {
  id: string
  name: string
  area: number | null
  cropType: string | null
  centroid: [number, number]
  polygon: Polygon
  boundaryLatLngs: [number, number][]
  observation: {
    observedAt: string
    ndvi: number
    evi: number
    ndwi: number
    savi: number
    cloudCover?: number | null
    quicklookUrl?: string | null
    maskUrl?: string | null
  } | null
}

function parseBoundaries(boundaries: any): [number, number][] | null {
  if (!boundaries) return null

  if (Array.isArray(boundaries)) {
    if (boundaries.length === 0) return null

    if (Array.isArray(boundaries[0])) {
      return (boundaries as Array<[number, number]>).map((point) => [point[0], point[1]])
    }

    if (typeof boundaries[0] === "object" && boundaries[0] !== null) {
      return (boundaries as Array<{ lat: number; lng: number }>).map((point) => [point.lat, point.lng])
    }
  }

  if (typeof boundaries === "object" && boundaries !== null && "coordinates" in boundaries) {
    const coords = (boundaries as { coordinates: number[][][] }).coordinates?.[0]
    if (Array.isArray(coords)) {
      return coords.map(([lng, lat]) => [lat, lng])
    }
  }

  return null
}

function polygonFromLatLng(points: [number, number][]): Polygon | null {
  if (!points || points.length < 3) {
    return null
  }

  const coordinates = points.map(([lat, lng]) => [lng, lat])
  const first = coordinates[0]
  if (coordinates[coordinates.length - 1][0] !== first[0] || coordinates[coordinates.length - 1][1] !== first[1]) {
    coordinates.push(first)
  }

  return {
    type: "Polygon",
    coordinates: [coordinates],
  }
}

function fallbackPolygon(lat: number, lng: number): { polygon: Polygon; latLngs: [number, number][] } {
  const delta = 0.01
  const latLngs: [number, number][] = [
    [lat - delta, lng - delta],
    [lat - delta, lng + delta],
    [lat + delta, lng + delta],
    [lat + delta, lng - delta],
  ]
  return {
    polygon: {
      type: "Polygon",
      coordinates: [
        [
          [lng - delta, lat - delta],
          [lng + delta, lat - delta],
          [lng + delta, lat + delta],
          [lng - delta, lat + delta],
          [lng - delta, lat - delta],
        ],
      ],
    },
    latLngs,
  }
}

function centroidFromLatLng(points: [number, number][]): [number, number] {
  if (points.length === 0) {
    return [30.0444, 31.2357]
  }

  const sum = points.reduce(
    (acc, [lat, lng]) => {
      acc[0] += lat
      acc[1] += lng
      return acc
    },
    [0, 0],
  )

  return [sum[0] / points.length, sum[1] / points.length]
}

function hoursBetween(a: string, b: Date): number {
  return Math.abs(new Date(a).getTime() - b.getTime()) / (1000 * 60 * 60)
}

function formatIndex(value: number | null | undefined): string {
  if (value === null || value === undefined) return "-"
  return value.toFixed(3)
}

export default async function SatellitePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return (
      <div className="space-y-4">
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle>Satellite Monitoring</CardTitle>
            <CardDescription>Requires authentication to view satellite insights.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const { data: fields, error: fieldsError } = await supabase
    .from("fields")
    .select("id, name, area, crop_type, boundaries, farms(name, latitude, longitude)")
    .order("name")

  if (fieldsError) {
    await reportSatelliteError(fieldsError, {
      userId: user.id,
      context: "dashboard.satellite.loadFields",
    })
    return (
      <div className="space-y-4">
        <Card className="glass-card border-destructive/40">
          <CardHeader>
            <CardTitle className="text-destructive">Unable to load fields</CardTitle>
            <CardDescription>Please try again later or contact support.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const now = new Date()
  const fieldObservations: FieldWithObservation[] = []
  const errorMessages: string[] = []

  for (const field of (fields as FieldRecord[]) ?? []) {
    const parsed = parseBoundaries(field.boundaries)
    let polygon = parsed ? polygonFromLatLng(parsed) : null

    const fallbackLat = field.farms?.latitude ?? 30.0444
    const fallbackLng = field.farms?.longitude ?? 31.2357

    if (!polygon) {
      const fallback = fallbackPolygon(fallbackLat, fallbackLng)
      polygon = fallback.polygon
      const centroid = centroidFromLatLng(fallback.latLngs)
      fieldObservations.push({
        id: field.id,
        name: field.name,
        area: field.area,
        cropType: field.crop_type,
        centroid,
        polygon,
        boundaryLatLngs: fallback.latLngs,
        observation: null,
      })
      errorMessages.push(`${field.name}: boundaries missing – using fallback geometry.`)
      continue
    }

    const boundaryLatLngs = parsed ?? []
    const centroid = centroidFromLatLng(boundaryLatLngs)

    const latest = await getLatestObservationForField(supabase, field.id)
    let observationRow = latest
    let fallbackObservation: Awaited<ReturnType<typeof fetchLatestSentinelObservation>> = null

    const needsRefresh = !latest || hoursBetween(latest.observed_at, now) > 24
    if (needsRefresh) {
      const fresh = await fetchLatestSentinelObservation({
        geometry: polygon,
      })

      if (fresh) {
        const saved = await saveObservation(supabase, user.id, field.id, fresh)
        observationRow = saved ?? observationRow
        fallbackObservation = saved ? null : fresh
      } else {
        errorMessages.push(`${field.name}: no recent Sentinel-2 scene available.`)
      }
    }

    fieldObservations.push({
      id: field.id,
      name: field.name,
      area: field.area,
      cropType: field.crop_type,
      centroid,
      polygon,
      boundaryLatLngs,
      observation:
        observationRow
          ? {
              observedAt: observationRow.observed_at,
              ndvi: observationRow.ndvi ?? 0,
              evi: observationRow.evi ?? 0,
              ndwi: observationRow.ndwi ?? 0,
              savi: observationRow.savi ?? 0,
              cloudCover: observationRow.cloud_cover,
              quicklookUrl: observationRow.quicklook_url,
              maskUrl: observationRow.mask_url,
            }
          : fallbackObservation
            ? {
                observedAt: fallbackObservation.timestamp,
                ndvi: fallbackObservation.indices.ndvi,
                evi: fallbackObservation.indices.evi,
                ndwi: fallbackObservation.indices.ndwi,
                savi: fallbackObservation.indices.savi,
                cloudCover: fallbackObservation.cloudCover,
                quicklookUrl: fallbackObservation.quicklookUrl,
                maskUrl: fallbackObservation.maskUrl,
              }
            : null,
    })
  }

  const observedFields = fieldObservations.filter((field) => field.observation)
  const quicklookField = observedFields.find((field) => field.observation?.quicklookUrl)
  const meanIndex = observedFields.reduce(
    (acc, field) => {
      if (!field.observation) return acc
      acc.ndvi += field.observation.ndvi
      acc.evi += field.observation.evi
      acc.ndwi += field.observation.ndwi
      acc.savi += field.observation.savi
      return acc
    },
    { ndvi: 0, evi: 0, ndwi: 0, savi: 0 },
  )

  const count = observedFields.length || 1
  const averageIndices = {
    ndvi: meanIndex.ndvi / count,
    evi: meanIndex.evi / count,
    ndwi: meanIndex.ndwi / count,
    savi: meanIndex.savi / count,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            Satellite Monitoring
          </h1>
          <p className="text-gray-400 mt-2">Real Sentinel-2 insights across your managed fields.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/dashboard/satellite">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Link>
          </Button>
          {quicklookField?.observation?.quicklookUrl && (
            <Button variant="outline" size="sm" asChild>
              <a href={quicklookField.observation.quicklookUrl} target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-2" />
                Latest Quicklook
              </a>
            </Button>
          )}
        </div>
      </div>

      {errorMessages.length > 0 && (
        <Card className="border-yellow-500/50 bg-yellow-500/5">
          <CardContent className="py-4 text-sm text-yellow-200 space-y-1">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4" />
              <span>Some fields could not be fully processed:</span>
            </div>
            <ul className="list-disc list-inside text-yellow-100">
              {errorMessages.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Satellite className="h-5 w-5 text-primary" />
            Live Satellite View
          </CardTitle>
          <CardDescription>Interactive Sentinel-2 boundaries with NDVI overlays.</CardDescription>
        </CardHeader>
        <CardContent>
          <SatelliteMap
            height="600px"
            showControls
            fields={fieldObservations.map((field) => ({
              id: field.id,
              name: field.name,
              centroid: field.centroid,
              boundaries: field.boundaryLatLngs,
              cropType: field.cropType,
              observation: field.observation,
            }))}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5 text-green-500" />
              NDVI / EVI / NDWI
            </CardTitle>
            <CardDescription>Latest vegetation indices across your fields</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span>Average NDVI</span>
              <Badge variant="secondary" className="bg-green-500/20 text-green-300">
                {formatIndex(averageIndices.ndvi)}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Average EVI</span>
              <Badge variant="secondary" className="bg-emerald-500/20 text-emerald-300">
                {formatIndex(averageIndices.evi)}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Average NDWI</span>
              <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
                {formatIndex(averageIndices.ndwi)}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Average SAVI</span>
              <Badge variant="secondary" className="bg-lime-500/20 text-lime-300">
                {formatIndex(averageIndices.savi)}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              Observed Fields
            </CardTitle>
            <CardDescription>Coverage and recency of Sentinel-2 captures</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span>Total fields</span>
              <span className="font-semibold text-white">{fieldObservations.length}</span>
            </div>
            <div className="flex justify-between">
              <span>With recent imagery (&lt;24h)</span>
              <span className="font-semibold text-white">{observedFields.length}</span>
            </div>
            <div className="flex justify-between">
              <span>Cloud cover average</span>
              <span className="font-semibold text-white">
                {observedFields.length
                  ? `${(
                      observedFields.reduce((acc, field) => acc + (field.observation?.cloudCover ?? 0), 0) /
                      observedFields.length
                    ).toFixed(1)}%`
                  : "-"}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MapPin className="h-5 w-5 text-orange-500" />
              Recent Alerts
            </CardTitle>
            <CardDescription>Fields missing updated imagery</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {fieldObservations.filter((field) => !field.observation).length === 0 ? (
              <p className="text-muted-foreground">All fields have fresh imagery.</p>
            ) : (
              <ul className="space-y-2">
                {fieldObservations
                  .filter((field) => !field.observation)
                  .map((field) => (
                    <li key={field.id} className="flex items-center justify-between">
                      <span>{field.name}</span>
                      <Badge variant="secondary" className="bg-orange-500/20 text-orange-300">
                        Pending
                      </Badge>
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>Field Observations</CardTitle>
          <CardDescription>Download Sentinel-2 quicklooks and classification masks per field.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-xs uppercase text-muted-foreground">
              <tr className="border-b border-primary/10">
                <th className="py-3 text-left">Field</th>
                <th className="py-3 text-left">Observed</th>
                <th className="py-3 text-center">NDVI</th>
                <th className="py-3 text-center">EVI</th>
                <th className="py-3 text-center">NDWI</th>
                <th className="py-3 text-center">SAVI</th>
                <th className="py-3 text-center">Quicklook</th>
                <th className="py-3 text-center">Mask</th>
              </tr>
            </thead>
            <tbody>
              {fieldObservations.map((field) => (
                <tr key={field.id} className="border-b border-primary/5">
                  <td className="py-3">
                    <div className="flex flex-col">
                      <span className="font-semibold text-white">{field.name}</span>
                      {field.cropType && <span className="text-xs text-muted-foreground">{field.cropType}</span>}
                    </div>
                  </td>
                  <td className="py-3 text-sm text-muted-foreground">
                    {field.observation ? new Date(field.observation.observedAt).toLocaleString() : "Pending"}
                  </td>
                  <td className="py-3 text-center text-white">{field.observation ? formatIndex(field.observation.ndvi) : "-"}</td>
                  <td className="py-3 text-center text-white">{field.observation ? formatIndex(field.observation.evi) : "-"}</td>
                  <td className="py-3 text-center text-white">{field.observation ? formatIndex(field.observation.ndwi) : "-"}</td>
                  <td className="py-3 text-center text-white">{field.observation ? formatIndex(field.observation.savi) : "-"}</td>
                  <td className="py-3 text-center">
                    {field.observation?.quicklookUrl ? (
                      <Button variant="outline" size="sm" asChild>
                        <a href={field.observation.quicklookUrl} target="_blank" rel="noopener noreferrer">
                          Download
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">N/A</span>
                    )}
                  </td>
                  <td className="py-3 text-center">
                    {field.observation?.maskUrl ? (
                      <Button variant="outline" size="sm" asChild>
                        <a href={field.observation.maskUrl} target="_blank" rel="noopener noreferrer">
                          Mask
                        </a>
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">N/A</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  )
}
