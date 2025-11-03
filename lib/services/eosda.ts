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
  const apiKey = process.env.EOSDA_API_KEY
  const apiBaseUrl = process.env.EOSDA_API_BASE_URL || 'https://api.eos.com'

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

  // For API key authentication, the token is the API key itself
  // In some cases, we might need to exchange it for a bearer token
  // For now, we'll use the API key directly
  cachedToken = {
    token: apiKey,
    expiresAt: now + TOKEN_CACHE_TTL,
  }

  return cachedToken.token
}

async function requestFromEOSDA<T>(
  path: string, 
  init?: RequestInit & { query?: Record<string, string> }
): Promise<T> {
  const { apiBaseUrl } = getEOSDAConfig()

  if (!apiBaseUrl) {
    throw new Error('EOSDA API base URL not configured')
  }

  const url = new URL(path, apiBaseUrl)
  if (init?.query) {
    Object.entries(init.query).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, value)
      }
    })
  }

  const token = await getEOSDAToken()

  const response = await fetch(url.toString(), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'X-Api-Key': token,
      ...(init?.headers || {}),
    },
  })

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

export async function fetchEOSDANDVI({
  center,
  startDate,
  endDate,
}: {
  center: { latitude: number; longitude: number }
  startDate?: Date
  endDate?: Date
}): Promise<EOSDANDVIResponse> {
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

export async function fetchEOSDAWeather({
  center,
  startDate,
  endDate,
}: {
  center: { latitude: number; longitude: number }
  startDate?: Date
  endDate?: Date
}): Promise<any> {
  try {
    const response = await requestFromEOSDA('/weather', {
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
          : undefined
      }),
    })

    return response
  } catch (error) {
    console.error('EOSDA weather error:', error)
    throw new Error('Failed to fetch EOSDA weather data')
  }
}

