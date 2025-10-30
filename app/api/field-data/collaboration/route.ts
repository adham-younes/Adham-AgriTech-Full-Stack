import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

interface CreateCollaborationRequest {
  fieldId: string
  note?: string
  imageData?: string | null
  type?: "note" | "image" | "alert"
  metadata?: Record<string, unknown>
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = (await request.json()) as CreateCollaborationRequest

    if (!body.fieldId) {
      return NextResponse.json({ error: "Missing fieldId" }, { status: 400 })
    }

    if (!body.note && !body.imageData) {
      return NextResponse.json({ error: "Missing content" }, { status: 400 })
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, role")
      .eq("id", user.id)
      .maybeSingle()

    const { data, error } = await supabase
      .from("field_collaborations")
      .insert({
        field_id: body.fieldId,
        author_id: user.id,
        author_name: profile?.full_name ?? "User",
        author_role: profile?.role ?? null,
        note: body.note ?? null,
        image_data: body.imageData ?? null,
        type: body.type ?? (body.imageData ? "image" : "note"),
        metadata: body.metadata ?? {},
      })
      .select("id")
      .single()

    if (error) {
      throw error
    }

    return NextResponse.json({ id: data.id }, { status: 201 })
  } catch (error) {
    console.error("[hub] Collaboration creation failed", error)
    return NextResponse.json({ error: "Failed to create collaboration entry" }, { status: 500 })
  }
}
