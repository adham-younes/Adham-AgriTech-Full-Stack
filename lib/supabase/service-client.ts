import { createClient } from "@supabase/supabase-js"

export function createServiceSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceKey) {
    console.error("[Supabase Service Client] Missing configuration", {
      hasUrl: !!supabaseUrl,
      hasKey: !!serviceKey,
    })
    throw new Error("Missing Supabase service configuration")
  }

  return createClient(supabaseUrl, serviceKey, {
    auth: {
      persistSession: false,
    },
  })
}
