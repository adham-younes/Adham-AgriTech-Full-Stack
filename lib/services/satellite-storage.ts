import type { SupabaseClient } from "@supabase/supabase-js"
import type { SentinelObservation } from "@/lib/services/copernicus"

export interface SatelliteObservationRow {
  id: string
  field_id: string
  user_id: string
  scene_id: string
  product_id: string | null
  observed_at: string
  ndvi: number | null
  evi: number | null
  ndwi: number | null
  savi: number | null
  cloud_cover: number | null
  quicklook_url: string | null
  mask_url: string | null
  stats: Record<string, unknown> | null
  created_at: string
}

export async function getLatestObservationForField(
  supabase: SupabaseClient,
  fieldId: string,
): Promise<SatelliteObservationRow | null> {
  const { data, error } = await supabase
    .from("satellite_observations")
    .select("*")
    .eq("field_id", fieldId)
    .order("observed_at", { ascending: false })
    .limit(1)
    .maybeSingle<SatelliteObservationRow>()

  if (error) {
    console.error("[satellite] Failed to load cached observation", error)
    return null
  }

  return data ?? null
}

export async function saveObservation(
  supabase: SupabaseClient,
  userId: string,
  fieldId: string,
  observation: SentinelObservation,
): Promise<SatelliteObservationRow | null> {
  const payload = {
    user_id: userId,
    field_id: fieldId,
    scene_id: observation.sceneId,
    product_id: observation.productId ?? null,
    observed_at: observation.timestamp,
    ndvi: observation.indices.ndvi,
    evi: observation.indices.evi,
    ndwi: observation.indices.ndwi,
    savi: observation.indices.savi,
    cloud_cover: observation.cloudCover ?? null,
    quicklook_url: observation.quicklookUrl ?? null,
    mask_url: observation.maskUrl ?? null,
    stats: observation.raw ?? null,
  }

  const { data, error } = await supabase
    .from("satellite_observations")
    .upsert(payload, { onConflict: "field_id,scene_id" })
    .select("*")
    .maybeSingle<SatelliteObservationRow>()

  if (error) {
    console.error("[satellite] Failed to persist observation", error)
    return null
  }

  return data ?? null
}
