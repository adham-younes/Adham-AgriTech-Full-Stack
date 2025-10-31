import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js"

/**
 * Create a Supabase client using the service role key.
 * Falls back to the anon key when the service role key is not configured,
 * allowing the rest of the code to continue operating in limited mode.
 */
export function createServiceRoleClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    const message = `Missing Supabase configuration for service role client: URL=${!!supabaseUrl}, KEY=${!!serviceRoleKey}`
    throw new Error(message)
  }

  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
    },
  })
}
