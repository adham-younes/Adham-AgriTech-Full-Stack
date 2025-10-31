import type { Polygon } from "geojson"
import {
  fetchLatestSentinelObservation,
  type SentinelObservation,
} from "@/lib/services/copernicus"
import { reportSatelliteError } from "@/lib/services/satellite-logger"

export interface SatelliteImage {
  id: string
  date: string
  cloudCover: number
  url: string
  bounds: {
    north: number
    south: number
    east: number
    west: number
  }
}

export interface VegetationIndex {
  ndvi: number
  evi: number
  ndwi: number
  savi: number
}

export interface CropHealthAnalysis {
  health: "excellent" | "good" | "fair" | "poor"
  indices: VegetationIndex
  recommendations: string[]
  alerts: string[]
}

export class SatelliteService {
  private apiKey: string

  constructor() {
    this.apiKey = process.env.GOOGLE_EARTH_ENGINE_API_KEY || ""
  }

  private geometryFromBounds(bounds: {
    north: number
    south: number
    east: number
    west: number
  }): Polygon {
    return {
      type: "Polygon",
      coordinates: [
        [
          [bounds.west, bounds.south],
          [bounds.east, bounds.south],
          [bounds.east, bounds.north],
          [bounds.west, bounds.north],
          [bounds.west, bounds.south],
        ],
      ],
    }
  }

  private async resolveObservation(
    bounds: { north: number; south: number; east: number; west: number },
    startDate?: string,
    endDate?: string,
  ): Promise<SentinelObservation | null> {
    const geometry = this.geometryFromBounds(bounds)
    return fetchLatestSentinelObservation({
      geometry,
      startDate,
      endDate,
    })
  }

  async getSatelliteImages(
    bounds: { north: number; south: number; east: number; west: number },
    startDate: string,
    endDate: string,
  ): Promise<SatelliteImage[]> {
    try {
      const observation = await this.resolveObservation(bounds, startDate, endDate)
      if (!observation) {
        return []
      }

      return [
        {
          id: observation.sceneId,
          date: observation.timestamp,
          cloudCover: observation.cloudCover ?? 0,
          url:
            observation.quicklookUrl ??
            `/api/satellite/preview?sceneId=${encodeURIComponent(observation.sceneId)}`,
          bounds,
        },
      ]
    } catch (error) {
      await reportSatelliteError(error, {
        context: "earth-engine.getSatelliteImages",
        metadata: { bounds, startDate, endDate },
      })
      console.error("Failed to fetch satellite images:", error)
      return []
    }
  }

  async calculateVegetationIndices(
    bounds: { north: number; south: number; east: number; west: number },
    date: string,
  ): Promise<VegetationIndex> {
    try {
      const observation = await this.resolveObservation(bounds, date, date)
      if (!observation) {
        return { ndvi: 0, evi: 0, ndwi: 0, savi: 0 }
      }

      return observation.indices
    } catch (error) {
      await reportSatelliteError(error, {
        context: "earth-engine.calculateVegetationIndices",
        metadata: { bounds, date },
      })
      console.error("Failed to calculate indices:", error)
      return { ndvi: 0, evi: 0, ndwi: 0, savi: 0 }
    }
  }

  async analyzeCropHealth(
    fieldId: string,
    bounds: { north: number; south: number; east: number; west: number },
  ): Promise<CropHealthAnalysis> {
    try {
      const indices = await this.calculateVegetationIndices(bounds, new Date().toISOString())

      let health: CropHealthAnalysis["health"] = "good"
      const recommendations: string[] = []
      const alerts: string[] = []

      if (indices.ndvi > 0.7) {
        health = "excellent"
        recommendations.push("المحصول في حالة ممتازة، استمر في الرعاية الحالية")
      } else if (indices.ndvi > 0.5) {
        health = "good"
        recommendations.push("المحصول في حالة جيدة، راقب مستويات الري")
      } else if (indices.ndvi > 0.3) {
        health = "fair"
        recommendations.push("يحتاج المحصول إلى عناية إضافية")
        alerts.push("انخفاض في مؤشر NDVI - تحقق من الري والتسميد")
      } else {
        health = "poor"
        recommendations.push("المحصول يحتاج إلى تدخل فوري")
        alerts.push("تحذير: صحة المحصول ضعيفة جداً")
      }

      if (indices.ndwi < 0.2) {
        alerts.push("نقص في رطوبة التربة - زيادة الري مطلوبة")
      }

      return {
        health,
        indices,
        recommendations,
        alerts,
      }
    } catch (error) {
      console.error("Failed to analyze crop health:", error)
      return {
        health: "fair",
        indices: { ndvi: 0, evi: 0, ndwi: 0, savi: 0 },
        recommendations: [],
        alerts: ["فشل في تحليل صحة المحصول"],
      }
    }
  }
}

export const satelliteService = new SatelliteService()
