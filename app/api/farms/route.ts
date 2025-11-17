import { NextResponse } from "next/server"

import { createClient as createSupabaseServerClient } from "@/lib/supabase/server"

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

    for (let attempt = 0; attempt < 3; attempt++) {
      const payloadToSend = Object.fromEntries(
        Object.entries(mutablePayload).filter(([, value]) => value !== undefined),
      )
      const { data, error } = await supabase.from("farms").insert(payloadToSend).select("id").single()
      if (!error && data?.id) {
        insertedId = data.id
        insertError = null
        break
      }

      insertError = error ?? { message: undefined, details: undefined }
      break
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
