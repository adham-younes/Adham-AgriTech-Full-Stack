"use client"

import { useEffect, useMemo, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Activity, Droplets, Leaf, LineChart, Download, Eye } from "lucide-react"
import Link from "next/link"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FarmAnalyticsMap, type FarmAnalyticsFeature } from "@/components/maps/farm-analytics-map"
import { AdvancedSatelliteDashboard } from "@/components/advanced-satellite-dashboard"
import { useTranslation } from "@/lib/i18n/use-language"

const FEDDAN_PER_HECTARE = 2.381
const FEDDAN_IN_SQUARE_METERS = 4200
const EARTH_RADIUS_LAT_METERS = 111_320

type SupabaseFieldRow = {
  id: string
  name: string | null
  crop_type: string | null
  area: number | string | null
  // area_hectares not present in current schema; keep optional for forward compatibility
  area_hectares?: number | string | null
  ndvi_score?: number | string | null
  moisture_index?: number | string | null
  yield_potential?: number | string | null
  updated_at?: string | null
  boundary_coordinates?: unknown
  latitude?: number | string | null
  longitude?: number | string | null
  farms?: {
    latitude?: number | string | null
    longitude?: number | string | null
  } | null
}

type FieldMonitoringSnapshot = {
  ndvi?: number | null
  lastUpdated?: string | null
}

