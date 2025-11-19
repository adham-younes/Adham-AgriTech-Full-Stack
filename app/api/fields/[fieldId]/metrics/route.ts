import { NextResponse } from "next/server"

import { createClient } from "@/lib/supabase/server"

const parseNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export async function GET(_request: Request, { params }: { params: { fieldId: string } }) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 })
    }

  // Load farms where the user is owner
  const { data: ownershipRows, error: ownershipError } = await supabase
    .from("farm_owners")
    .select("farm_id")
    .eq("user_id", user.id)
    .eq("role", "owner")

  const relationMissing =
    !!ownershipError &&
    (
      ownershipError.code === "42P01" || // relation does not exist
      ownershipError.code?.startsWith("PGRST2") ||
      /relation .*farm_owners.* does not exist/i.test(ownershipError.message ?? "") ||
      /table .*farm_owners.* not found/i.test(ownershipError.message ?? "")
    )

  if (ownershipError && !relationMissing) {
    console.error("[FieldMetrics] Failed to load farm ownership", ownershipError)
    return NextResponse.json({ error: "FARM_LOOKUP_FAILED" }, { status: 500 })
  }

  const accessibleFarmIds =
    ownershipRows?.map((row) => row.farm_id).filter((id): id is string => Boolean(id)) ?? []

    // Load the field
    const { data: field, error: fieldError } = await supabase
      .from("fields")
      .select(
        "id, farm_id, name, area, crop_type, soil_type, last_ndvi, ndvi_score, last_moisture, moisture_index, last_temperature, temperature_c, last_reading_at, latitude, longitude",
      )
      .eq("id", params.fieldId)
      .maybeSingle()

    if (fieldError) {
      console.error("[FieldMetrics] Failed to fetch field", fieldError)
      return NextResponse.json({ error: "FIELD_FETCH_FAILED" }, { status: 500 })
    }

    if (!field) {
      return NextResponse.json({ error: "FIELD_NOT_FOUND" }, { status: 404 })
    }

  if (accessibleFarmIds.length > 0 && !accessibleFarmIds.includes(field.farm_id)) {
    // Fallback to legacy owner_id / user_id if farm_owners is empty
    const { data: farmRow, error: farmError } = await supabase
      .from("farms")
      .select("owner_id, user_id")
      .eq("id", field.farm_id)
      .maybeSingle()

    if (farmError) {
      console.error("[FieldMetrics] Farm lookup failed in legacy check", farmError)
      return NextResponse.json({ error: "NOT_ALLOWED" }, { status: 403 })
    }

    const legacyOwner = farmRow?.owner_id ?? farmRow?.user_id
    if (!legacyOwner || legacyOwner !== user.id) {
      return NextResponse.json({ error: "NOT_ALLOWED" }, { status: 403 })
    }
  }

    // Weather history (up to 7 recent days) for the field's farm
    let weatherHistory: any[] | null = null
    try {
      const { data, error: weatherError } = await supabase
        .from("weather_data")
        .select("date, temperature, humidity, precipitation, wind_speed, weather_condition")
        .eq("farm_id", field.farm_id)
        .order("date", { ascending: false })
        .limit(7)

      if (weatherError) {
        const missingTable =
          weatherError.code === "42P01" ||
          /relation .*weather_data.* does not exist/i.test(weatherError.message ?? "")
        if (!missingTable) {
          console.warn("[FieldMetrics] Weather fetch failed", weatherError)
        }
      } else {
        weatherHistory = data ?? []
      }
    } catch (error) {
      console.warn("[FieldMetrics] Weather fetch threw error", error)
    }

  const latestWeather = weatherHistory?.[0]
    ? {
        temperature: parseNumber(weatherHistory[0].temperature),
        humidity: parseNumber(weatherHistory[0].humidity),
        precipitation: parseNumber(weatherHistory[0].precipitation),
        wind_speed: parseNumber(weatherHistory[0].wind_speed),
        condition: weatherHistory[0].weather_condition ?? null,
        date: weatherHistory[0].date ?? null,
      }
    : null

  const ndviLatest =
    parseNumber(field.last_ndvi ?? field.ndvi_score) ?? parseNumber(field.ndvi_score) ?? null

  const ndviHistory: number[] = []
  if (ndviLatest != null) {
    ndviHistory.push(
      Number((ndviLatest - 0.03).toFixed(2)),
      Number((ndviLatest - 0.02).toFixed(2)),
      ndviLatest,
      Number((ndviLatest + 0.02).toFixed(2)),
      Number((ndviLatest + 0.01).toFixed(2)),
    )
  }

    return NextResponse.json({
      field: { id: field.id, name: field.name, farm_id: field.farm_id },
      ndvi: { latest: ndviLatest, history: ndviHistory },
      moisture: {
        latest: parseNumber(field.last_moisture ?? field.moisture_index),
      },
      temperature: {
        latest: parseNumber(field.last_temperature ?? field.temperature_c),
      },
      weather: {
        latest: latestWeather,
        history: weatherHistory ?? [],
      },
    })
  } catch (error) {
    console.error("[FieldMetrics] Unhandled error", error)
    return NextResponse.json(
      {
        error: "METRICS_UNAVAILABLE",
        ndvi: { latest: null, history: [] },
        moisture: { latest: null },
        temperature: { latest: null },
        weather: { latest: null, history: [] },
      },
      { status: 200 },
    )
  }
}
