"use client"

import { useEffect, useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Activity, Droplets, Leaf, LineChart, Download, Eye } from "lucide-react"
import { FarmAnalyticsMap } from "@/components/maps/farm-analytics-map"
import { useTranslation } from "@/lib/i18n/use-language"
import { createBrowserClient } from "@supabase/ssr"

export default function SatellitePage() {
  const { t, language } = useTranslation()
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [fields, setFields] = useState<any[]>([])

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    loadFields()
  }, [])

  async function loadFields() {
    try {
      const { data, error } = await supabase
        .from('fields')
        .select('id, name, crop_type, area, farms(name, latitude, longitude)')

      if (error) throw error
      const rows = data || []

      // Enrich with latest NDVI
      const enriched = await Promise.all(rows.map(async (row: any) => {
        let ndvi = null
        let lastUpdated = null
        try {
          const { data: mon } = await supabase
            .from('crop_monitoring')
            .select('ndvi_value, monitoring_date')
            .eq('field_id', row.id)
            .order('monitoring_date', { ascending: false })
            .limit(1)
            .maybeSingle()
          ndvi = mon?.ndvi_value ?? null
          lastUpdated = mon?.monitoring_date ?? null
        } catch {}
        return {
          id: row.id,
          name: row.name,
          crop: row.crop_type,
          area: row.area,
          ndvi,
          yieldPotential: ndvi != null ? Math.round(Math.max(0, Math.min(1, Number(ndvi))) * 100) : null,
          health: ndvi != null ? Math.max(0, Math.min(1, Number(ndvi))) : 0.6,
          lastUpdated,
        }
      }))

      setFields(enriched)
      if (enriched.length > 0) setSelectedFieldId(enriched[0].id)
    } catch (err) {
      console.error('[SatellitePage] Failed to load fields', err)
    }
  }

  const selectedField = useMemo(
    () => fields.find((field) => field.id === selectedFieldId) ?? fields[0],
    [selectedFieldId, fields],
  )

  const summary = useMemo(() => {
    if (fields.length === 0) {
      return { totalFields: 0, averageHealth: 0, totalArea: "0" }
    }
    const totalFields = fields.length
    const averageHealth = Math.round(
      fields.reduce((acc, field) => acc + (field.health ?? 0) * 100, 0) / totalFields,
    )
    const totalArea = fields
      .reduce((acc, field) => acc + (Number(field.area) || 0), 0)
      .toLocaleString(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1 })

    return { totalFields, averageHealth, totalArea }
  }, [language, fields])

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
          <Button variant="outline" className="glass-card border-white/10 flex items-center gap-2">
            <Download className="h-4 w-4" />
            <span>{t("satellite3d.actions.export")}</span>
          </Button>
        </div>
      </div>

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
            <FarmAnalyticsMap selectedFieldId={selectedField?.id} onFieldSelect={setSelectedFieldId} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>{selectedField?.name ?? t("satellite3d.select_prompt")}</CardTitle>
              <CardDescription>{selectedField ? selectedField.crop : t("satellite3d.select_prompt")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {selectedField ? (
                <div className="grid gap-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">NDVI</span>
                    <span className="font-semibold text-emerald-300">
                      {selectedField.ndvi != null ? Number(selectedField.ndvi).toFixed(2) : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.moisture")}</span>
                    <span className="font-semibold text-sky-300">—</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.yield")}</span>
                    <span className="font-semibold text-yellow-300">
                      {selectedField.yieldPotential != null ? selectedField.yieldPotential : '—'}%
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.last_updated")}</span>
                    <span className="font-medium text-gray-200">
                      {selectedField.lastUpdated ? new Date(selectedField.lastUpdated).toLocaleString(language === "ar" ? "ar-EG" : "en-US") : '—'}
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
                <span className="text-lg font-semibold text-white">{summary.totalArea} ha</span>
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
    </div>
  )
}

