interface CopernicusToken {
  access_token: string
  expires_in: number
  token_type: string
}

export interface SatelliteData {
  ndvi: number
  evi: number
  ndwi: number
  savi: number
  timestamp: string
}

let cachedToken: { token: string; expiresAt: number } | null = null
const SATELLITE_DATA_CACHE = new Map<string, { data: SatelliteData; expiresAt: number }>()
const SATELLITE_DATA_CACHE_TTL = 1000 * 60 * 30 // 30 minutes

export class CopernicusProcessingError extends Error {
  fallbackData: SatelliteData

  constructor(message: string, fallbackData: SatelliteData) {
    super(message)
    this.name = "CopernicusProcessingError"
    this.fallbackData = fallbackData
    Object.setPrototypeOf(this, CopernicusProcessingError.prototype)
  }
}

async function getCopernicusToken(): Promise<string> {
  // Check if cached token is still valid
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token
  }

  const clientId = process.env.COPERNICUS_CLIENT_ID
  const clientSecret = process.env.COPERNICUS_CLIENT_SECRET
  const username = process.env.COPERNICUS_USERNAME

  if (!clientId || !clientSecret || !username) {
    throw new Error("Copernicus credentials not configured")
  }

  const response = await fetch(
    "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        grant_type: "password",
        username,
        password: clientSecret,
        client_id: clientId,
        client_secret: clientSecret,
      }).toString(),
    },
  )

  if (!response.ok) {
    throw new Error(`Failed to get Copernicus token: ${response.statusText}`)
  }

  const data: CopernicusToken = await response.json()

  // Cache the token
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60000, // Refresh 1 minute before expiry
  }

  return data.access_token
}

export async function getSatelliteData(latitude: number, longitude: number): Promise<SatelliteData> {
  const dateKey = new Date().toISOString().split("T")[0]
  const cacheKey = `${latitude.toFixed(4)}:${longitude.toFixed(4)}:${dateKey}`

  const cached = SATELLITE_DATA_CACHE.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) {
    return cached.data
  }

  try {
    const token = await getCopernicusToken()

    const catalogueResponse = await fetch(
      `https://catalogue.dataspace.copernicus.eu/odata/v1/Products?$filter=Collection/Name eq 'SENTINEL-2' and OData.CSC.Intersects(area=geography'SRID=4326;POINT(${longitude} ${latitude})')&$top=1&$orderby=ContentDate/Start desc`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    )

    if (!catalogueResponse.ok) {
      const errorText = await catalogueResponse.text()
      throw new Error(`Copernicus catalogue request failed: ${catalogueResponse.status} ${catalogueResponse.statusText} - ${errorText}`)
    }

    const catalogueData = await catalogueResponse.json()

    if (!catalogueData.value || catalogueData.value.length === 0) {
      throw new Error("No Sentinel-2 products found for the requested location")
    }

    const latestProduct = catalogueData.value[0]
    const productId: string | undefined = latestProduct?.Id
    const productTime: string = latestProduct?.ContentDate?.Start ?? new Date().toISOString()

    if (!productId) {
      throw new Error("Latest Sentinel-2 product is missing an identifier")
    }

    const delta = 0.0009 // ~100 m radius
    const evalscript = `//VERSION=3
function setup() {
  return {
    input: [{
      bands: ["B02", "B03", "B04", "B08"],
      units: "REFLECTANCE"
    }],
    output: [{ id: "indices", bands: 4, sampleType: "FLOAT32" }]
  };
}

function evaluatePixel(sample) {
  const ndviDen = sample.B08 + sample.B04;
  const eviDen = sample.B08 + 6 * sample.B04 - 7.5 * sample.B02 + 1;
  const ndwiDen = sample.B03 + sample.B08;
  const saviDen = sample.B08 + sample.B04 + 0.5;

  const ndvi = ndviDen !== 0 ? (sample.B08 - sample.B04) / ndviDen : 0;
  const evi = eviDen !== 0 ? 2.5 * (sample.B08 - sample.B04) / eviDen : 0;
  const ndwi = ndwiDen !== 0 ? (sample.B03 - sample.B08) / ndwiDen : 0;
  const savi = saviDen !== 0 ? 1.5 * (sample.B08 - sample.B04) / saviDen : 0;

  return { indices: [ndvi, evi, ndwi, savi] };
}`

    const processPayload = {
      input: {
        bounds: {
          bbox: [longitude - delta, latitude - delta, longitude + delta, latitude + delta],
          properties: {
            crs: "http://www.opengis.net/def/crs/EPSG/0/4326",
          },
        },
        data: [
          {
            type: "S2L2A",
            dataFilter: {
              timeRange: {
                from: latestProduct?.ContentDate?.Start ?? productTime,
                to: latestProduct?.ContentDate?.End ?? productTime,
              },
              productIds: [productId],
              mosaickingOrder: "mostRecent",
            },
            processing: {
              upsampling: "BICUBIC",
              downsampling: "BICUBIC",
            },
          },
        ],
      },
      output: {
        width: 64,
        height: 64,
        responses: [
          {
            identifier: "indices",
            format: {
              type: "application/json",
            },
          },
        ],
      },
      evalscript,
    }

    const processResponse = await fetch("https://sh.dataspace.copernicus.eu/api/v1/process", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(processPayload),
    })

    if (!processResponse.ok) {
      const errorText = await processResponse.text()
      throw new Error(`Copernicus process request failed: ${processResponse.status} ${processResponse.statusText} - ${errorText}`)
    }

    const contentType = processResponse.headers.get("content-type") || ""
    if (!contentType.includes("application/json")) {
      throw new Error(`Unsupported Copernicus process response type: ${contentType}`)
    }

    const processResult = await processResponse.json()
    const samples = extractIndexSamples(processResult)

    if (samples.length === 0) {
      throw new Error("No index samples returned from Copernicus process API")
    }

    const aggregated = aggregateSamples(samples)

    const satelliteData: SatelliteData = {
      ndvi: aggregated.ndvi,
      evi: aggregated.evi,
      ndwi: aggregated.ndwi,
      savi: aggregated.savi,
      timestamp: productTime,
    }

    SATELLITE_DATA_CACHE.set(cacheKey, {
      data: satelliteData,
      expiresAt: Date.now() + SATELLITE_DATA_CACHE_TTL,
    })

    return satelliteData
  } catch (error) {
    const fallback = generateMockSatelliteData()
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error while fetching Copernicus satellite data"
    console.error("[Copernicus] Satellite data error:", errorMessage)
    throw new CopernicusProcessingError(errorMessage, fallback)
  }
}

