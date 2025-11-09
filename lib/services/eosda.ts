// EOS Data Analytics API Integration for satellite imagery and analytics
// Documentation: https://doc.eos.com/
// API Base: https://api.eos.com

export interface EOSDASatelliteImageRequest {
  center: { latitude: number; longitude: number }
  zoom?: number
  size?: { width: number; height: number }
  startDate?: string
  endDate?: string
  cloudCoverage?: number
}

export interface EOSDASatelliteImageResponse {
  id?: string
  url: string
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
  resolution?: number
  cloudCoverage?: number
  capturedAt?: string
  source?: string
}

export interface EOSDANDVIResponse {
  id?: string
  url: string
  ndvi_value: number
  statistics?: {
    mean?: number
    min?: number
    max?: number
  }
  bounds?: {
    north: number
    south: number
    east: number
    west: number
  }
  date: string
}

interface TokenCache {
  token: string
  expiresAt: number
}

// Token cache for future use when implementing OAuth flow
// Currently using API key directly, but structure is ready for token caching
let cachedToken: TokenCache | null = null
const TOKEN_CACHE_TTL = 1000 * 60 * 55 // 55 minutes
const TOKEN_REFRESH_BUFFER = 1000 * 30 // 30 seconds

function getEOSDAConfig() {
  const trim = (v?: string) => (typeof v === "string" ? v.trim() : v)
  const modeEnv = (trim(process.env.EOSDA_API_MODE) || "").toLowerCase()
  const mode: "connect" | "stac" = modeEnv === "connect" ? "connect" : "stac"
  const apiKey = trim(process.env.EOSDA_API_KEY) as string | undefined
  const defaultBase = mode === "connect" ? "https://api-connect.eos.com" : "https://api.eos.com/api/data/v1"
  const apiBaseUrl = (trim(process.env.EOSDA_API_BASE_URL) || defaultBase) as string

  return {
    apiKey,
    apiBaseUrl,
    mode,
    isValid: Boolean(apiKey),
  }
}

export function isEOSDAConfigured(): boolean {
  return getEOSDAConfig().isValid
}

async function getEOSDAToken(): Promise<string> {
  const { apiKey } = getEOSDAConfig()

  if (!apiKey) {
    throw new Error('EOSDA API key not configured')
  }

  const now = Date.now()

  if (
    cachedToken &&
    cachedToken.token === apiKey &&
    cachedToken.expiresAt - TOKEN_REFRESH_BUFFER > now
  ) {
    return cachedToken.token
  }

  // For API key authentication, the token is the API key itself.
  // Some EOSDA endpoints reject unexpected Authorization formats.
  // We will use only X-Api-Key header with the raw key.
  cachedToken = {
    token: apiKey,
    expiresAt: now + TOKEN_CACHE_TTL,
  }

  return cachedToken.token
}

function buildEOSDAUrl(path = ""): string {
  const { apiBaseUrl } = getEOSDAConfig()

  if (!apiBaseUrl) {
    throw new Error("EOSDA API base URL not configured")
  }

  const trimmedBase = apiBaseUrl.replace(/\/+$/, "")
  const normalizedPath = path.replace(/^\/+/, "")

  return normalizedPath ? `${trimmedBase}/${normalizedPath}` : trimmedBase
}

interface EOSDAResponseMeta {
  status: number
  durationMs: number
}

async function requestFromEOSDA<T>(
  path: string,
  init?:
    | (RequestInit & {
        query?: Record<string, string | number | undefined>
        onResponse?: (meta: EOSDAResponseMeta) => void
      })
    | undefined,
): Promise<T> {
  const endpoint = buildEOSDAUrl(path)
  const url = new URL(endpoint)

  const queryParams = init?.query
  if (queryParams) {
    Object.entries(queryParams).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        url.searchParams.set(key, String(value))
      }
    })
  }

  const { query: _unusedQuery, onResponse, ...rest } = init ?? {}
  const token = await getEOSDAToken()

  const headersInit =
    rest.headers instanceof Headers
      ? Object.fromEntries(rest.headers.entries())
      : (rest.headers as Record<string, string>) || {}

  const requestOptions: RequestInit = {
    ...rest,
    headers: {
      "Content-Type": "application/json",
      // Prefer explicit x-api-key header; some gateways are picky about header casing
      "x-api-key": token,
      "X-Api-Key": token,
      Accept: "application/json",
      ...headersInit,
    },
    cache: rest.cache ?? "no-store",
  }

  const startedAt = Date.now()
  const response = await fetch(url.toString(), requestOptions)
  const durationMs = Date.now() - startedAt

  onResponse?.({ status: response.status, durationMs })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`EOSDA request failed (${response.status}): ${errorText}`)
  }

  return (await response.json()) as T
}

