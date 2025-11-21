import { NextResponse } from "next/server"
import { createServiceSupabaseClient } from "@/lib/supabase/service-client"

export async function GET() {
  try {
    const supabase = createServiceSupabaseClient()
    
    // Check if fields table exists and has data
    const { data: fields, error: fieldsError } = await supabase
      .from("fields")
      .select("count", { count: "exact", head: true })
    
    if (fieldsError) {
      return NextResponse.json({ 
        error: "Fields table error", 
        details: fieldsError.message 
      }, { status: 500 })
    }
    
    // Check if farms table exists and has data
    const { data: farms, error: farmsError } = await supabase
      .from("farms")
      .select("count", { count: "exact", head: true })
    
    if (farmsError) {
      return NextResponse.json({ 
        error: "Farms table error", 
        details: farmsError.message 
      }, { status: 500 })
    }
    
    // Check if farm_owners table exists
    const { data: farmOwners, error: farmOwnersError } = await supabase
      .from("farm_owners")
      .select("count", { count: "exact", head: true })
    
    if (farmOwnersError) {
      return NextResponse.json({ 
        error: "Farm owners table error", 
        details: farmOwnersError.message 
      }, { status: 500 })
    }
    
    return NextResponse.json({
      fieldsCount: fields,
      farmsCount: farms,
      farmOwnersCount: farmOwners,
      message: "Database tables exist"
    })
  } catch (error) {
    console.error("[Debug] Database check failed:", error)
    return NextResponse.json({ 
      error: "Database check failed", 
      details: error instanceof Error ? error.message : "Unknown error" 
    }, { status: 500 })
  }
}
