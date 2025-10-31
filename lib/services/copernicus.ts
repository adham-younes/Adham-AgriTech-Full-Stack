import { createHash } from "crypto"
import { fromArrayBuffer } from "geotiff"
import type { SupabaseClient } from "@supabase/supabase-js"

import { createServiceRoleClient } from "@/lib/supabase/service-role"

interface CopernicusToken {
  access_token: string
  expires_in: number
  token_type: string
}

export interface SatelliteData {
  ndvi: number | null
  evi: number | null
  ndwi: number | null
  savi: number | null
  timestamp: string
  status: "success" | "cached" | "error"
  message?: string
  productId?: string
  cacheKey?: string
  cachedAt?: string
}

interface BandStatistics {
  name: string
  meanReflectance: number
}

interface CachedMetricsRow {
  cache_key: string
  ndvi: number | null
  evi: number | null
  ndwi: number | null
  savi: number | null
  product_id: string | null
  product_timestamp: string | null
  status: string | null
  message: string | null
  storage_path: string | null
  updated_at: string | null
}

const REQUIRED_BANDS = ["B02", "B04", "B08", "B11"] as const
const CACHE_TTL_MS = 1000 * 60 * 60 * 24 // 24 hours
const STORAGE_BUCKET = process.env.SUPABASE_SATELLITE_BUCKET ?? "satellite-cache"

class CopernicusError extends Error {
  constructor(public stage: string, message: string, public cause?: unknown) {
    super(message)
    this.name = "CopernicusError"
  }
}

let cachedToken: { token: string; expiresAt: number } | null = null

async function getCopernicusToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) {
    return cachedToken.token
  }

  const clientId = process.env.COPERNICUS_CLIENT_ID
  const clientSecret = process.env.COPERNICUS_CLIENT_SECRET
  const username = process.env.COPERNICUS_USERNAME

  if (!clientId || !clientSecret || !username) {
    throw new CopernicusError("auth", "Copernicus credentials not configured")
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
    const detail = await safeReadText(response)
    throw new CopernicusError("auth", `Failed to get Copernicus token: ${response.status} ${response.statusText}`, detail)
  }

  const data: CopernicusToken = await response.json()

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60000,
  }

  return data.access_token
}

export async function getSatelliteData(latitude: number, longitude: number): Promise<SatelliteData> {
  let supabase: SupabaseClient | null = null

  try {
    try {
      supabase = createServiceRoleClient()
    } catch (error) {
      console.warn("[Copernicus] Supabase caching disabled:", error)
    }

    const token = await getCopernicusToken()

    const productResponse = await fetch(
      `https://catalogue.dataspace.copernicus.eu/odata/v1/Products?$filter=Collection/Name eq 'SENTINEL-2' and OData.CSC.Intersects(area=geography'SRID=4326;POINT(${longitude} ${latitude})')&$top=1&$orderby=ContentDate/Start desc`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    )

    if (!productResponse.ok) {
      const detail = await safeReadText(productResponse)
      throw new CopernicusError("product-query", `Failed to query Copernicus catalogue: ${productResponse.status} ${productResponse.statusText}`, detail)
    }

    const data = await productResponse.json()

    if (!data.value || data.value.length === 0) {
      throw new CopernicusError("product-selection", "No Sentinel-2 products found for the specified location")
    }

    const product = data.value[0]
    const productId: string = product.Id ?? product.id ?? product.EntityId ?? product.Name
    const acquisitionTime: string =
      product.ContentDate?.Start || product.ContentDate?.End || product.PublicationDate || new Date().toISOString()

    if (!productId) {
      throw new CopernicusError("product-selection", "Unable to determine product identifier from Copernicus response")
    }

    const cacheKey = buildCacheKey(productId, latitude, longitude, acquisitionTime)

    if (supabase) {
      const cachedResult = await loadCachedMetrics(supabase, cacheKey)
      if (cachedResult) {
        return {
          ...cachedResult,
          status: "cached",
          cacheKey,
          productId,
        }
      }
    }

    const assets = await fetchProductAssets(productId, token)
    const bandStatistics = await downloadRequiredBands(assets, token)

    const result = calculateVegetationIndices(bandStatistics)

    const satelliteData: SatelliteData = {
      ...result,
      timestamp: new Date(acquisitionTime).toISOString(),
      status: "success",
      productId,
      cacheKey,
    }

    if (supabase) {
      await persistMetrics(supabase, cacheKey, satelliteData, productId, {
        latitude,
        longitude,
      })
    }

    return satelliteData
  } catch (error) {
    logCopernicusError("getSatelliteData", error)

    const message =
      error instanceof CopernicusError
        ? `[${error.stage}] ${error.message}`
        : error instanceof Error
          ? error.message
          : "Unknown Copernicus error"

    return {
      ndvi: null,
      evi: null,
      ndwi: null,
      savi: null,
      timestamp: new Date().toISOString(),
      status: "error",
      message,
    }
  }
}

