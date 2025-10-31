"use client"

import { useMemo, useState } from "react"
import { SatelliteMap } from "@/components/satellite-map"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Satellite,
  Activity,
  TrendingUp,
  AlertTriangle,
  Download,
  RefreshCw,
  Eye,
  Droplets,
  Leaf,
  Gauge
} from "lucide-react"
import { farmFields, type FarmField } from "@/lib/data/farm-fields"
import { useLanguageContext } from "@/lib/i18n/language-context"

const statusStyles: Record<FarmField["status"], string> = {
  excellent: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
  good: "bg-amber-500/20 text-amber-300 border-amber-500/40",
  attention: "bg-red-500/20 text-red-300 border-red-500/40",
}

const getStatusLabel = (status: FarmField["status"], language: "ar" | "en") => {
  if (status === "excellent") {
    return language === "ar" ? "مستقر" : "Stable"
  }
  if (status === "good") {
    return language === "ar" ? "تحت المتابعة" : "Monitor"
  }
  return language === "ar" ? "بحاجة لإجراء" : "Action Needed"
}

export default function SatellitePage() {
  const { language, t } = useLanguageContext()
  const [selectedField, setSelectedField] = useState<FarmField>(farmFields[0])

  const metrics = useMemo(
    () => [
      {
        key: "ndvi",
        label: t("ndviLabel"),
        value: Math.round(selectedField.ndvi * 100),
        icon: <Leaf className="h-5 w-5 text-emerald-400" />,
      },
      {
        key: "moisture",
        label: t("moistureLevel"),
        value: Math.round(selectedField.moisture * 100),
        icon: <Droplets className="h-5 w-5 text-cyan-400" />,
      },
      {
        key: "organic",
        label: t("organicMatter"),
        value: selectedField.organicMatter,
        icon: <Gauge className="h-5 w-5 text-purple-400" />,
      },
    ],
    [selectedField, t],
  )

  const handleFieldSelect = (field: FarmField) => {
    setSelectedField(field)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            {t("satelliteMonitoring")}
          </h1>
          <p className="text-gray-400 mt-2">{t("satelliteMonitoringSubtitle")}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            {t("refreshData")}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            {t("exportData")}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Satellite className="h-5 w-5 text-primary" />
              {t("liveSatelliteView")}
            </CardTitle>
            <CardDescription>{t("liveSatelliteDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <SatelliteMap
              height="620px"
              selectedFieldId={selectedField.id}
              onFieldSelect={handleFieldSelect}
            />
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>{selectedField.name[language]}</CardTitle>
              <CardDescription>{selectedField.crop[language]}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className={statusStyles[selectedField.status]}>
                  {getStatusLabel(selectedField.status, language)}
                </Badge>
                <Badge variant="outline" className="border-primary/40 text-primary">
                  {t("areaHectares")}: {selectedField.areaHectares.toFixed(1)}
                </Badge>
                <Badge variant="outline" className="border-white/20 text-white/80">
                  {t("lastUpdate")}: {new Date(selectedField.lastUpdate).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US")}
                </Badge>
              </div>

              <div className="space-y-4">
                {metrics.map((metric) => (
                  <div key={metric.key} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2 text-gray-300">
                        {metric.icon}
                        <span>{metric.label}</span>
                      </div>
                      <span className="font-medium text-white">
                        {metric.key === "organic" ? `${metric.value.toFixed(1)}%` : `${metric.value}%`}
                      </span>
                    </div>
                    {metric.key !== "organic" && <Progress value={metric.value} className="h-2" />}
                  </div>
                ))}
              </div>

              <div className="rounded-lg border border-white/10 p-4 space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">pH</span>
                  <span className="font-semibold text-white">{selectedField.soilPh.toFixed(1)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">{t("yieldPotential")}</span>
                  <span className="font-semibold text-white">{selectedField.yieldPotential.toFixed(1)} t/ha</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">{t("vegetationTrend")}</span>
                  <span className={`font-semibold ${selectedField.vegetationTrend >= 0 ? "text-emerald-400" : "text-amber-400"}`}>
                    {(selectedField.vegetationTrend >= 0 ? "+" : "") + (selectedField.vegetationTrend * 100).toFixed(1)}%
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Activity className="h-5 w-5 text-emerald-400" />
                {t("sensorsOverview")}
              </CardTitle>
              <CardDescription>{t("issueDetection")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedField.sensors.map((sensor) => (
                <div key={sensor.id} className="flex items-center justify-between rounded-lg border border-white/10 p-3">
                  <div>
                    <p className="text-sm font-medium text-white">{sensor.name[language]}</p>
                    {sensor.unit ? (
                      <p className="text-xs text-gray-400">{sensor.metric} {sensor.unit}</p>
                    ) : (
                      <p className="text-xs text-gray-500">{language === "ar" ? "لا توجد بيانات" : "No data"}</p>
                    )}
                  </div>
                  <Badge
                    className={sensor.status === "online" ? "bg-emerald-500/20 text-emerald-300" : "bg-red-500/20 text-red-300"}
                  >
                    {sensor.status === "online" ? t("sensorOnline") : t("sensorOffline")}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                {t("anomalies")}
              </CardTitle>
              <CardDescription>{t("issueDetection")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedField.insights.map((insight) => (
                <div
                  key={insight.id}
                  className="rounded-lg border border-white/10 bg-white/5 p-3 text-sm leading-relaxed text-gray-200"
                >
                  {insight.description[language]}
                </div>
              ))}
              {selectedField.insights.length === 0 && (
                <p className="text-sm text-gray-400 text-center py-4">{language === "ar" ? "لا توجد ملاحظات" : "No insights"}</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{t("quickActions")}</CardTitle>
          <CardDescription>{t("liveSatelliteDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button variant="outline" className="h-20 flex-col gap-2">
              <Activity className="h-6 w-6" />
              <span className="text-xs">{t("ndviAnalysis")}</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2">
              <TrendingUp className="h-6 w-6" />
              <span className="text-xs">{t("growthTracking")}</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2">
              <AlertTriangle className="h-6 w-6" />
              <span className="text-xs">{t("issueDetection")}</span>
            </Button>
            <Button variant="outline" className="h-20 flex-col gap-2">
              <Eye className="h-6 w-6" />
              <span className="text-xs">{t("viewAnalysis")}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}