// -------------------------------
// Connect-mode helpers
// -------------------------------
function makeTinyPolygonAround(lat: number, lon: number, delta = 0.01) {
  const ring: [number, number][] = [
    [lon - delta, lat - delta],
    [lon + delta, lat - delta],
    [lon + delta, lat + delta],
    [lon - delta, lat + delta],
    [lon - delta, lat - delta],
  ]
  return { type: "Polygon", coordinates: [ring] } as {
    type: "Polygon"
    coordinates: [Array<[number, number]>]
  }
}

function toBBoxFromCenter(lat: number, lon: number, delta = 0.01) {
  const west = lon - delta
  const east = lon + delta
  const south = lat - delta
  const north = lat + delta
  return { west, east, south, north }
}

async function connectSearchViewId(args: {
  latitude: number
  longitude: number
  startDate?: string
  endDate?: string
  cloudCoverage?: number
}): Promise<{ viewId: string | null; cloud?: number; date?: string }> {
  const { latitude, longitude, startDate, endDate, cloudCoverage } = args
  const geom = makeTinyPolygonAround(latitude, longitude)
  const payloadBase = {
    fields: ["sceneID", "cloudCoverage", "tms", "date"],
    limit: 1,
    page: 1,
    search: {
      date: startDate && endDate ? { from: startDate, to: endDate } : undefined,
      cloudCoverage: typeof cloudCoverage === "number" ? { from: 0, to: cloudCoverage } : undefined,
      shapeRelation: "INTERSECTS",
      shape: geom,
    },
    sort: { date: "desc" as const },
  }

  const datasets = [
    "/api/lms/search/v2/sentinel2l2a",
    "/api/lms/search/v2/sentinel2",
  ]

  for (const path of datasets) {
    try {
      const res = await requestFromEOSDA<{
        results?: Array<{ view_id?: string; cloudCoverage?: number; date?: string }>
      }>(path, { method: "POST", body: JSON.stringify(payloadBase) })
      const first = res?.results?.[0]
      if (first?.view_id) {
        return { viewId: first.view_id, cloud: first.cloudCoverage, date: first.date }
      }
    } catch {
      // try next
    }
  }

  return { viewId: null }
}

