import { NextResponse } from "next/server"
import { getFieldAlerts } from "@/lib/hub/field-data-hub"
import { createClient } from "@/lib/supabase/server"

type UpdateAlertRequest = {
  alertId: string
  source: "collaboration" | "notification"
  status: "acknowledged" | "resolved"
}

export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const fieldId = searchParams.get("fieldId") ?? undefined

    const result = await getFieldAlerts({ fieldId, supabase, userId: user.id })

    return NextResponse.json(result)
  } catch (error) {
    console.error("[hub] Alerts route failed", error)
    return NextResponse.json({ error: "Failed to load field alerts" }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as Partial<UpdateAlertRequest>
    if (!body.alertId || !body.source || !body.status) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 })
    }

    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    if (body.source === "notification") {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: body.status !== "open" })
        .eq("id", body.alertId)
        .eq("user_id", user.id)

      if (error) {
        throw error
      }
    }

    if (body.source === "collaboration") {
      const { data, error } = await supabase
        .from("field_collaborations")
        .select("metadata")
        .eq("id", body.alertId)
        .single()

      if (error) {
        throw error
      }

      const metadata = ((data?.metadata as Record<string, unknown> | null) ?? {}) as Record<string, unknown>
      const rawAcknowledged = Array.isArray((metadata as any).acknowledgedBy)
        ? ((metadata as any).acknowledgedBy as string[])
        : []
      const acknowledgedBy = new Set<string>(rawAcknowledged)
      if (body.status === "acknowledged") {
        acknowledgedBy.add(user.id)
      }
      const updatedMetadata = {
        ...metadata,
        status: body.status,
        acknowledgedBy: Array.from(acknowledgedBy),
      }

      const update = await supabase
        .from("field_collaborations")
        .update({ metadata: updatedMetadata })
        .eq("id", body.alertId)

      if (update.error) {
        throw update.error
      }
    }

    return NextResponse.json({ status: "ok" })
  } catch (error) {
    console.error("[hub] Update alert failed", error)
    return NextResponse.json({ error: "Failed to update alert" }, { status: 500 })
  }
}
