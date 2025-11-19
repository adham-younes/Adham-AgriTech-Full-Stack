import { NextResponse } from "next/server"

import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"
import { createServiceSupabaseClient } from "@/lib/supabase/service-client"

type FarmPayload = {
  name?: string
  location?: string
  description?: string | null
  total_area?: number | null
  latitude?: number | null
  longitude?: number | null
  user_id?: string
  [key: string]: unknown
}

const FORBIDDEN_KEYS = ["owner_id", "ownerId", "user_id", "userId"] as const
type ForbiddenKey = (typeof FORBIDDEN_KEYS)[number]

function sanitizePayload(payload: Record<string, unknown>): FarmPayload {
  if (!payload || typeof payload !== "object") return {}

  const cleaned = { ...payload } as FarmPayload
  const strippedKeys: ForbiddenKey[] = []

  FORBIDDEN_KEYS.forEach((key) => {
    if (key in cleaned) {
      delete cleaned[key]
      strippedKeys.push(key)
    }
  })

  if (strippedKeys.length > 0) {
    console.warn("[API/farms] Stripped forbidden keys from payload", {
      strippedKeys,
    })
  }

  return cleaned
}

const normalizeNumber = (value?: number | null) => (typeof value === "number" && Number.isFinite(value) ? value : null)

const coerceNumber = (value: unknown): number | null => {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

export async function POST(request: Request) {
  try {
    const raw = (await request.json().catch(() => ({}))) as Record<string, unknown>
    const body = sanitizePayload(raw)
    const forbiddenInRaw = FORBIDDEN_KEYS.filter((key) => key in raw)

    const name = body.name?.trim()
    const location = body.location?.trim()
    if (!name || !location) {
      return NextResponse.json(
        { error: "INVALID_INPUT", message: "name_and_location_required" },
        { status: 400 },
      )
    }

    const supabase = await createSupabaseServerClient()
    const serviceSupabase = createServiceSupabaseClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 })
    }

    const basePayload = {
      user_id: user.id,
      name,
      location,
      description: body.description && typeof body.description === "string" ? body.description.trim() : null,
      total_area: normalizeNumber(body.total_area ?? coerceNumber(raw?.total_area)),
      latitude: normalizeNumber(body.latitude ?? coerceNumber(raw?.latitude)),
      longitude: normalizeNumber(body.longitude ?? coerceNumber(raw?.longitude)),
    }

    let insertError: null | { message?: string; details?: string } = null
    let insertedId: string | null = null
    const mutablePayload: FarmPayload = { ...basePayload }

    const payloadToSend = Object.fromEntries(
      Object.entries(mutablePayload).filter(([, value]) => value !== undefined),
    )
    const { data: initData, error: initError } = await supabase.from("farms").insert(payloadToSend).select("id").single()
    if (!initError && initData?.id) {
      insertedId = initData.id
    } else {
      insertError = initError ?? { message: undefined, details: undefined }
      const msg = String(insertError?.message || "")
      const rlsViolation = /row-level security policy/i.test(msg)
      const userIdMissing = /column\s+user_id\s+does\s+not\s+exist/i.test(msg)
      const totalAreaMissing = /column\s+total_area\s+does\s+not\s+exist/i.test(msg)
      const latMissing = /column\s+latitude\s+does\s+not\s+exist/i.test(msg)
      const lngMissing = /column\s+longitude\s+does\s+not\s+exist/i.test(msg)

      if (rlsViolation || userIdMissing || totalAreaMissing || latMissing || lngMissing) {
        const legacyArea = normalizeNumber(body.total_area ?? coerceNumber(raw?.total_area) ?? coerceNumber(raw?.area))
        const legacyLat = normalizeNumber(body.latitude ?? coerceNumber(raw?.latitude))
        const legacyLng = normalizeNumber(body.longitude ?? coerceNumber(raw?.longitude))
        if (legacyArea == null || legacyLat == null || legacyLng == null) {
          insertError = {
            message: "LEGACY_SCHEMA_REQUIRED_FIELDS_MISSING",
            details: "area, latitude, longitude are required for legacy farms schema",
          }
        } else {
          const legacyPayload: Record<string, unknown> = {
            owner_id: user.id,
            name,
            location,
            area: legacyArea,
            latitude: legacyLat,
            longitude: legacyLng,
            description: body.description && typeof body.description === "string" ? body.description.trim() : null,
          }
          const { data: legacyData, error: legacyError } = await supabase
            .from("farms")
            .insert(legacyPayload)
            .select("id")
            .single()
          if (!legacyError && legacyData?.id) {
            insertedId = legacyData.id
            insertError = null
          } else {
            insertError = legacyError ?? insertError
          }
        }
      }
    }

    if (insertError || !insertedId) {
      console.error("[API] Failed to create farm", {
        error: insertError,
        forbiddenInRaw,
        insertPayloadKeys: Object.keys(mutablePayload),
      })

      return NextResponse.json(
        {
          error: "FARM_CREATE_FAILED",
          message: insertError?.message ?? "Failed to create farm",
          details: insertError?.details ?? null,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({ id: insertedId }, { status: 201 })
  } catch (error) {
    console.error("[API] Unexpected farm creation error", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: "UNEXPECTED_ERROR", message }, { status: 500 })
  }
}