export async function testCopernicusConnection(): Promise<{ status: string; message: string }> {
  try {
    await getCopernicusToken()
    return {
      status: "success",
      message: "Copernicus connection successful",
    }
  } catch (error) {
    const message =
      error instanceof CopernicusError
        ? `[${error.stage}] ${error.message}`
        : error instanceof Error
          ? error.message
          : "Unknown Copernicus error"

    return {
      status: "error",
      message: `Copernicus connection failed: ${message}`,
    }
  }
}

function buildCacheKey(productId: string, latitude: number, longitude: number, acquisitionTime: string): string {
  const hash = createHash("sha256")
  hash.update(`${productId}:${latitude.toFixed(6)}:${longitude.toFixed(6)}:${acquisitionTime}`)
  return hash.digest("hex")
}

async function loadCachedMetrics(supabase: SupabaseClient, cacheKey: string): Promise<SatelliteData | null> {
  try {
    const { data, error } = await supabase
      .from<CachedMetricsRow>("satellite_metrics")
      .select("cache_key, ndvi, evi, ndwi, savi, product_id, product_timestamp, status, message, storage_path, updated_at")
      .eq("cache_key", cacheKey)
      .maybeSingle()

    if (error) {
      throw error
    }

    if (!data) {
      return null
    }

    if (data.updated_at) {
      const updatedAt = new Date(data.updated_at).getTime()
      if (!Number.isNaN(updatedAt) && Date.now() - updatedAt > CACHE_TTL_MS) {
        return null
      }
    }

    return {
      ndvi: data.ndvi,
      evi: data.evi,
      ndwi: data.ndwi,
      savi: data.savi,
      timestamp: data.product_timestamp || new Date().toISOString(),
      status: (data.status as SatelliteData["status"]) || "cached",
      message: data.message ?? undefined,
      cachedAt: data.updated_at || undefined,
    }
  } catch (error) {
    logCopernicusError("cache-read", error, { cacheKey })
    return null
  }
}