function generateMockSatelliteData(): SatelliteData {
  // Generate realistic mock data based on time of year
  const month = new Date().getMonth()
  const baseNDVI = 0.4 + Math.sin((month / 12) * Math.PI) * 0.3 // Varies seasonally
  const variation = (Math.random() - 0.5) * 0.1

  return {
    ndvi: Math.max(0, Math.min(1, baseNDVI + variation)),
    evi: Math.max(0, Math.min(1, baseNDVI * 0.9 + variation * 0.8)),
    ndwi: Math.max(0, Math.min(1, baseNDVI * 0.7 + variation * 0.6)),
    savi: Math.max(0, Math.min(1, baseNDVI * 0.85 + variation * 0.7)),
    timestamp: new Date().toISOString(),
  }
}

function extractIndexSamples(payload: any): number[][] {
  const samples: number[][] = []

  const tryAdd = (value: unknown) => {
    if (Array.isArray(value)) {
      const numeric = value.filter((item) => typeof item === "number" && Number.isFinite(item)) as number[]
      if (numeric.length >= 4) {
        samples.push(numeric.slice(0, 4))
      }
      return
    }

    if (typeof value === "object" && value !== null) {
      const numeric = Object.values(value).filter((item) => typeof item === "number" && Number.isFinite(item)) as number[]
      if (numeric.length >= 4) {
        samples.push(numeric.slice(0, 4))
      }
    }
  }

  const traverse = (node: unknown) => {
    if (Array.isArray(node)) {
      node.forEach(traverse)
      return
    }

    if (typeof node === "object" && node !== null) {
      if ("indices" in (node as Record<string, unknown>)) {
        tryAdd((node as Record<string, unknown>).indices)
      }

      if ("bands" in (node as Record<string, unknown>)) {
        tryAdd((node as Record<string, unknown>).bands)
      }

      if ("values" in (node as Record<string, unknown>)) {
        tryAdd((node as Record<string, unknown>).values)
      }

      for (const value of Object.values(node)) {
        traverse(value)
      }
    }
  }

  traverse(payload)
  return samples
}

function aggregateSamples(samples: number[][]): { ndvi: number; evi: number; ndwi: number; savi: number } {
  const totals = [0, 0, 0, 0]
  let count = 0

  for (const sample of samples) {
    if (sample.length < 4) {
      continue
    }

    const [ndvi, evi, ndwi, savi] = sample

    if ([ndvi, evi, ndwi, savi].every((value) => typeof value === "number" && Number.isFinite(value))) {
      totals[0] += ndvi
      totals[1] += evi
      totals[2] += ndwi
      totals[3] += savi
      count += 1
    }
  }

  if (count === 0) {
    throw new Error("Unable to aggregate Copernicus index samples")
  }

  const averages = totals.map((total) => total / count)

  return {
    ndvi: clampIndexValue(averages[0]),
    evi: clampIndexValue(averages[1]),
    ndwi: clampIndexValue(averages[2]),
    savi: clampIndexValue(averages[3]),
  }
}

function clampIndexValue(value: number): number {
  if (!Number.isFinite(value)) {
    return 0
  }

  if (value > 1) {
    return 1
  }

  if (value < -1) {
    return -1
  }

  return Number(value.toFixed(4))
}

export async function testCopernicusConnection(): Promise<{ status: string; message: string }> {
  try {
    const token = await getCopernicusToken()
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
