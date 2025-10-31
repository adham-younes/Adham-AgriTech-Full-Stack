"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useLanguage } from "@/components/dashboard/language-context"
import { CheckCircle2, AlertCircle, Loader2, RefreshCw } from "lucide-react"

interface ServiceStatus {
  status: "success" | "error"
  message: string
  durationMs?: number
}

interface HealthResponse {
  status: "healthy" | "degraded" | "error"
  mode?: "parallel" | "sequential" | "unknown"
  durationMs?: number
  timestamp: string
  message?: string
  services: {
    weather: ServiceStatus
    sensors: ServiceStatus
    copernicus: ServiceStatus
    supabase: ServiceStatus
  }
}

export default function ServicesPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<"parallel" | "sequential">("parallel")
  const [error, setError] = useState<string | null>(null)
  const { language: lang, toggleLanguage, direction } = useLanguage()

  useEffect(() => {
    checkHealth(mode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function checkHealth(selectedMode: "parallel" | "sequential") {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch(`/api/services/health?mode=${selectedMode}`)
      const data: HealthResponse = await response.json()
      setHealth(data)
      setMode(selectedMode)
    } catch (error) {
      console.error("[v0] Error checking services health:", error)
      setError(
        lang === "ar"
          ? "تعذر اختبار حالة الخدمات حالياً. حاول مرة أخرى أو تحقق من الإعدادات."
          : "We couldn't verify the services right now. Please retry or review your configuration.",
      )
    } finally {
      setLoading(false)
    }
  }

  const t = {
    ar: {
      title: "حالة الخدمات",
      subtitle: "مراقبة حالة جميع الخدمات الخارجية",
      refresh: "تحديث",
      status: "الحالة",
      message: "الرسالة",
      healthy: "سليمة",
      degraded: "متدهورة",
      error: "خطأ",
      modeLabel: "وضع الاختبار",
      modeHint: "اختر كيفية التحقق من الخدمات",
      modeNames: {
        parallel: "متزامن (متوازي)",
        sequential: "متتابع (تسلسلي)",
        unknown: "غير معروف",
      },
      latency: "المدة",
      overallDuration: "المدة الكلية",
      errorTitle: "حدث خطأ",
      retry: "إعادة المحاولة",
      weather: "خدمة الطقس",
      sensors: "شبكة الحساسات",
      copernicus: "خدمة الأقمار الصناعية",
      supabase: "قاعدة البيانات",
      lastUpdate: "آخر تحديث",
    },
    en: {
      title: "Services Status",
      subtitle: "Monitor the health and performance of all integrated services",
      refresh: "Refresh All",
      status: "Overall Status",
      message: "Message",
      healthy: "Online",
      degraded: "Limited",
      error: "Offline",
      modeLabel: "Test mode",
      modeHint: "Choose how the checks should run",
      modeNames: {
        parallel: "Parallel",
        sequential: "Sequential",
        unknown: "Unknown",
      },
      latency: "Latency",
      overallDuration: "Total duration",
      errorTitle: "Something went wrong",
      retry: "Try again",
      weather: "Weather Service",
      sensors: "Sensor Network",
      copernicus: "Satellite Service",
      supabase: "Database",
      lastUpdate: "Last Update",
    },
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "bg-green-500/20 border-green-500/50 text-green-400"
      case "error":
        return "bg-red-500/20 border-red-500/50 text-red-400"
      default:
        return "bg-yellow-500/20 border-yellow-500/50 text-yellow-400"
    }
  }

  const getStatusIcon = (status: string) => {
    if (status === "success") {
      return <CheckCircle2 className="h-5 w-5 text-green-400" />
    }
    return <AlertCircle className="h-5 w-5 text-red-400" />
  }

  return (
    <div className="space-y-6" dir={direction}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            {t[lang].title}
          </h1>
          <p className="text-gray-400 mt-2">{t[lang].subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="glass-card border-white/10 hover:border-green-500/50"
          >
            {lang === "ar" ? "EN" : "ع"}
          </Button>
          <Button
            onClick={() => checkHealth(mode)}
            disabled={loading}
            className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {t[lang].refresh}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm text-gray-400">{t[lang].modeLabel}</span>
        <div className="flex items-center gap-2">
          <Button
            variant={mode === "parallel" ? "default" : "outline"}
            size="sm"
            onClick={() => checkHealth("parallel")}
            disabled={loading && mode === "parallel"}
          >
            {t[lang].modeNames.parallel}
          </Button>
          <Button
            variant={mode === "sequential" ? "default" : "outline"}
            size="sm"
            onClick={() => checkHealth("sequential")}
            disabled={loading && mode === "sequential"}
          >
            {t[lang].modeNames.sequential}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t[lang].modeHint}</p>
      </div>

      {health && (
        <>
          <Card className="glass-card p-6 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">{t[lang].status}</p>
                <div className="flex items-center gap-2 mt-2">
                  <Badge
                    className={`${
                      health.status === "healthy"
                        ? "bg-green-500/20 border-green-500/50 text-green-400"
                        : health.status === "degraded"
                          ? "bg-yellow-500/20 border-yellow-500/50 text-yellow-400"
                          : "bg-red-500/20 border-red-500/50 text-red-400"
                    } border`}
                  >
                    {t[lang][health.status as keyof typeof t.ar]}
                  </Badge>
                  {health.mode && (
                    <Badge className="bg-white/5 border-white/20 text-xs text-gray-200">
                      {t[lang].modeNames[health.mode as "parallel" | "sequential" | "unknown"] || health.mode}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">{t[lang].lastUpdate}</p>
                <p className="text-sm font-mono text-green-400 mt-1">
                  {new Date(health.timestamp).toLocaleTimeString(lang === "ar" ? "ar-EG" : "en-US")}
                </p>
                {health.durationMs !== undefined && (
                  <p className="text-xs text-muted-foreground mt-2">
                    {t[lang].overallDuration}: <span className="font-mono text-green-300">{health.durationMs}ms</span>
                  </p>
                )}
              </div>
            </div>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            {Object.entries(health.services).map(([key, service]) => (
              <Card key={key} className={`glass-card p-6 border ${getStatusColor(service.status)}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(service.status)}
                      <h3 className="text-lg font-semibold">{t[lang][key as keyof typeof t.ar] || key}</h3>
                    </div>
                    <p className="text-sm opacity-90">{service.message}</p>
                    {service.durationMs !== undefined && (
                      <p className="mt-3 text-xs text-muted-foreground">
                        {t[lang].latency}: <span className="font-mono text-green-300">{service.durationMs}ms</span>
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {error && (
        <Alert variant="destructive" dir={direction}>
          <AlertTitle>{t[lang].errorTitle}</AlertTitle>
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => checkHealth(mode)} disabled={loading}>
              {t[lang].retry}
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-green-500" />
        </div>
      )}
    </div>
  )
}
