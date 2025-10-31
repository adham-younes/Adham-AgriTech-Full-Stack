import { fromArrayBuffer } from "geotiff"
import type { MultiPolygon, Polygon } from "geojson"
import { reportSatelliteError } from "@/lib/services/satellite-logger"

interface CopernicusToken {
  access_token: string
  expires_in: number
  token_type: string
}

export interface SentinelIndices {
  ndvi: number
  evi: number
  ndwi: number
  savi: number
}

export interface SentinelObservation {
  sceneId: string
  productId?: string
  timestamp: string
  cloudCover?: number
  quicklookUrl?: string
  maskUrl?: string
  indices: SentinelIndices
  raw?: Record<string, unknown>
}

interface SentinelProduct {
  id: string
  collection: string
  properties: {
    datetime: string
    [key: string]: any
  }
  assets?: Record<string, { href: string }>
}

export interface SentinelRequestOptions {
  geometry: Polygon | MultiPolygon
  startDate?: string
  endDate?: string
  cloudCoverage?: number
}

let cachedToken: { token: string; expiresAt: number } | null = null

const COPERNICUS_TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token"
const COPERNICUS_STAC_SEARCH = "https://catalogue.dataspace.copernicus.eu/stac/search"
const COPERNICUS_PROCESS_URL = "https://sh.dataspace.copernicus.eu/api/v1/process"

async function getCopernicusToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token
  }

  const clientId = process.env.COPERNICUS_CLIENT_ID
  const clientSecret = process.env.COPERNICUS_CLIENT_SECRET
  const username = process.env.COPERNICUS_USERNAME
  const password = process.env.COPERNICUS_PASSWORD || clientSecret

  if (!clientId || !clientSecret || !username || !password) {
    throw new Error("Copernicus credentials not configured")
  }

  const response = await fetch(COPERNICUS_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "password",
      username,
      password,
      client_id: clientId,
      client_secret: clientSecret,
    }).toString(),
  })

  if (!response.ok) {
    throw new Error(`Failed to get Copernicus token: ${response.statusText}`)
  }

  const data: CopernicusToken = await response.json()
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60000,
  }
  return data.access_token
}

function computeBoundingBoxFromGeometry(geometry: Polygon | MultiPolygon) {
  const rings: number[][][] =
    geometry.type === "Polygon"
      ? geometry.coordinates
      : (geometry.coordinates.flat() as unknown as number[][][])
  let minLng = Infinity
  let minLat = Infinity
  let maxLng = -Infinity
  let maxLat = -Infinity

  for (const ring of rings) {
    for (const [lng, lat] of ring) {
      minLng = Math.min(minLng, lng)
      minLat = Math.min(minLat, lat)
      maxLng = Math.max(maxLng, lng)
      maxLat = Math.max(maxLat, lat)
    }
  }

  return [minLng, minLat, maxLng, maxLat]
}

