"use client"

import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import { createBrowserClient } from "@supabase/ssr"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Activity, Droplets, Leaf, LineChart, Download, Eye } from "lucide-react"
import { useTranslation } from "@/lib/i18n/use-language"

const FarmAnalyticsMap = dynamic(
  () => import("@/components/maps/farm-analytics-map").then((mod) => mod.FarmAnalyticsMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-3xl border border-white/10 bg-muted/40 text-sm text-muted-foreground">
        Loading interactive map… / جارٍ تحميل الخريطة التفاعلية…
      </div>
    ),
  },
)

interface FieldAnalytics {
  id: string
  name: string
  geometry?: GeoJSON.Polygon | null
  centroid?: [number, number] | null
  ndvi?: number | null
  moisture?: number | null
  yieldPotential?: number | null
  lastUpdated?: string | null
  area?: number | null
}

interface Snapshot {
  id: string
  field_id: string
  captured_at: string
  ndvi: number | null
  chlorophyll: number | null
  url: string | null
  provider: string | null
}

export default function SatellitePage() {
  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      ),
    [],
  )
  const { t, language } = useTranslation()
  const [fields, setFields] = useState<FieldAnalytics[]>([])
  const [snapshots, setSnapshots] = useState<Snapshot[]>([])
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function bootstrap() {
      setLoading(true)
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (!user) return

        const { data: fieldsData } = await supabase
          .from("fields")
          .select("id, name, area, crop_type, boundary_coordinates, last_snapshot_at, ndvi_score, moisture_index, yield_potential")
          .eq("user_id", user.id)
          .is("is_archived", false)
          .order("updated_at", { ascending: false })

        const mappedFields: FieldAnalytics[] =
          fieldsData?.map((field) => {
            let geometry: GeoJSON.Polygon | null = null
            if (field.boundary_coordinates && typeof field.boundary_coordinates === "object") {
              geometry = field.boundary_coordinates as GeoJSON.Polygon
            }

            return {
              id: field.id,
              name: field.name,
              geometry,
              ndvi: field.ndvi_score ?? null,
              moisture: field.moisture_index ?? null,
              yieldPotential: field.yield_potential ?? null,
              lastUpdated: field.last_snapshot_at ?? null,
              area: field.area ?? null,
            }
          }) ?? []

        setFields(mappedFields)
        setSelectedFieldId((current) => current ?? mappedFields[0]?.id ?? null)

        if (mappedFields.length === 0) {
          setSnapshots([])
        } else {
          const fieldIds = mappedFields.map((field) => field.id)
          const { data: snapshotsData } = await supabase
            .from("field_satellite_snapshots")
            .select("id, field_id, captured_at, ndvi, chlorophyll, url, provider")
            .in("field_id", fieldIds)
            .order("captured_at", { ascending: false })

          setSnapshots(snapshotsData ?? [])
        }
      } catch (error) {
        console.error("[SatellitePage] bootstrap error:", error)
      } finally {
        setLoading(false)
      }
    }

    void bootstrap()
  }, [supabase])

  const selectedField = useMemo(
    () => fields.find((field) => field.id === selectedFieldId) ?? null,
    [fields, selectedFieldId],
  )

  const selectedFieldSnapshots = useMemo(
    () => snapshots.filter((snapshot) => snapshot.field_id === selectedFieldId),
    [snapshots, selectedFieldId],
  )

  const summary = useMemo(() => {
    if (fields.length === 0) {
      return { totalFields: 0, averageHealth: 0, totalArea: "0" }
    }
    const totalFields = fields.length
    const averageHealth = Math.round(
      fields.reduce((acc, field) => acc + (field.ndvi ?? 0), 0) / totalFields * 100,
    )
    const totalAreaNum = fields.reduce((acc, field) => acc + (field.area ?? 0), 0)
    const formattedArea = totalAreaNum.toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
      maximumFractionDigits: 1,
    })

    return { totalFields, averageHealth, totalArea: formattedArea }
  }, [fields, language])

  const noFieldsState = !loading && fields.length === 0

  return (
    <div className="space-y-6 pb-16 lg:pb-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
            {t("satellite3d.title")}
          </h1>
          <p className="text-gray-400 mt-2 max-w-2xl">{t("satellite3d.subtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="glass-card border-white/10 flex items-center gap-2">
            <Download className="h-4 w-4" />
            <span>{t("satellite3d.actions.export")}</span>
          </Button>
        </div>
      </div>

      {noFieldsState && (
        <Card className="glass-card border-primary/20 p-8 text-center">
          <h2 className="text-2xl font-semibold text-white mb-2">
            {language === "ar" ? "ابدأ بتعريف حقلك" : "Start by defining your first field"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto mb-6">
            {language === "ar"
              ? "ارسم حدود الحقل على الخريطة من صفحة \"الحقول\" ثم عُد إلى هنا لرؤية صور الأقمار الصناعية ومؤشرات NDVI."
              : "Draw the field boundary on the map from the Fields page, then return here to access satellite imagery and NDVI insights."}
          </p>
          <div className="flex justify-center gap-3">
            <Button asChild>
              <a href="/dashboard/fields/new">{language === "ar" ? "إضافة حقل جديد" : "Add new field"}</a>
            </Button>
            <Button variant="outline" asChild>
              <a href="/dashboard/help/satellite">
                {language === "ar" ? "تعرف على كيفية الاستخدام" : "Learn how it works"}
              </a>
            </Button>
          </div>
        </Card>
      )}

      {!noFieldsState && (
        <>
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
              <CardContent className="space-y-4">
                <FarmAnalyticsMap
                  fields={fields}
                  selectedFieldId={selectedFieldId}
                  onFieldSelect={setSelectedFieldId}
                />

                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground border border-dashed border-primary/30 rounded-xl p-3 bg-background/60">
                  <span className="font-medium text-primary">
                    {language === "ar" ? "الألوان تمثل مؤشر NDVI" : "Colors represent NDVI"}
                  </span>
                  <span>{language === "ar" ? "أحمر = انخفاض، أخضر = ارتفاع" : "Red = stress, Green = healthy"}</span>
                  <span>
                    {language === "ar"
                      ? "اختر تاريخاً من الخط الزمني لمشاهدة التطور عبر الزمن."
                      : "Select a date from the timeline to inspect historical imagery."}
                  </span>
                </div>

                <div className="rounded-2xl border border-primary/20 bg-background/50 p-4">
                  <h3 className="text-sm font-semibold text-white mb-3">
                    {language === "ar" ? "اللقطات المتوفرة" : "Available snapshots"}
                  </h3>
                  {selectedFieldSnapshots.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      {language === "ar"
                        ? "لم يتم جلب أي صور بعد. استخدم زر \"تحديث صورة\" أو انتظر التحديث الدوري."
                        : "No snapshots yet. Use the refresh button or wait for the next scheduled capture."}
                    </p>
                  ) : (
                    <div className="flex gap-3 overflow-x-auto pb-2">
                      {selectedFieldSnapshots.map((snapshot) => (
                        <button
                          key={snapshot.id}
                          type="button"
                          className="min-w-[160px] rounded-xl border border-white/10 bg-muted/40 px-3 py-2 text-left text-xs text-white transition hover:border-primary hover:bg-primary/10"
                        >
                          <div className="font-semibold">
                            {new Date(snapshot.captured_at).toLocaleDateString(
                              language === "ar" ? "ar-EG" : "en-US",
                              { dateStyle: "medium" },
                            )}
                          </div>
                          <div className="mt-1 text-muted-foreground">
                            {language === "ar" ? "المزوّد:" : "Provider:"} {snapshot.provider ?? "EOSDA"}
                          </div>
                          <div className="mt-1 text-muted-foreground">
                            NDVI: {snapshot.ndvi?.toFixed(2) ?? "--"}
                          </div>
                          <div className="mt-1 text-muted-foreground">
                            {language === "ar" ? "الكلوروفيل:" : "Chlorophyll:"}{" "}
                            {snapshot.chlorophyll?.toFixed(2) ?? "--"}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <a href={`/api/satellite/refresh?field_id=${selectedFieldId ?? ""}`}>
                        <Activity className="h-4 w-4" />
                        {language === "ar" ? "تحديث صورة" : "Refresh snapshot"}
                      </a>
                    </Button>
                    <Button variant="outline" size="sm" className="gap-2" asChild>
                      <a href={`/dashboard/ai-assistant?field=${selectedFieldId ?? ""}`}>
                        <Eye className="h-4 w-4" />
                        {language === "ar" ? "حلّل بالذكاء الاصطناعي" : "Analyse with AI"}
                      </a>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col gap-4">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>{selectedField?.name ?? t("satellite3d.select_prompt")}</CardTitle>
                  <CardDescription>
                    {selectedField?.lastUpdated
                      ? new Date(selectedField.lastUpdated).toLocaleString(
                          language === "ar" ? "ar-EG" : "en-US",
                          { dateStyle: "medium", timeStyle: "short" },
                        )
                      : t("satellite3d.select_prompt")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {selectedField ? (
                    <div className="grid gap-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">NDVI</span>
                        <span className="font-semibold text-emerald-300">
                          {selectedField.ndvi?.toFixed(2) ?? "--"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">{t("satellite3d.moisture")}</span>
                        <span className="font-semibold text-sky-300">
                          {selectedField.moisture?.toFixed(2) ?? "--"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">{t("satellite3d.yield")}</span>
                        <span className="font-semibold text-yellow-300">
                          {selectedField.yieldPotential?.toFixed(2) ?? "--"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400">
                          {language === "ar" ? "المساحة (فدان)" : "Area (feddan)"}
                        </span>
                        <span className="font-semibold text-gray-200">
                          {selectedField.area
                            ? selectedField.area.toLocaleString(language === "ar" ? "ar-EG" : "en-US", {
                                maximumFractionDigits: 2,
                              })
                            : "--"}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">{t("satellite3d.select_prompt")}</p>
                  )}
                  <div className="flex gap-2">
                    <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center gap-2">
                      <Eye className="h-4 w-4" />
                      <span>{t("satellite3d.actions.ndvi")}</span>
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 glass-card border-white/10 flex items-center justify-center gap-2"
                    >
                      <Activity className="h-4 w-4" />
                      <span>{t("satellite3d.actions.issues")}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <div className="grid gap-3 md:grid-cols-3">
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
                    <span className="text-lg font-semibold text-white">{summary.totalArea}</span>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>{t("satellite3d.quick_actions")}</CardTitle>
              <CardDescription>
                {language === "ar"
                  ? "راجع الحقول، أحدث النتائج، وخطط المعاملات القادمة."
                  : "Review field performance, schedule interventions, and align the next actions."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Button variant="outline" className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2">
                  <Activity className="h-5 w-5" />
                  <span className="text-sm text-gray-200">{t("satellite3d.actions.ndvi")}</span>
                </Button>
                <Button variant="outline" className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2">
                  <LineChart className="h-5 w-5" />
                  <span className="text-sm text-gray-200">{t("satellite3d.actions.growth")}</span>
                </Button>
                <Button variant="outline" className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2">
                  <Droplets className="h-5 w-5" />
                  <span className="text-sm text-gray-200">{t("satellite3d.actions.issues")}</span>
                </Button>
                <Button variant="outline" className="h-24 glass-card border-white/10 flex flex-col items-center justify-center gap-2">
                  <Download className="h-5 w-5" />
                  <span className="text-sm text-gray-200">{t("satellite3d.actions.export")}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
