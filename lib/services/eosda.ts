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
  const apiKey = trim(process.env.EOSDA_API_KEY) as string | undefined
  const apiBaseUrl = (trim(process.env.EOSDA_API_BASE_URL) || "https://api.eos.com/api/data/v1") as string

  return {
    apiKey,
    apiBaseUrl,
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
      // Use X-Api-Key only; avoid Authorization header to satisfy EOSDA auth expectations
      "X-Api-Key": token,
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

export async function fetchEOSDASatelliteImage({
  center,
  zoom = 15,
  size = { width: 512, height: 512 },
  startDate,
  endDate,
  cloudCoverage
}: EOSDASatelliteImageRequest): Promise<EOSDASatelliteImageResponse> {
  try {
    // Search for satellite scenes
    const searchResponse = await requestFromEOSDA<{
      data: Array<{
        id: string
        attributes: {
          datetime: string
          cloud_cover?: number
          bbox?: number[]
        }
      }>
    }>('/search', {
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

    if (!searchResponse.data || searchResponse.data.length === 0) {
      throw new Error('No satellite scenes found')
    }

    const scene = searchResponse.data[0]

    // Get imagery for the scene
    const imageryResponse = await requestFromEOSDA<{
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
    // Get NDVI statistics
    const statsResponse = await requestFromEOSDA<{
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
    }>('/statistics/ndvi', {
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
