"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { FieldDataHubSummary, FieldSummary, IrrigationSystemSummary, SensorSnapshot } from "@/lib/hub/field-data-hub"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Plus, Loader2, Droplets, Calendar, Gauge, RefreshCcw } from "lucide-react"
import Link from "next/link"

interface SystemWithField {
  system: IrrigationSystemSummary
  field: FieldSummary
}

export default function IrrigationPage() {
  const [summary, setSummary] = useState<FieldDataHubSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [error, setError] = useState<string | null>(null)

  const loadSummary = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch("/api/field-data/summary")
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("auth")
        }
        throw new Error("request")
      }
      const data: FieldDataHubSummary = await response.json()
      setSummary(data)
    } catch (err) {
      console.error("[hub] Failed to load irrigation summary", err)
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSummary()
  }, [loadSummary])

  const systems: SystemWithField[] = useMemo(() => {
    if (!summary) return []
    return summary.fields.flatMap((field) => field.irrigation.map((system) => ({ field, system })))
  }, [summary])

  const sensors: SensorSnapshot[] = useMemo(() => {
    if (!summary) return []
    return summary.fields.flatMap((field) => field.sensors)
  }, [summary])

  const t = {
    ar: {
      title: "أنظمة الري",
      addSystem: "إضافة نظام جديد",
      noSystems: "لا توجد أنظمة ري",
      noSystemsDesc: "ابدأ بإضافة نظام ري جديد",
      field: "الحقل",
      farm: "المزرعة",
      type: "النوع",
      status: "الحالة",
      flowRate: "معدل التدفق",
      schedule: "الجدول",
      sensors: "مجسات متصلة",
      telemetry: "بيانات الاستشعار",
      refresh: "تحديث",
    },
    en: {
      title: "Irrigation Systems",
      addSystem: "Add New System",
      noSystems: "No Irrigation Systems",
      noSystemsDesc: "Start by adding a new irrigation system",
      field: "Field",
      farm: "Farm",
      type: "Type",
      status: "Status",
      flowRate: "Flow Rate",
      schedule: "Schedule",
      sensors: "Connected Sensors",
      telemetry: "Telemetry",
      refresh: "Refresh",
    },
  }

  const getStatusColor = (status: string | null | undefined) => {
    switch (status) {
      case "active":
      case "on":
        return "bg-green-500"
      case "scheduled":
        return "bg-blue-500"
      case "maintenance":
        return "bg-yellow-500"
      default:
        return "bg-gray-500"
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error === "auth") {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Please sign in to view irrigation data.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t[lang].title}</h1>
          <p className="text-sm text-muted-foreground">
            {sensors.length} {lang === "ar" ? "مستشعر" : "sensors"} | {systems.length}{" "}
            {lang === "ar" ? "نظام" : "systems"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={loadSummary}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            {t[lang].refresh}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
            {lang === "ar" ? "EN" : "ع"}
          </Button>
          <Link href="/dashboard/irrigation/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              {t[lang].addSystem}
            </Button>
          </Link>
        </div>
      </div>

      {systems.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto max-w-md space-y-4">
            <div className="mx-auto h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Droplets className="h-6 w-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">{t[lang].noSystems}</h3>
            <p className="text-muted-foreground">{t[lang].noSystemsDesc}</p>
            <Link href="/dashboard/irrigation/new">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                {t[lang].addSystem}
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {systems.map(({ system, field }) => (
            <Card key={system.id} className="p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold mb-1">{system.name || field.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {t[lang].field}: {field.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t[lang].farm}: {field.farm.name}
                  </p>
                </div>
                <Badge className={`${getStatusColor(system.status)} text-white capitalize`}>
                  {system.status || "offline"}
                </Badge>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">{t[lang].type}:</span>
                  <span className="font-medium">{system.type || field.status || "-"}</span>
                </div>

                {system.flowRate && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t[lang].flowRate}:</span>
                    <div className="flex items-center gap-1">
                      <Droplets className="h-3 w-3 text-primary" />
                      <span className="font-medium">{system.flowRate} L/min</span>
                    </div>
                  </div>
                )}

                {system.pressure && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Pressure:</span>
                    <div className="flex items-center gap-1">
                      <Gauge className="h-3 w-3 text-primary" />
                      <span className="font-medium">{system.pressure} bar</span>
                    </div>
                  </div>
                )}

                {system.schedule && (
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">{t[lang].schedule}:</span>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-primary" />
                      <span className="font-medium text-xs">{system.schedule}</span>
                    </div>
                  </div>
                )}
              </div>

              {system.sensors.length > 0 && (
                <div className="rounded-lg border border-muted p-3 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {t[lang].telemetry}
                  </p>
                  {system.sensors.map((sensor) => (
                    <div key={sensor.id} className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{sensor.label}</span>
                      <span className="font-medium">
                        {sensor.lastReading ?? "-"} {sensor.unit ?? ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <Link href={`/dashboard/irrigation/${system.id}`}>
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  Details
                </Button>
              </Link>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