async function persistMetrics(
  supabase: SupabaseClient,
  cacheKey: string,
  data: SatelliteData,
  productId: string,
  location: { latitude: number; longitude: number },
): Promise<void> {
  const payload = JSON.stringify({
    productId,
    cacheKey,
    computedAt: new Date().toISOString(),
    ...data,
    location,
  })

  try {
    await ensureStorageBucket(supabase)
    const { error: storageError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(`${cacheKey}.json`, payload, {
        contentType: "application/json",
        upsert: true,
      })

    if (storageError) {
      throw storageError
    }
  } catch (error) {
    logCopernicusError("cache-storage", error, { cacheKey })
  }

  try {
    const upsertPayload = {
      cache_key: cacheKey,
      ndvi: data.ndvi,
      evi: data.evi,
      ndwi: data.ndwi,
      savi: data.savi,
      product_id: productId,
      product_timestamp: data.timestamp,
      status: data.status,
      message: data.message ?? null,
      storage_path: `${cacheKey}.json`,
      updated_at: new Date().toISOString(),
    }

    const { error } = await supabase
      .from("satellite_metrics")
      .upsert(upsertPayload, { onConflict: "cache_key" })

    if (error) {
      throw error
    }
  } catch (error) {
    logCopernicusError("cache-table", error, { cacheKey })
  }
}

async function ensureStorageBucket(supabase: SupabaseClient) {
  try {
    const { data: buckets, error: listError } = await supabase.storage.listBuckets()
    if (listError) {
      throw listError
    }

    if (!buckets?.some((bucket) => bucket.name === STORAGE_BUCKET)) {
      const { error: createError } = await supabase.storage.createBucket(STORAGE_BUCKET, {
        public: false,
      })
      if (createError) {
        throw createError
      }
    }
  } catch (error) {
    logCopernicusError("cache-bucket", error, { bucket: STORAGE_BUCKET })
  }
}

async function fetchProductAssets(productId: string, token: string) {
  const stacUrl = `https://catalogue.dataspace.copernicus.eu/stac/collections/SENTINEL-2/items/${encodeURIComponent(productId)}`

  try {
    const stacResponse = await fetch(stacUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })

    if (stacResponse.ok) {
      const stac = await stacResponse.json()
      if (stac.assets) {
        const assets = new Map<string, string>()
        for (const band of REQUIRED_BANDS) {
          const asset = stac.assets[band]
          if (asset?.href) {
            assets.set(band, asset.href)
          }
        }
        if (assets.size === REQUIRED_BANDS.length) {
          return assets
        }
      }
    } else {
      const detail = await safeReadText(stacResponse)
      logCopernicusError("stac", new CopernicusError("stac", `Failed to load STAC item: ${stacResponse.status} ${stacResponse.statusText}`, detail), {
        productId,
      })
    }
  } catch (error) {
    logCopernicusError("stac", error, { productId })
  }

  const odataUrl = `https://catalogue.dataspace.copernicus.eu/odata/v1/Products('${encodeURIComponent(productId)}')?$expand=Assets`

  const odataResponse = await fetch(odataUrl, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!odataResponse.ok) {
    const detail = await safeReadText(odataResponse)
    throw new CopernicusError("asset-query", `Failed to load product assets: ${odataResponse.status} ${odataResponse.statusText}`, detail)
  }

  const product = await odataResponse.json()
  const assetsMap = new Map<string, string>()
  const assets: Array<Record<string, any>> = product.Assets?.value ?? product.Assets ?? []

  for (const band of REQUIRED_BANDS) {
    const match = assets.find((asset) => asset.Name === band || asset.name === band || asset.Title === band)
    const downloadLink: string | undefined =
      match?.DownloadLink || match?.downloadLink || match?.["@odata.mediaReadLink"] || match?.AssetDownloadLink || match?.href

    if (downloadLink) {
      assetsMap.set(band, downloadLink)
    }
  }

  if (assetsMap.size !== REQUIRED_BANDS.length) {
    throw new CopernicusError(
      "asset-resolution",
      `Unable to resolve download URLs for all required bands (${REQUIRED_BANDS.join(", ")})`,
    )
  }

  return assetsMap
}

async function downloadRequiredBands(assetUrls: Map<string, string>, token: string): Promise<Record<string, BandStatistics>> {
  const results: Record<string, BandStatistics> = {}

  for (const band of REQUIRED_BANDS) {
    const url = assetUrls.get(band)
    if (!url) {
      throw new CopernicusError("asset-missing", `Missing asset URL for band ${band}`)
    }

    const statistics = await downloadBand(url, token, band)
    results[band] = statistics
  }

  return results
}

