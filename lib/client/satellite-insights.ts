"use client"

import type { SatelliteAnalysisResponse } from "@/lib/types/satellite"

export type SatelliteLanguage = "ar" | "en"

export async function fetchSatelliteInsights(fieldId: string, language: SatelliteLanguage) {
  if (!fieldId) return null

  try {
    const response = await fetch("/api/soil-analysis/analyze-from-satellite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fieldId, language }),
      cache: "no-store",
    })

    const payload: SatelliteAnalysisResponse = await response.json()
    if (!response.ok) {
      throw new Error(payload?.error || "Satellites endpoint failed")
    }
    return payload
  } catch (error) {
    console.error("[SatelliteInsights] Failed to load field insights:", error)
    return null
  }
}
