import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

type SignUpPayload = {
  email?: string
  password?: string
  fullName?: string
  phone?: string
  role?: string
}

function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    console.error("[Auth API] Supabase config missing", {
      supabaseUrl: !!supabaseUrl,
      serviceKey: !!serviceKey,
    })
    throw new Error("Missing Supabase service role configuration")
  }

  console.info("[Auth API] Admin client initialized", {
    supabaseUrl,
    timestamp: new Date().toISOString(),
  })

  return createClient(supabaseUrl, serviceKey)
}

function validatePayload(payload: SignUpPayload) {
  if (!payload.email || !payload.password) {
    return "Email and password are required"
  }
  if (payload.password.length < 6) {
    return "Password must be at least 6 characters"
  }
  return null
}

export async function POST(request: Request) {
  let payload: SignUpPayload
  try {
    payload = (await request.json()) as SignUpPayload
  } catch (error) {
    return NextResponse.json({ error: "Invalid signup payload" }, { status: 400 })
  }

  const validationError = validatePayload(payload)
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 422 })
  }

  try {
    console.info("[Auth API] Sign-up payload received", {
      email: payload.email,
      role: payload.role ?? "farmer",
      timestamp: new Date().toISOString(),
    })

    const supabase = createAdminClient()
    const { error } = await supabase.auth.admin.createUser({
      email: payload.email!,
      password: payload.password!,
      email_confirm: true,
      user_metadata: {
        full_name: payload.fullName ?? null,
        phone: payload.phone ?? null,
        role: payload.role ?? null,
      },
    })

    if (error) {
      console.warn("[Auth API] createUser failed", {
        message: error.message,
        code: (error as any)?.code,
      })
      return NextResponse.json(
        { error: error.message, code: (error as any)?.code ?? "SUPABASE_ERROR" },
        { status: 500 },
      )
    }

    console.info("[Auth API] User created", {
      email: payload.email,
      role: payload.role ?? "farmer",
    })

    const { data: userData } = await supabase.auth.admin.getUserByEmail(payload.email!)
    const userId = userData.user?.id
    if (userId) {
      const { error: profileError } = await supabase.from("profiles").upsert({
        id: userId,
        email: payload.email,
        full_name: payload.fullName ?? null,
        phone: payload.phone ?? null,
        role: payload.role ?? "farmer",
      })
      if (profileError) {
        console.warn("[Auth API] Failed to ensure user profile", {
          message: profileError.message,
          userId,
        })
      }
    }

    return NextResponse.json({ success: true, message: "User created" })
  } catch (error) {
    console.error("[Auth API] Unexpected error:", error)
    return NextResponse.json(
      { error: "Unable to create account", details: error instanceof Error ? error.message : "Unknown" },
      { status: 500 },
    )
  }
}