async function downloadBand(url: string, token: string, band: string, attempt = 0): Promise<BandStatistics> {
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!response.ok) {
    const detail = await safeReadText(response)
    throw new CopernicusError("band-download", `Failed to download band ${band}: ${response.status} ${response.statusText}`, detail)
  }

  const contentType = response.headers.get("content-type") || ""
  if (contentType.includes("zip")) {
    throw new CopernicusError(
      "band-format",
      `Band ${band} was returned as a compressed archive which cannot be processed server-side (${contentType})`,
    )
  }

  const arrayBuffer = await response.arrayBuffer()

  try {
    const tiff = await fromArrayBuffer(arrayBuffer)
    const image = await tiff.getImage()
    const rasters = (await image.readRasters({ interleave: true })) as TypedArray
    const noDataRaw = image.getGDALNoData()
    const noDataValue = typeof noDataRaw === "string" ? Number.parseFloat(noDataRaw) : (noDataRaw as number | null)

    const meanReflectance = computeMeanReflectance(rasters, noDataValue ?? undefined)

    return {
      name: band,
      meanReflectance,
    }
  } catch (error) {
    if (attempt === 0) {
      const fallbackUrl = appendFormatParameter(url, "image/tiff")
      if (fallbackUrl && fallbackUrl !== url) {
        logCopernicusError("band-processing", error, { band, url, retry: fallbackUrl })
        return downloadBand(fallbackUrl, token, band, attempt + 1)
      }
    }

    throw new CopernicusError("band-processing", `Failed to process raster for band ${band}`, error)
  }
}

type TypedArray =
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | Int8Array
  | Int16Array
  | Int32Array
  | Float32Array
  | Float64Array

function computeMeanReflectance(raster: TypedArray, noDataValue?: number): number {
  let sum = 0
  let count = 0

  for (let i = 0; i < raster.length; i++) {
    const value = raster[i]
    if (typeof value !== "number" || Number.isNaN(value)) continue
    if (noDataValue !== undefined && value === noDataValue) continue
    if (value <= 0) continue

    sum += value
    count += 1
  }

  if (count === 0) {
    return 0
  }

  const meanDigitalNumber = sum / count
  return meanDigitalNumber / 10000
}

function calculateVegetationIndices(bands: Record<string, BandStatistics>) {
  const red = bands.B04?.meanReflectance ?? 0
  const nir = bands.B08?.meanReflectance ?? 0
  const blue = bands.B02?.meanReflectance ?? 0
  const swir = bands.B11?.meanReflectance ?? 0

  const ndvi = nir + red === 0 ? 0 : (nir - red) / (nir + red)
  const eviDenominator = nir + 6 * red - 7.5 * blue + 1
  const evi = eviDenominator === 0 ? 0 : 2.5 * ((nir - red) / eviDenominator)
  const ndwi = nir + swir === 0 ? 0 : (nir - swir) / (nir + swir)
  const L = 0.5
  const saviDenominator = nir + red + L
  const savi = saviDenominator === 0 ? 0 : ((nir - red) / saviDenominator) * (1 + L)

  return {
    ndvi: clampIndex(ndvi),
    evi: clampIndex(evi),
    ndwi: clampIndex(ndwi),
    savi: clampIndex(savi),
  }
}

function clampIndex(value: number): number {
  if (!Number.isFinite(value)) return 0
  if (value > 1) return 1
  if (value < -1) return -1
  return Number.parseFloat(value.toFixed(4))
}

async function safeReadText(response: Response): Promise<string | undefined> {
  try {
    return await response.text()
  } catch (error) {
    logCopernicusError("response-body", error, { url: response.url })
    return undefined
  }
}

function appendFormatParameter(url: string, format: string): string | null {
  try {
    const parsed = new URL(url)
    if (!parsed.searchParams.has("format")) {
      parsed.searchParams.set("format", format)
      return parsed.toString()
    }
    return url
  } catch (error) {
    logCopernicusError("url-parse", error, { url, format })
    if (url.includes("?")) {
      return `${url}&format=${encodeURIComponent(format)}`
    }
    return `${url}?format=${encodeURIComponent(format)}`
  }
}

function logCopernicusError(stage: string, error: unknown, context: Record<string, unknown> = {}) {
  const base = {
    stage,
    context,
  }

  if (error instanceof CopernicusError) {
    console.error("[Copernicus]", base, {
      message: error.message,
      inner: error.cause,
    })
  } else if (error instanceof Error) {
    console.error("[Copernicus]", base, {
      message: error.message,
      stack: error.stack,
    })
  } else {
    console.error("[Copernicus]", base, { message: error })
  }
}
