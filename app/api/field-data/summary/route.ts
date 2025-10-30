import { NextResponse } from "next/server"
import { getFieldDataSummary } from "@/lib/hub/field-data-hub"
import { createClient } from "@/lib/supabase/server"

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
    const limitHistorical = searchParams.get("limitHistorical")
    const includeCollaborations = searchParams.get("includeCollaborations") !== "false"

    const parsedLimit = limitHistorical ? Number(limitHistorical) : undefined

    const summary = await getFieldDataSummary({
      fieldId,
      limitHistorical: Number.isFinite(parsedLimit ?? NaN) ? parsedLimit : undefined,
      includeCollaborations,
      supabase,
      userId: user.id,
    })

    return NextResponse.json(summary)
  } catch (error) {
    console.error("[hub] Summary route failed", error)
    return NextResponse.json({ error: "Failed to load field data summary" }, { status: 500 })
  }
}
