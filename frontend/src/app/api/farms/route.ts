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

export async function GET(request: Request) {
  try {
    const supabase = await createSupabaseServerClient()
    const serviceSupabase = createServiceSupabaseClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "AUTH_REQUIRED", message: "Please sign in to view farms" }, { status: 401 })
    }

    // Get farms where user is owner or member - simplified query
    let { data: farms, error: farmsError } = await supabase
      .from("farms")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })

    if (farmsError) {
      const metadataFarmIds = Array.isArray(user.app_metadata?.farm_ids)
        ? user.app_metadata.farm_ids.filter((id): id is string => typeof id === "string")
        : []
      if (metadataFarmIds.length === 0) return NextResponse.json({ farms: [] })
      const fallback = await serviceSupabase
        .from("farms")
        .select("*")
        .in("id", metadataFarmIds)
        .order("created_at", { ascending: false })
      farms = fallback.data
      farmsError = fallback.error
      if (farmsError) {
        console.error("[API] Failed to fetch farms", { error: farmsError, userId: user.id })
        return NextResponse.json({ error: "FARMS_FETCH_FAILED", message: farmsError.message }, { status: 500 })
      }
    }

    console.log("[API] Successfully fetched farms", { count: farms?.length || 0, userId: user.id })
    return NextResponse.json({ farms: farms || [] })
  } catch (error) {
    console.error("[API] Unexpected farms fetch error", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: "UNEXPECTED_ERROR", message }, { status: 500 })
  }
}

export async function PUT() {
  return NextResponse.json({ error: "METHOD_NOT_ALLOWED" }, { status: 405 })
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

    const { data: tenantProfile } = await serviceSupabase
      .from("profiles")
      .select("tenant_id")
      .eq("id", user.id)
      .maybeSingle()
    const tenantId = typeof tenantProfile?.tenant_id === "string" ? tenantProfile.tenant_id : user.id

    if (!tenantProfile?.tenant_id) {
      const tenantPayload: Record<string, unknown> = {
        id: tenantId,
        name: `${user.user_metadata?.full_name ?? "Farm"} Workspace`,
        slug: `workspace-${user.id}`,
        status: "active",
      }
      for (let attempt = 0; attempt < 6; attempt += 1) {
        const { error } = await serviceSupabase.from("tenants").insert(tenantPayload)
        if (!error || error.code === "23505") break
        const message = String(error.message ?? "")
        const missingColumn = message.match(/Could not find the '([^']+)' column/i)?.[1]
        if (missingColumn && missingColumn in tenantPayload && missingColumn !== "id" && missingColumn !== "name") {
          delete tenantPayload[missingColumn]
          continue
        }
        throw new Error(`TENANT_CREATE_FAILED: ${message}`)
      }
    }

    const { error: profileError } = await serviceSupabase.from("profiles").upsert({
      id: user.id,
      tenant_id: tenantId,
      email: user.email ?? "unknown@adham-agritech.local",
      full_name: user.user_metadata?.full_name ?? null,
      role: user.user_metadata?.role ?? "farmer",
    })
    if (
      profileError &&
      profileError.code !== "PGRST205" &&
      !/table 'public\.profiles'|schema cache/i.test(profileError.message ?? "")
    ) {
      throw new Error(`PROFILE_CREATE_FAILED: ${profileError.message}`)
    }

    let insertError: null | { message?: string; details?: string } = null
    let insertedId: string | null = null
    const compatibilityErrors: string[] = []
    const area = normalizeNumber(body.total_area ?? coerceNumber(raw?.total_area) ?? coerceNumber(raw?.area))
    const latitude = normalizeNumber(body.latitude ?? coerceNumber(raw?.latitude))
    const longitude = normalizeNumber(body.longitude ?? coerceNumber(raw?.longitude))

    for (const ownerColumn of ["owner_id", "user_id", "farmer_id", "profile_id", "created_by", null] as const) {
      const compatibilityPayload: Record<string, unknown> = {
        name,
        tenant_id: tenantId,
        location,
        description: body.description && typeof body.description === "string" ? body.description.trim() : null,
        total_area: area,
        area,
        latitude,
        longitude,
      }
      if (ownerColumn) compatibilityPayload[ownerColumn] = user.id

      for (let attempt = 0; attempt < 12; attempt += 1) {
        const { data, error } = await serviceSupabase
          .from("farms")
          .insert(compatibilityPayload)
          .select("id")
          .single()
        if (!error && data?.id) {
          insertedId = data.id
          insertError = null
          break
        }

        insertError = error ?? insertError
        const message = String(error?.message ?? "")
        compatibilityErrors.push(`${ownerColumn ?? "metadata"}: ${message}`)
        const missingColumn =
          message.match(/Could not find the '([^']+)' column/i)?.[1] ??
          message.match(/column\s+["']?([a-z_][a-z0-9_]*)["']?\s+does not exist/i)?.[1]

        if (missingColumn && missingColumn in compatibilityPayload) {
          if (missingColumn === ownerColumn) break
          delete compatibilityPayload[missingColumn]
          continue
        }

        const requiredColumn = message.match(/null value in column ["']([^"']+)["'] violates not-null constraint/i)?.[1]
        if (requiredColumn && !Object.prototype.hasOwnProperty.call(compatibilityPayload, requiredColumn)) {
          if (/area|size/i.test(requiredColumn)) compatibilityPayload[requiredColumn] = area
          else if (/status/i.test(requiredColumn)) compatibilityPayload[requiredColumn] = "active"
          else if (/name/i.test(requiredColumn)) compatibilityPayload[requiredColumn] = name
          else if (/location|address/i.test(requiredColumn)) compatibilityPayload[requiredColumn] = location
          else break
          continue
        }

        break
      }

      if (insertedId) break
    }

    if (insertError || !insertedId) {
      console.error("[API] Failed to create farm", {
        error: insertError,
        forbiddenInRaw,
        attemptedOwnerColumns: ["owner_id", "user_id"],
        compatibilityErrors,
      })

      return NextResponse.json(
        {
          error: "FARM_CREATE_FAILED",
          message: "Failed to create farm",
          details: null,
        },
        { status: 500 },
      )
    }

    const existingFarmIds = Array.isArray(user.app_metadata?.farm_ids)
      ? user.app_metadata.farm_ids.filter((id): id is string => typeof id === "string")
      : []
    await serviceSupabase.auth.admin.updateUserById(user.id, {
      app_metadata: {
        ...user.app_metadata,
        farm_ids: Array.from(new Set([...existingFarmIds, insertedId])),
      },
    })

    // Ensure farm_owners bridge table is updated
    try {
      const { error: bridgeError } = await serviceSupabase
        .from("farm_owners")
        .upsert({
          farm_id: insertedId,
          user_id: user.id,
          role: "owner",
          added_at: new Date().toISOString()
        }, {
          onConflict: "farm_id, user_id, role"
        })

      if (bridgeError) {
        console.error("[API] Failed to update farm_owners bridge", { error: bridgeError })
        // Don't fail the request, but log the error
      }
    } catch (bridgeError) {
      console.error("[API] Unexpected bridge error", bridgeError)
    }

    return NextResponse.json({ id: insertedId }, { status: 201 })
  } catch (error) {
    console.error("[API] Unexpected farm creation error", error)
    const message = error instanceof Error ? error.message : "Unknown error"
    return NextResponse.json({ error: "UNEXPECTED_ERROR", message }, { status: 500 })
  }
}