async function searchLatestProduct(
  token: string,
  options: SentinelRequestOptions,
): Promise<SentinelProduct | null> {
  const startDate = options.startDate ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()
  const endDate = options.endDate ?? new Date().toISOString()
  const bbox = computeBoundingBoxFromGeometry(options.geometry)

  const response = await fetch(COPERNICUS_STAC_SEARCH, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      collections: ["SENTINEL-2"],
      intersects: options.geometry,
      bbox,
      datetime: `${startDate}/${endDate}`,
      limit: 1,
      sortby: [{ field: "properties.datetime", direction: "desc" }],
      query: {
        "eo:cloud_cover": {
          lt: options.cloudCoverage ?? 40,
        },
      },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Copernicus STAC search failed: ${response.statusText} ${errorText}`)
  }

  const data = await response.json()
  if (!data.features || data.features.length === 0) {
    return null
  }

  return data.features[0] as SentinelProduct
}

function createEvalscript() {
  return `//VERSION=3
function setup() {
  return {
    input: ["B02", "B03", "B04", "B08", "B11", "dataMask"],
    output: [{ id: "default", bands: 5, sampleType: "FLOAT32" }],
    mosaicking: "TILE"
  }
}

function evaluatePixel(sample) {
  if (sample.dataMask === 0) {
    return [0, 0, 0, 0, 0]
  }

  const nir = sample.B08
  const red = sample.B04
  const blue = sample.B02
  const green = sample.B03
  const swir = sample.B11

  const ndvi = (nir - red) / (nir + red + 1e-6)
  const evi = 2.5 * ((nir - red) / (nir + 6.0 * red - 7.5 * blue + 1))
  const ndwi = (green - nir) / (green + nir + 1e-6)
  const savi = ((nir - red) / (nir + red + 0.5)) * 1.5

  return [ndvi, evi, ndwi, savi, sample.dataMask]
}
`
}

interface BandStatistics {
  mean: number
  min: number
  max: number
}

function computeBandStatistics(values: Float32Array, mask: Float32Array): BandStatistics {
  let sum = 0
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  let count = 0

  for (let i = 0; i < values.length; i += 1) {
    if (mask[i] <= 0) continue
    const value = values[i]
    if (!Number.isFinite(value)) continue

    sum += value
    min = Math.min(min, value)
    max = Math.max(max, value)
    count += 1
  }

  if (count === 0) {
    return { mean: 0, min: 0, max: 0 }
  }

  return {
    mean: sum / count,
    min,
    max,
  }
}

async function fetchIndicesFromProcess(
  token: string,
  product: SentinelProduct,
  options: SentinelRequestOptions,
): Promise<SentinelObservation> {
  const evalscript = createEvalscript()
  const datetime = product.properties.datetime
  const response = await fetch(COPERNICUS_PROCESS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      evalscript,
      input: {
        bounds: {
          geometry: options.geometry,
          properties: { crs: "http://www.opengis.net/def/crs/EPSG/0/4326" },
        },
        data: [
          {
            type: "sentinel-2-l2a",
            dataFilter: {
              timeRange: {
                from: datetime,
                to: datetime,
              },
              maxCloudCoverage: options.cloudCoverage ?? 40,
              mosaickingOrder: "leastCC",
            },
          },
        ],
      },
      output: {
        width: 128,
        height: 128,
        responses: [
          {
            identifier: "default",
            format: { type: "image/tiff" },
          },
        ],
      },
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Copernicus process failed: ${response.statusText} ${errorText}`)
  }

  const arrayBuffer = await response.arrayBuffer()
  const tiff = await fromArrayBuffer(arrayBuffer)
  const image = await tiff.getImage()
  const rasters = await image.readRasters({ interleave: false })

  const ndviBand = rasters[0] as Float32Array
  const eviBand = rasters[1] as Float32Array
  const ndwiBand = rasters[2] as Float32Array
  const saviBand = rasters[3] as Float32Array
  const maskBand = rasters[4] as Float32Array

  const ndviStats = computeBandStatistics(ndviBand, maskBand)
  const eviStats = computeBandStatistics(eviBand, maskBand)
  const ndwiStats = computeBandStatistics(ndwiBand, maskBand)
  const saviStats = computeBandStatistics(saviBand, maskBand)

  return {
    sceneId: product.id,
    productId: product.id,
    timestamp: datetime,
    cloudCover: product.properties["eo:cloud_cover"] ?? null,
    quicklookUrl: product.assets?.thumbnail?.href ?? product.assets?.preview?.href,
    maskUrl: product.assets?.SCL?.href,
    indices: {
      ndvi: Number(ndviStats.mean.toFixed(4)),
      evi: Number(eviStats.mean.toFixed(4)),
      ndwi: Number(ndwiStats.mean.toFixed(4)),
      savi: Number(saviStats.mean.toFixed(4)),
    },
    raw: {
      ndvi: ndviStats,
      evi: eviStats,
      ndwi: ndwiStats,
      savi: saviStats,
    },
  }
}

export async function fetchLatestSentinelObservation(
  options: SentinelRequestOptions,
): Promise<SentinelObservation | null> {
  try {
    const token = await getCopernicusToken()
    const product = await searchLatestProduct(token, options)

    if (!product) {
      return null
    }

    return await fetchIndicesFromProcess(token, product, options)
  } catch (error) {
    await reportSatelliteError(error, {
      context: "copernicus.fetchLatestSentinelObservation",
      metadata: {
        startDate: options.startDate,
        endDate: options.endDate,
        cloudCoverage: options.cloudCoverage,
      },
    })
    console.error("[satellite] Failed to fetch Sentinel observation", error)
    return null
  }
}

function polygonFromPoint(latitude: number, longitude: number): Polygon {
  const delta = 0.01
  return {
    type: "Polygon",
    coordinates: [
      [
        [longitude - delta, latitude - delta],
        [longitude + delta, latitude - delta],
        [longitude + delta, latitude + delta],
        [longitude - delta, latitude + delta],
        [longitude - delta, latitude - delta],
      ],
    ],
  }
}

export async function getSatelliteData(latitude: number, longitude: number): Promise<SentinelObservation | null> {
  return fetchLatestSentinelObservation({
    geometry: polygonFromPoint(latitude, longitude),
  })
}

export async function testCopernicusConnection(): Promise<{ status: string; message: string }> {
  try {
    await getCopernicusToken()
    return {
      status: "success",
      message: "Copernicus connection successful",
    }
  } catch (error) {
    return {
      status: "error",
      message: `Copernicus connection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
    }
  }
}
