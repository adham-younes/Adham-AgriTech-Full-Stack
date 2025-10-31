import type { SupabaseClient } from "@supabase/supabase-js"
import { createClient as createSupabaseClient } from "@supabase/supabase-js"

let sentryClient: typeof import("@sentry/node") | null = null

async function loadSentry() {
  if (sentryClient || !process.env.SENTRY_DSN) {
    return sentryClient
  }

  const sentry = await import("@sentry/node")
  sentry.init({
    dsn: process.env.SENTRY_DSN,
    tracesSampleRate: 0,
  })
  sentryClient = sentry
  return sentryClient
}

function createServiceSupabase(): SupabaseClient | null {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceKey) {
    return null
  }

  return createSupabaseClient(supabaseUrl, serviceKey, {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
}

export interface SatelliteLogContext {
  userId?: string
  fieldId?: string
  context?: string
  metadata?: Record<string, unknown>
}

export async function reportSatelliteError(error: unknown, details: SatelliteLogContext = {}): Promise<void> {
  const message = error instanceof Error ? error.message : String(error)
  const sentry = await loadSentry().catch(() => null)
  if (sentry) {
    sentry.captureException(error, {
      extra: {
        fieldId: details.fieldId,
        userId: details.userId,
        context: details.context,
        metadata: details.metadata,
      },
    })
  }

  const supabase = createServiceSupabase()
  if (!supabase) {
    return
  }

  try {
    await supabase.from("satellite_error_logs").insert({
      user_id: details.userId ?? null,
      field_id: details.fieldId ?? null,
      context: details.context ?? null,
      error_message: message,
      metadata: details.metadata ?? null,
    })
  } catch (storageError) {
    console.error("[satellite] Failed to persist error log", storageError)
  }
}