export async function fetchEOSDASatelliteImage({
  center,
  zoom = 15,
  size = { width: 512, height: 512 },
  startDate,
  endDate,
  cloudCoverage
}: EOSDASatelliteImageRequest): Promise<EOSDASatelliteImageResponse> {
  try {
    const { mode } = getEOSDAConfig()

    if (mode === "connect") {
      const found = await connectSearchViewId({
        latitude: center.latitude,
        longitude: center.longitude,
        startDate,
        endDate,
        cloudCoverage,
      })

      if (!found.viewId) {
        throw new Error('No satellite scenes found (connect)')
      }

      const bbox = toBBoxFromCenter(center.latitude, center.longitude, 0.01)
      const bboxParam = `${bbox.west};${bbox.east};4326/${bbox.south};${bbox.north};4326`
      const bands = 'B04,B03,B02'
      const query = new URLSearchParams({
        viewId: found.viewId,
        bands,
        zoom: String(10),
        bbox: bboxParam,
        width: String(size.width),
        height: String(size.height),
        calibrate: '1',
      })

      return {
        id: found.viewId,
        url: `/api/eosda/proxy?${query.toString()}`,
        bounds: { north: bbox.north, south: bbox.south, east: bbox.east, west: bbox.west },
        cloudCoverage: found.cloud,
        capturedAt: found.date,
        source: 'eosda-connect',
      }
    }

    // Search for satellite scenes
    const searchResponse = await (async () => {
      try {
        return await requestFromEOSDA<{
          data: Array<{
            id: string
            attributes: {
              datetime: string
              cloud_cover?: number
              bbox?: number[]
            }
          }>
        }>("/search", {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            geometry: {
              type: 'Point',
              coordinates: [center.longitude, center.latitude]
            },
            datetime: startDate && endDate ? `${startDate}/${endDate}` : undefined,
            collections: ['sentinel-2-l2a'],
            limit: 1,
            query: {
              'eo:cloud_cover': cloudCoverage ? { lte: cloudCoverage } : undefined
            }
          }),
        })
      } catch (primaryErr) {
        // Fallback to STAC search path commonly used by providers
        return await requestFromEOSDA<{
          data: Array<{
            id: string
            attributes: {
              datetime: string
              cloud_cover?: number
              bbox?: number[]
            }
          }>
        }>("/stac/search", {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            geometry: {
              type: 'Point',
              coordinates: [center.longitude, center.latitude]
            },
            datetime: startDate && endDate ? `${startDate}/${endDate}` : undefined,
            collections: ['sentinel-2-l2a'],
            limit: 1,
            query: {
              'eo:cloud_cover': cloudCoverage ? { lte: cloudCoverage } : undefined
            }
          }),
        })
      }
    })()

    if (!searchResponse.data || searchResponse.data.length === 0) {
      throw new Error('No satellite scenes found')
    }

    const scene = searchResponse.data[0]

    // Get imagery for the scene
    const imageryResponse = await (async () => {
      try {
        return await requestFromEOSDA<{
          data: {
            image_url: string
            bounds: number[]
            datetime: string
            resolution?: number
            cloud_cover?: number
          }
        }>(`/imagery/${scene.id}`, {
          query: {
            format: 'png',
            width: size.width.toString(),
            height: size.height.toString(),
            bbox: `${center.longitude - 0.01},${center.latitude - 0.01},${center.longitude + 0.01},${center.latitude + 0.01}`
          }
        })
      } catch (primaryErr) {
        // Fallback to alternate render path
        return await requestFromEOSDA<{
          data: {
            image_url: string
            bounds: number[]
            datetime: string
            resolution?: number
            cloud_cover?: number
          }
        }>(`/render/${scene.id}`, {
          query: {
            format: 'png',
            width: size.width.toString(),
            height: size.height.toString(),
            bbox: `${center.longitude - 0.01},${center.latitude - 0.01},${center.longitude + 0.01},${center.latitude + 0.01}`
          }
        })
      }
    })()

    const [west, south, east, north] = imageryResponse.data.bounds

    return {
      id: scene.id,
      url: imageryResponse.data.image_url,
      bounds: { north, south, east, west },
      resolution: imageryResponse.data.resolution,
      cloudCoverage: imageryResponse.data.cloud_cover,
      capturedAt: imageryResponse.data.datetime,
      source: 'eosda'
    }
  } catch (error) {
    console.error('EOSDA satellite image error:', error)
    throw new Error('Failed to fetch EOSDA satellite image')
  }
}

