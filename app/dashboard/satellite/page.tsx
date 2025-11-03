"use client"

import dynamic from "next/dynamic"
import { useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Activity, Droplets, Leaf, LineChart, Download, Eye } from "lucide-react"
import { demoFields } from "@/lib/maps/demo-fields"
import { useTranslation } from "@/lib/i18n/use-language"

const FarmAnalyticsMap = dynamic(
  () => import("@/components/maps/farm-analytics-map").then((mod) => mod.FarmAnalyticsMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[520px] w-full items-center justify-center rounded-3xl border border-white/10 bg-muted/40 text-sm text-muted-foreground">
        Loading interactive map...
      </div>
    ),
  },
)

export default function SatellitePage() {
  const { t, language } = useTranslation()
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(demoFields[0]?.id ?? null)

  const selectedField = useMemo(
    () => demoFields.find((field) => field.id === selectedFieldId) ?? demoFields[0],
    [selectedFieldId],
  )

  const summary = useMemo(() => {
    if (demoFields.length === 0) {
      return { totalFields: 0, averageHealth: 0, totalArea: "0" }
    }
    const totalFields = demoFields.length
    const averageHealth = Math.round(
      demoFields.reduce((acc, field) => acc + field.health * 100, 0) / totalFields,
    )
    const totalArea = demoFields
      .reduce((acc, field) => acc + field.area, 0)
      .toLocaleString(language === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 1 })

    return { totalFields, averageHealth, totalArea }
  }, [language])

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
                    <span className="font-semibold text-emerald-300">{selectedField.ndvi.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.moisture")}</span>
                    <span className="font-semibold text-sky-300">{selectedField.moisture}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.yield")}</span>
                    <span className="font-semibold text-yellow-300">{selectedField.yieldPotential}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-400">{t("satellite3d.last_updated")}</span>
                    <span className="font-medium text-gray-200">
                      {new Date(selectedField.lastUpdated).toLocaleString(language === "ar" ? "ar-EG" : "en-US")}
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

