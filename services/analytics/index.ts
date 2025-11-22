import { fetchEOSDANDVI, fetchEOSDASatelliteImage, type EOSDANDVIResponse, type EOSDASatelliteImageResponse } from "@/lib/services/eosda"
import { createClient } from "@/lib/supabase/client"

export interface SoilCropData {
  fieldId: string
  ndvi: number
  moisture: number
  temperature: number
  healthScore: number
  lastUpdated: string
}

export class AnalyticsService {
  private static instance: AnalyticsService

  private constructor() { }

  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService()
    }
    return AnalyticsService.instance
  }

  async getFieldAnalytics(fieldId: string): Promise<SoilCropData> {
    // Fetch field coordinates from Supabase
    const supabase = createClient()
    const { data: field } = await supabase
      .from("fields")
      .select("latitude, longitude")
      .eq("id", fieldId)
      .single()

    if (!field?.latitude || !field?.longitude) {
      throw new Error("Field coordinates not found")
    }

    const center = { latitude: field.latitude, longitude: field.longitude }

    // Fetch real data from EOSDA
    // Note: In a real scenario, we would handle failures gracefully or use cached data
    let ndvi = 0.5
    let moisture = 50

    try {
      const ndviStats = await fetchEOSDANDVI({ center })
      ndvi = ndviStats.ndvi_value
      // Estimate moisture from NDVI for now (correlation logic) or use specific moisture endpoint if available
      moisture = Math.min(100, Math.max(0, ndvi * 100 + 20))
    } catch (e) {
      console.warn("Failed to fetch EOSDA data, using fallback", e)
    }

    return {
      fieldId,
      ndvi,
      moisture,
      temperature: 28, // Placeholder or fetch from Weather API
      healthScore: Math.round(ndvi * 100),
      lastUpdated: new Date().toISOString()
    }
  }

  async getSatelliteImagery(lat: number, lng: number): Promise<EOSDASatelliteImageResponse> {
    return fetchEOSDASatelliteImage({
      center: { latitude: lat, longitude: lng },
      size: { width: 512, height: 512 }
    })
  }

  async getNDVIStats(lat: number, lng: number): Promise<EOSDANDVIResponse> {
    return fetchEOSDANDVI({
      center: { latitude: lat, longitude: lng }
    })
  }
}

export const analyticsService = AnalyticsService.getInstance()