export async function fetchEOSDANDVI(
  {
    center,
    startDate,
    endDate,
  }: {
    center: { latitude: number; longitude: number }
    startDate?: Date
    endDate?: Date
  },
  options?: { onResponse?: (meta: EOSDAResponseMeta) => void },
): Promise<EOSDANDVIResponse> {
  try {
    const { mode } = getEOSDAConfig()

    if (mode === 'connect') {
      const geom = makeTinyPolygonAround(center.latitude, center.longitude)
      const body = {
        type: 'mt_stats',
        params: {
          bm_type: 'NDVI',
          date_start: startDate ? startDate.toISOString().slice(0, 10) : undefined,
          date_end: endDate ? endDate.toISOString().slice(0, 10) : undefined,
          geometry: geom,
          sensors: ['sentinel2'],
          limit: 10,
        },
      }

      const created = await requestFromEOSDA<{ status: string; task_id?: string }>(
        '/api/gdw/api',
        { method: 'POST', body: JSON.stringify(body), onResponse: options?.onResponse },
      )

      if (!created.task_id) throw new Error('NDVI task creation failed')

      const result = await requestFromEOSDA<{
        result?: Array<{ date?: string; indexes?: { NDVI?: { average?: number } } }>
      }>(`/api/gdw/api/${created.task_id}`)

      const entry = result?.result?.[0]
      const mean = entry?.indexes?.NDVI?.average
      if (typeof mean !== 'number') throw new Error('NDVI result unavailable (connect)')

      return {
        id: entry?.date,
        url: '',
        ndvi_value: mean,
        statistics: { mean },
        bounds: undefined,
        date: entry?.date || new Date().toISOString(),
      }
    }

    // Get NDVI statistics
    const statsResponse = await (async () => {
      try {
        return await requestFromEOSDA<{
          data: {
            ndvi_map_url: string
            statistics: {
              mean: number
              min: number
              max: number
            }
            bounds: number[]
            datetime: string
          }
        }>("/statistics/ndvi", {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            geometry: {
              type: 'Point',
              coordinates: [center.longitude, center.latitude]
            },
            datetime: startDate && endDate
              ? `${startDate.toISOString()}/${endDate.toISOString()}`
              : undefined,
            collections: ['sentinel-2-l2a']
          }),
          onResponse: options?.onResponse,
        })
      } catch (primaryErr) {
        // Fallback NDVI paths commonly used by EOSDA-like services
        try {
          return await requestFromEOSDA<{
            data: {
              ndvi_map_url: string
              statistics: { mean: number; min: number; max: number }
              bounds: number[]
              datetime: string
            }
          }>("/indices/ndvi", {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              geometry: {
                type: 'Point',
                coordinates: [center.longitude, center.latitude]
              },
              datetime: startDate && endDate
                ? `${startDate.toISOString()}/${endDate.toISOString()}`
                : undefined,
              collections: ['sentinel-2-l2a']
            }),
            onResponse: options?.onResponse,
          })
        } catch (secondaryErr) {
          return await requestFromEOSDA<{
            data: {
              ndvi_map_url: string
              statistics: { mean: number; min: number; max: number }
              bounds: number[]
              datetime: string
            }
          }>("/statistics/index/ndvi", {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              geometry: {
                type: 'Point',
                coordinates: [center.longitude, center.latitude]
              },
              datetime: startDate && endDate
                ? `${startDate.toISOString()}/${endDate.toISOString()}`
                : undefined,
              collections: ['sentinel-2-l2a']
            }),
            onResponse: options?.onResponse,
          })
        }
      }
    })()

    const [west, south, east, north] = statsResponse.data.bounds

    return {
      id: statsResponse.data.datetime,
      url: statsResponse.data.ndvi_map_url,
      ndvi_value: statsResponse.data.statistics.mean,
      statistics: statsResponse.data.statistics,
      bounds: { north, south, east, west },
      date: statsResponse.data.datetime
    }
  } catch (error) {
    console.error('EOSDA NDVI error:', error)
    throw new Error('Failed to fetch EOSDA NDVI data')
  }
}

export interface EOSDASceneSearchParams {
  geometry:
    | {
        type: "Polygon"
        coordinates: number[][][]
      }
    | {
        type: "Point"
        coordinates: [number, number]
      }
  startDate?: string
  endDate?: string
  limit?: number
  collections?: string[]
  cloudCoverMax?: number
}

export interface EOSDASceneSummary {
  id: string
  datetime: string
  cloudCover?: number
  platform?: string
  bounds?: [number, number, number, number]
}