function parseNumber(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === "string") {
    const parsed = Number.parseFloat(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function hectaresToFeddan(hectares: number | null): number | null {
  if (hectares == null) return null
  return hectares * FEDDAN_PER_HECTARE
}

function parseNdvi(value: unknown): number | null {
  const numeric = parseNumber(value)
  if (numeric == null) return null
  if (numeric > 1.2) {
    return Math.min(1, Math.max(0, numeric / 100))
  }
  if (numeric < -1) return null
  return Math.min(1, Math.max(0, numeric))
}

function parsePercentage(value: unknown): number | null {
  const numeric = parseNumber(value)
  if (numeric == null) return null
  if (numeric <= 1) {
    return Math.round(numeric * 100)
  }
  return Math.round(numeric)
}

function computePolygonCenter(polygon: [number, number][]): [number, number] | null {
  if (!polygon || polygon.length === 0) return null
  const { lng, lat } = polygon.reduce(
    (acc, [lon, la]) => ({ lng: acc.lng + lon, lat: acc.lat + la }),
    { lng: 0, lat: 0 },
  )
  return [lng / polygon.length, lat / polygon.length]
}

function deriveCenter(row: SupabaseFieldRow, polygon: [number, number][] | null): [number, number] {
  const polygonCenter = polygon ? computePolygonCenter(polygon) : null
  if (polygonCenter) return polygonCenter

  const lat = parseNumber(row.latitude)
  const lng = parseNumber(row.longitude)
  if (lng != null && lat != null) return [lng, lat]

  const farmLat = parseNumber(row.farms?.latitude)
  const farmLng = parseNumber(row.farms?.longitude)
  if (farmLng != null && farmLat != null) return [farmLng, farmLat]

  return [31.2357, 30.0444]
}

function parsePolygonCoordinates(value: unknown): [number, number][] | null {
  if (!value) return null

  if (Array.isArray(value)) {
    if (value.length === 0) return null

    if (Array.isArray(value[0]) && value[0].length === 2 && typeof value[0][0] !== "object") {
      const coords = value
        .map((pair) => {
          const lng = parseNumber((pair as any)[0])
          const lat = parseNumber((pair as any)[1])
          if (lng == null || lat == null) return null
          return [lng, lat] as [number, number]
        })
        .filter((point): point is [number, number] => point !== null)
      return coords.length >= 3 ? coords : null
    }

    if (Array.isArray(value[0]) && Array.isArray(value[0][0])) {
      return parsePolygonCoordinates(value[0])
    }
  }

  if (typeof value === "object" && value !== null && "coordinates" in value) {
    return parsePolygonCoordinates((value as any).coordinates)
  }

  return null
}

function generateFallbackPolygon(center: [number, number], areaFeddan: number | null): [number, number][] {
  const assumedFeddan = areaFeddan != null && areaFeddan > 0 ? areaFeddan : 1.5
  const areaSquareMeters = assumedFeddan * FEDDAN_IN_SQUARE_METERS
  const halfSideMeters = Math.sqrt(areaSquareMeters) / 2
  const latOffset = halfSideMeters / EARTH_RADIUS_LAT_METERS
  const lngMetersPerDegree =
    Math.cos((center[1] * Math.PI) / 180) * EARTH_RADIUS_LAT_METERS || EARTH_RADIUS_LAT_METERS
  const lngOffset = halfSideMeters / lngMetersPerDegree

  return [
    [center[0] - lngOffset, center[1] - latOffset],
    [center[0] + lngOffset, center[1] - latOffset],
    [center[0] + lngOffset, center[1] + latOffset],
    [center[0] - lngOffset, center[1] + latOffset],
  ]
}

function clampNdvi(value: number | null | undefined): number | null {
  if (value == null || Number.isNaN(value)) return null
  if (value > 1.2) return Math.min(1, Math.max(0, value / 100))
  if (value < -1) return null
  return Math.min(1, Math.max(0, value))
}

function normaliseField(row: SupabaseFieldRow, snapshot?: FieldMonitoringSnapshot | null): FarmAnalyticsFeature | null {
  if (!row.id) return null

  const areaHectares = parseNumber(row.area_hectares) ?? parseNumber(row.area) ?? null
  const areaFeddan = hectaresToFeddan(areaHectares)

  const parsedPolygon = parsePolygonCoordinates(row.boundary_coordinates)
  const center = deriveCenter(row, parsedPolygon)
  const polygon = parsedPolygon ?? generateFallbackPolygon(center, areaFeddan)

  const ndvi = snapshot?.ndvi != null ? clampNdvi(snapshot.ndvi) : parseNdvi(row.ndvi_score)
  const moisture = parsePercentage(row.moisture_index)
  const yieldPotential = parsePercentage(row.yield_potential)
  const health =
    ndvi ??
    (yieldPotential != null ? Math.min(1, Math.max(0, yieldPotential / 100)) : null)

  const lastUpdated = snapshot?.lastUpdated ?? row.updated_at ?? null

  return {
    id: row.id,
    name: row.name ?? "حقل غير مسمى",
    crop: row.crop_type,
    areaFeddan,
    ndvi,
    moisture,
    yieldPotential,
    health,
    lastUpdated,
    center,
    polygon,
  }
}

export default function SatellitePage() {
  const { t, language } = useTranslation()
  const [fields, setFields] = useState<FarmAnalyticsFeature[]>([])
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [requiresLogin, setRequiresLogin] = useState(false)
  const [provider, setProvider] = useState<"sentinel" | "eosda" | "copernicus" | "auto">("sentinel")

  const supabase = useMemo(() => {
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      if (!url || !anonKey) return null
      return createBrowserClient(url, anonKey)
    } catch (error) {
      console.error("[Satellite] Failed to create Supabase client:", error)
      return null
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setErrorMessage("Supabase configuration is missing.")
      setIsLoading(false)
      return
    }

    let cancelled = false

    async function loadFields() {
      setIsLoading(true)
      setErrorMessage(null)
      try {
        // Require user session for RLS-protected resources.
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser()

        if (userError || !user) {
          setRequiresLogin(true)
          setFields([])
          return
        }

        // First try: query with extended columns (if schema supports them)
        let data: any[] | null = null
        const monitoringSnapshots = new Map<string, FieldMonitoringSnapshot>()
        try {
          const res = await supabase
            .from("fields")
            .select(
              "id, name, crop_type, area, ndvi_score, moisture_index, yield_potential, updated_at, boundary_coordinates, latitude, longitude, farms(latitude, longitude)",
            )
            .eq("user_id", user.id)
            .limit(200)
          if (res.error) throw res.error
          data = res.data
        } catch (colError: any) {
          // Fallback if some columns (e.g., ndvi_score) do not exist in current DB schema
          const looksLikeMissingColumn = /column|does not exist|unknown column/i.test(
            String(colError?.message ?? ""),
          )
          if (!looksLikeMissingColumn) throw colError
          console.warn("[Satellite] Falling back to minimal fields selection due to schema mismatch:", colError?.message)
          const res2 = await supabase
            .from("fields")
            .select(
              "id, name, crop_type, area, updated_at, boundary_coordinates, latitude, longitude, farms(latitude, longitude)",
            )
            .eq("user_id", user.id)
            .limit(200)
          if (res2.error) throw res2.error
          data = res2.data
        }

        const fieldIds = (data ?? []).map((row) => row?.id).filter((id): id is string => Boolean(id))
        if (fieldIds.length > 0) {
          const { data: monitoringRows, error: monitoringError } = await supabase
            .from("crop_monitoring")
            .select("field_id, monitoring_date, ndvi_value")
            .in("field_id", fieldIds)
            .order("monitoring_date", { ascending: false })
          if (monitoringError) {
            console.warn("[Satellite] Unable to load NDVI snapshots:", monitoringError.message)
          } else {
            monitoringRows?.forEach((row) => {
              if (!row.field_id || monitoringSnapshots.has(row.field_id)) return
              const ndviValue =
                typeof row.ndvi_value === "number" ? row.ndvi_value : parseNumber(row.ndvi_value)
              monitoringSnapshots.set(row.field_id, {
                ndvi: ndviValue ?? null,
                lastUpdated: row.monitoring_date ?? null,
              })
            })
          }
        }

        if (cancelled) return

        const normalised =
          data
            ?.map((row) => {
              const fieldId = (row as SupabaseFieldRow).id
              const snapshot = fieldId ? monitoringSnapshots.get(fieldId) : null
              return normaliseField(row as SupabaseFieldRow, snapshot)
            })
            .filter(Boolean) ?? []

        setFields(normalised)

        if (normalised.length > 0) {
          setSelectedFieldId((current) =>
            current && normalised.some((field) => field.id === current)
              ? current
              : normalised[0].id,
          )
        } else {
          setSelectedFieldId(null)
        }
      } catch (fetchError: any) {
        console.error("[Satellite] Failed to load field analytics:", fetchError)
        if (!cancelled) {
          const message =
            typeof fetchError?.message === "string" ? fetchError.message : "Unable to load fields data."
          // If it looks like an auth/RLS error, ask the user to sign in but don't block the map.
          if (/jwt|auth|permission|rls/i.test(message)) {
            setRequiresLogin(true)
            setErrorMessage(null)
          } else {
            setErrorMessage(message)
          }
          setFields([])
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    void loadFields()

    return () => {
      cancelled = true
    }
  }, [supabase])

  useEffect(() => {
    if (fields.length === 0) return
    setSelectedFieldId((current) =>
      current && fields.some((field) => field.id === current) ? current : fields[0].id,
    )
  }, [fields])

  const selectedField = useMemo(() => {
    if (fields.length === 0) return null
    return fields.find((field) => field.id === selectedFieldId) ?? fields[0]
  }, [fields, selectedFieldId])

  const summary = useMemo(() => {
    if (fields.length === 0) {
      return { totalFields: 0, averageHealth: 0, totalArea: "0" }
    }
    const totalFields = fields.length
    const averageHealth = Math.round(
      (fields.reduce((acc, field) => acc + (field.health ?? 0.55), 0) / totalFields) * 100,
    )
    const totalAreaValue = fields.reduce((acc, field) => acc + (field.areaFeddan ?? 0), 0)
    const totalArea = totalAreaValue.toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
      maximumFractionDigits: 1,
    })
    return { totalFields, averageHealth, totalArea }
  }, [fields, language])

  const moistureLabel = selectedField?.moisture != null ? `${selectedField.moisture}%` : "—"
  const yieldLabel =
    selectedField?.yieldPotential != null ? `${selectedField.yieldPotential}%` : "—"
  const ndviLabel = selectedField?.ndvi != null ? selectedField.ndvi.toFixed(2) : "—"

  const formattedCaptureDate =
    selectedField?.lastUpdated != null
      ? new Date(selectedField.lastUpdated).toLocaleString(
          language === "ar" ? "ar-EG" : "en-US",
          {
            dateStyle: "medium",
            timeStyle: "short",
          },
        )
      : null

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
            {t("satellite3d.title")}
          </h1>
          <p className="text-gray-400 mt-2 max-w-2xl">{t("satellite3d.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2 text-xs text-muted-foreground">
            <span>{language === "ar" ? "المزوّد:" : "Provider:"}</span>
            <select
              className="rounded-md border bg-background px-2 py-1 text-foreground/80"
              value={provider}
              onChange={(e) => setProvider(e.target.value as any)}
            >
              <option value="sentinel">{language === "ar" ? "سنتينل هب" : "Sentinel Hub"}</option>
              <option value="eosda">EOSDA</option>
              <option value="auto">Auto</option>
            </select>
          </div>
          <Button
            variant="outline"
            className="glass-card border-white/10 flex items-center gap-2"
            disabled={isLoading}
          >
            <Download className="h-4 w-4" />
            <span>{t("satellite3d.actions.export")}</span>
          </Button>
        </div>
      </div>

      {requiresLogin && (
        <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-100">
          يجب تسجيل الدخول لعرض الحقول الخاصة بك. <a href="/auth/login" className="underline">تسجيل الدخول</a>
        </div>
      )}
      {errorMessage && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-100">
          {errorMessage}
        </div>
      )}

      {/* Empty state for new users */}
      {!isLoading && !errorMessage && !requiresLogin && fields.length === 0 && (
        <div className="rounded-xl border border-white/10 bg-background/40 p-6">
          <p className="text-sm text-muted-foreground mb-3">
            {language === "ar"
              ? "لا توجد حقول بعد. أضف مزرعة وحقلاً لعرض خرائط الأقمار الصناعية والتحليلات، أو زر مركز المعرفة لمعرفة كيفية رسم الحدود."
              : "No fields yet. Add a farm and field to view satellite maps, or visit the knowledge hub to learn how to map your boundaries."}
          </p>
          <div className="flex gap-2">
            <Link href="/dashboard/farms" className="underline text-primary">
              {language === "ar" ? "إدارة المزارع" : "Manage Farms"}
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link href="/dashboard/fields/new" className="underline text-primary">
              {language === "ar" ? "إضافة حقل" : "Add Field"}
            </Link>
            <span className="text-muted-foreground">•</span>
            <Link href="/knowledge-hub" className="underline text-primary">
              {language === "ar" ? "مركز المعرفة" : "Knowledge Hub"}
            </Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card className="glass-card">
          <CardHeader className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>{t("satellite3d.live_view")}</CardTitle>
              <CardDescription>{t("satellite3d.analysis_panel")}</CardDescription>
            </div>
            {selectedField && (
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                {selectedField.name}
              </Badge>
            )}
          </CardHeader>
          <CardContent>
            <FarmAnalyticsMap
              fields={fields}
              selectedFieldId={selectedFieldId}
              onFieldSelect={setSelectedFieldId}
              isLoading={isLoading}
              error={null}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>{selectedField?.name ?? t("satellite3d.select_prompt")}</CardTitle>
              <CardDescription>
                {selectedField?.crop ?? t("satellite3d.select_prompt")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedField ? (
                <div className="grid gap-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">NDVI</span>
                    <span className="font-semibold text-emerald-300">{ndviLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.moisture")}</span>
                    <span className="font-semibold text-sky-300">{moistureLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.yield")}</span>
                    <span className="font-semibold text-yellow-300">{yieldLabel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.last_updated")}</span>
                    <span className="font-medium text-gray-200">
                      {formattedCaptureDate ?? "—"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-gray-400">{t("satellite3d.select_prompt")}</p>
              )}
              {selectedField && selectedField.ndvi == null && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                  {t("satellite3d.ndvi_missing")}
                </div>
              )}
              <div className="flex gap-2">
                <Link
                  href={`/dashboard/ai-assistant?field=${encodeURIComponent(selectedField?.id ?? "")}`}
                  className="flex-1"
                >
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-2">
                    <Eye className="h-4 w-4" />
                    <span>{t("satellite3d.actions.ndvi")}</span>
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  className="flex-1 glass-card border-white/10 flex items-center justify-center gap-2"
                  disabled={!selectedField}
                >
                  <Activity className="h-4 w-4" />
                  <span>{t("satellite3d.actions.issues")}</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-3">
            <Card className="glass-card">
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <Leaf className="h-6 w-6 text-emerald-300" />
                  <span className="text-sm text-gray-300">{t("satellite3d.summary.fields")}</span>
                </div>
                <span className="text-lg font-semibold text-white">{summary.totalFields}</span>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <LineChart className="h-6 w-6 text-emerald-300" />
                  <span className="text-sm text-gray-300">{t("satellite3d.summary.health")}</span>
                </div>
                <span className="text-lg font-semibold text-white">{summary.averageHealth}%</span>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="flex items-center justify-between py-4">
                <div className="flex items-center gap-3">
                  <Droplets className="h-6 w-6 text-emerald-300" />
                  <span className="text-sm text-gray-300">{t("satellite3d.summary.area")}</span>
                </div>
                <span className="text-lg font-semibold text-white">
                  {summary.totalArea} {language === "ar" ? "فدان" : "feddans"}
                </span>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{t("satellite3d.quick_actions")}</CardTitle>
          <CardDescription>{t("satellite.crop_monitoring")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Button
              variant="outline"
              className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2"
              disabled={!selectedField}
            >
              <Activity className="h-5 w-5" />
              <span className="text-sm text-gray-200">{t("satellite3d.actions.ndvi")}</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2"
              disabled={!selectedField}
            >
              <LineChart className="h-5 w-5" />
              <span className="text-sm text-gray-200">{t("satellite3d.actions.growth")}</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2"
              disabled={!selectedField}
            >
              <Droplets className="h-5 w-5" />
              <span className="text-sm text-gray-200">{t("satellite3d.actions.issues")}</span>
            </Button>
            <Button
              variant="outline"
              className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2"
              disabled={isLoading}
            >
              <Download className="h-5 w-5" />
              <span className="text-sm text-gray-200">{t("satellite3d.actions.export")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
      </div>

      <section className="mt-4">
        <AdvancedSatelliteDashboard />
      </section>
    </div>
  )
}
