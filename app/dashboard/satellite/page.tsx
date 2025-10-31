"use client"

import type React from "react"
import { useMemo, useState } from "react"
import {
  SatelliteMap,
  SATELLITE_FIELDS,
  type SatelliteField,
} from "@/components/satellite-map"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useAppLanguage } from "@/components/language-provider"
import {
  Activity,
  AlertTriangle,
  Droplets,
  Download,
  Gauge,
  MapPin,
  RefreshCw,
  Satellite as SatelliteIcon,
} from "lucide-react"

export default function SatellitePage() {
  const { t, language } = useAppLanguage()
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(SATELLITE_FIELDS[0]?.id ?? null)

  const selectedField = useMemo(() => {
    return SATELLITE_FIELDS.find((field) => field.id === selectedFieldId) ?? null
  }, [selectedFieldId])

  const totalFields = SATELLITE_FIELDS.length
  const averageHealth = Math.round(
    SATELLITE_FIELDS.reduce((total, field) => total + field.health, 0) / Math.max(totalFields, 1),
  )
  const irrigationAlerts = SATELLITE_FIELDS.filter((field) => field.irrigationNeeded).length
  const averageMoisture = Math.round(
    (SATELLITE_FIELDS.reduce((total, field) => total + field.analysis.moisture, 0) / Math.max(totalFields, 1)) * 100,
  )

  const handleFieldSelect = (field: SatelliteField | null) => {
    setSelectedFieldId(field?.id ?? null)
  }

  const handleRefresh = () => {
    window.location.reload()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            {t("satellitePageTitle")}
          </h1>
          <p className="text-gray-400 mt-2 max-w-2xl">{t("satellitePageSubtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleRefresh}>
            <RefreshCw className="h-4 w-4" />
            {t("satelliteRefresh")}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            {t("satelliteExport")}
          </Button>
        </div>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <SatelliteIcon className="h-5 w-5 text-primary" />
            {t("satelliteLiveViewTitle")}
          </CardTitle>
          <CardDescription>{t("satelliteLiveViewDescription")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {t("satellite3dInstruction")} {" "}
            {t("satelliteSelectField")}
          </p>
          <SatelliteMap
            height="540px"
            selectedFieldId={selectedFieldId}
            onFieldSelect={handleFieldSelect}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryTile
          label={t("satelliteTotalFields")}
          value={totalFields}
          icon={<MapPin className="h-5 w-5 text-primary" />}
        />
        <SummaryTile
          label={t("satelliteAverageHealth")}
          value={`${averageHealth}%`}
          icon={<Activity className="h-5 w-5 text-emerald-400" />}
        />
        <SummaryTile
          label={t("satelliteIrrigationAlerts")}
          value={irrigationAlerts}
          icon={<AlertTriangle className="h-5 w-5 text-amber-400" />}
          emphasis={irrigationAlerts > 0}
        />
        <SummaryTile
          label={t("satelliteMoistureLabel")}
          value={`${averageMoisture}%`}
          icon={<Droplets className="h-5 w-5 text-sky-400" />}
        />
      </div>

      <Card className="glass-card border-primary/20 shadow-3d">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-primary" />
            {t("satelliteFieldOverview")}
          </CardTitle>
          <CardDescription>
            {selectedField
              ? `${selectedField.name[language]} • ${new Date(selectedField.lastUpdated).toLocaleString(
                  language === "ar" ? "ar-EG" : "en-US",
                  { hour12: false },
                )}`
              : t("satelliteNoFieldSelected")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {selectedField ? (
            <>
              <div className="flex flex-wrap items-center gap-3">
                <Badge variant="outline" className="rounded-full border-primary/30 text-primary">
                  {selectedField.crop[language]}
                </Badge>
                <Badge variant="outline" className="rounded-full border-white/20 text-white">
                  {t("satelliteAreaLabel")} : {selectedField.areaHectares.toFixed(1)} {language === "ar" ? "هكتار" : "ha"}
                </Badge>
                <Badge variant="outline" className="rounded-full border-white/20 text-white">
                  {t("satelliteHealthLabel")}: {selectedField.health}%
                </Badge>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <MetricBar label={t("satelliteNDVILabel")} value={selectedField.analysis.ndvi} />
                <MetricBar label={t("satelliteMoistureLabel")} value={selectedField.analysis.moisture} />
                <MetricBar label={t("satelliteYieldPotentialLabel")} value={selectedField.analysis.yieldPotential} />
                <MetricBar label={t("satelliteSoilHealthLabel")} value={selectedField.analysis.soilHealth} />
              </div>

              <div className="space-y-3">
                <div>
                  <p className="text-sm font-semibold mb-2">{t("satelliteRecommendedActionLabel")}</p>
                  <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-sm leading-relaxed">
                    {selectedField.recommendedAction[language]}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-semibold mb-2">{t("satelliteAlertsLabel")}</p>
                  {selectedField.alerts.length > 0 ? (
                    <ul className="space-y-2">
                      {selectedField.alerts.map((alert, index) => (
                        <li key={index} className="rounded-lg border border-amber-400/40 bg-amber-500/10 p-3 text-sm">
                          {alert[language]}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">{t("satelliteNoAlerts")}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Badge variant="outline" className="rounded-full border-white/20 text-xs">
                    {t("satelliteLastUpdated")} : {" "}
                    {new Date(selectedField.lastUpdated).toLocaleString(
                      language === "ar" ? "ar-EG" : "en-US",
                      { hour12: false },
                    )}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:text-destructive"
                    onClick={() => setSelectedFieldId(null)}
                  >
                    {t("satelliteClearSelection")}
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("satelliteNoFieldSelected")}</p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

function SummaryTile({
  label,
  value,
  icon,
  emphasis,
}: {
  label: string
  value: string | number
  icon: React.ReactNode
  emphasis?: boolean
}) {
  return (
    <Card
      className={`glass-card border-primary/20 shadow-3d transition-all duration-300 ${
        emphasis ? "ring-2 ring-amber-400/60" : ""
      }`}
    >
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-2xl font-semibold text-white mt-2">{value}</p>
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-inner">
          {icon}
        </div>
      </CardContent>
    </Card>
  )
}

function MetricBar({ label, value }: { label: string; value: number }) {
  const percent = Math.round(Math.min(Math.max(value, 0), 1) * 100)

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-semibold">{percent}%</span>
      </div>
      <div className="h-2 rounded-full bg-white/10">
        <div className="h-2 rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