export async function searchEOSDAScenes(params: EOSDASceneSearchParams): Promise<EOSDASceneSummary[]> {
  const datetime = params.startDate && params.endDate ? `${params.startDate}/${params.endDate}` : undefined

  const payload: Record<string, unknown> = {
    geometry: params.geometry,
    datetime,
    limit: params.limit ?? 5,
    collections: params.collections ?? ["sentinel-2-l2a"],
  }

  if (params.cloudCoverMax) {
    payload.query = {
      "eo:cloud_cover": { lte: params.cloudCoverMax },
    }
  }

  const response = await requestFromEOSDA<{
    data: Array<{
      id: string
      attributes: {
        datetime: string
        cloud_cover?: number
        platform?: string
        bbox?: number[]
      }
    }>
  }>("/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  })

  return (
    response?.data?.map((item) => ({
      id: item.id,
      datetime: item.attributes.datetime,
      cloudCover: item.attributes.cloud_cover,
      platform: item.attributes.platform,
      bounds: item.attributes.bbox as [number, number, number, number] | undefined,
    })) ?? []
  )
}

export interface EOSDARenderRequest {
  sceneId: string
  bbox: [number, number, number, number]
  width?: number
  height?: number
  index?: string
  colormap?: string
  format?: "png" | "jpeg" | "tiff"
}

export interface EOSDARenderResponse {
  sceneId: string
  imageUrl: string
  bounds: [number, number, number, number]
  renderedAt: string
}

export async function renderEOSDAImagery({
  sceneId,
  bbox,
  width = 1024,
  height = 1024,
  index = "ndvi",
  colormap = "rdylgn",
  format = "png",
}: EOSDARenderRequest): Promise<EOSDARenderResponse> {
  const response = await requestFromEOSDA<{
    data: {
      image_url: string
      bounds: number[]
      datetime: string
    }
  }>(`/render/${sceneId}`, {
    query: {
      bbox: bbox.join(","),
      width: width.toString(),
      height: height.toString(),
      index,
      colormap,
      format,
    },
  })

  const bounds = (response.data.bounds as [number, number, number, number]) ?? bbox

  return {
    sceneId,
    imageUrl: response.data.image_url,
    bounds,
    renderedAt: response.data.datetime,
  }
}

export interface EOSDAStatisticsRequest {
  geometry: {
    type: "Polygon"
    coordinates: number[][][]
  }
  startDate?: string
  endDate?: string
  index?: string
}

export interface EOSDAStatisticsResponse {
  index: string
  mean?: number
  min?: number
  max?: number
  stdDev?: number
  histogram?: Array<{ bucket: number; value: number }>
  capturedAt?: string
}

export async function fetchEOSDAStatistics({
  geometry,
  startDate,
  endDate,
  index = "ndvi",
}: EOSDAStatisticsRequest): Promise<EOSDAStatisticsResponse> {
  const response = await requestFromEOSDA<{
    data: {
      statistics: {
        mean?: number
        min?: number
        max?: number
        stddev?: number
        histogram?: Array<{ bucket: number; value: number }>
      }
      datetime: string
    }
  }>(`/statistics/${index}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      geometry,
      datetime: startDate && endDate ? `${startDate}/${endDate}` : undefined,
    }),
  })

  return {
    index,
    mean: response.data.statistics.mean,
    min: response.data.statistics.min,
    max: response.data.statistics.max,
    stdDev: response.data.statistics.stddev,
    histogram: response.data.statistics.histogram,
    capturedAt: response.data.datetime,
  }
}

export interface EOSDAWeatherRequest {
  latitude: number
  longitude: number
  hours?: number
}

export interface EOSDAWeatherSnapshot {
  capturedAt: string
  temperature?: number
  humidity?: number
  windSpeed?: number
  precipitation?: number
  summary?: string
}

export async function fetchEOSDAWeatherSnapshots({
  latitude,
  longitude,
  hours = 24,
}: EOSDAWeatherRequest): Promise<EOSDAWeatherSnapshot[]> {
  const response = await requestFromEOSDA<{
    data: Array<{
      datetime: string
      temp?: number
      humidity?: number
      wind_speed?: number
      precipitation?: number
      condition?: string
    }>
  }>("/weather", {
    query: {
      lat: latitude.toString(),
      lon: longitude.toString(),
      hours: hours.toString(),
    },
  })

  return (
    response.data?.map((entry) => ({
      capturedAt: entry.datetime,
      temperature: entry.temp,
      humidity: entry.humidity,
      windSpeed: entry.wind_speed,
      precipitation: entry.precipitation,
      summary: entry.condition,
    })) ?? []
  )
}

export interface EOSDAWeatherRangeRequest {
  center: { latitude: number; longitude: number }
  startDate?: Date
  endDate?: Date
}

export async function fetchEOSDAWeatherRange({
  center,
  startDate,
  endDate,
}: EOSDAWeatherRangeRequest): Promise<any> {
  try {
    const response = await requestFromEOSDA("/weather", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        geometry: {
          type: "Point",
          coordinates: [center.longitude, center.latitude],
        },
        datetime:
          startDate && endDate
            ? `${startDate.toISOString()}/${endDate.toISOString()}`
            : undefined,
      }),
    })

    return response
  } catch (error) {
    console.error("EOSDA weather range error:", error)
    throw new Error("Failed to fetch EOSDA weather data")
  }
}

export { fetchEOSDAWeatherRange as fetchEOSDAWeather }
