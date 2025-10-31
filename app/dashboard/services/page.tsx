"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle2, AlertCircle, Loader2, RefreshCw } from "lucide-react"
import { useLanguageContext } from "@/lib/i18n/language-context"
import type { TranslationKey } from "@/lib/i18n/translations"

interface ServiceStatus {
  status: "success" | "error"
  message: string
  latencyMs?: number
}

interface HealthResponse {
  status: "healthy" | "degraded" | "error"
  timestamp: string
  executionMode: "parallel" | "sequential"
  durationMs: number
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
  const [autoRefresh, setAutoRefresh] = useState(false)
  const { language, t, toggleLanguage } = useLanguageContext()

  const serviceKeys: Record<keyof HealthResponse["services"], TranslationKey> = {
    weather: "serviceWeather",
    sensors: "serviceSensors",
    copernicus: "serviceCopernicus",
    supabase: "serviceSupabase",
  }

  const statusKeys: Record<HealthResponse["status"], TranslationKey> = {
    healthy: "healthy",
    degraded: "degraded",
    error: "error",
  }

  useEffect(() => {
    checkHealth(mode)
  }, [])

  useEffect(() => {
    if (!autoRefresh) return
    const interval = setInterval(() => checkHealth(mode), 60000)
    return () => clearInterval(interval)
  }, [autoRefresh, mode])

  async function checkHealth(selectedMode: "parallel" | "sequential" = mode) {
    setLoading(true)
    try {
      const response = await fetch(`/api/services/health?mode=${selectedMode}`)
      const data: HealthResponse = await response.json()
      setHealth(data)
    } catch (error) {
      console.error("[v0] Error checking services health:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleModeChange = (newMode: "parallel" | "sequential") => {
    setMode(newMode)
    checkHealth(newMode)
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

  const translateMessage = (message: string) => {
    if (!message) return ""
    if (message.startsWith("OpenWeather connection successful")) {
      return language === "ar" ? "اتصال OpenWeather ناجح" : message
    }
    if (message.startsWith("OpenWeather API key not configured")) {
      return language === "ar" ? "لم يتم ضبط مفتاح OpenWeather" : message
    }
    if (message.startsWith("Sensor hub API URL not configured")) {
      return language === "ar" ? "عنوان واجهة برمجة تطبيقات الحساسات غير مضبوط" : message
    }
    if (message.startsWith("Sensor hub connection failed")) {
      return language === "ar" ? "فشل الاتصال بشبكة الحساسات" : message
    }
    if (message.startsWith("Copernicus connection failed")) {
      const detail = message.split(":").slice(1).join(":").trim()
      return language === "ar" ? `فشل اتصال كوبرنيكوس: ${detail || "غير معروف"}` : message
    }
    if (message.startsWith("Copernicus connection successful")) {
      return language === "ar" ? "اتصال كوبرنيكوس ناجح" : message
    }
    if (message.startsWith("Supabase configured")) {
      return language === "ar" ? "تم إعداد Supabase" : message
    }
    return message
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            {t("servicesTitle")}
          </h1>
          <p className="text-gray-400 mt-2">{t("servicesSubtitle")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={mode === "parallel" ? "default" : "outline"}
            size="sm"
            onClick={() => handleModeChange("parallel")}
            className="gap-2"
          >
            {t("servicesModeParallel")}
          </Button>
          <Button
            variant={mode === "sequential" ? "default" : "outline"}
            size="sm"
            onClick={() => handleModeChange("sequential")}
            className="gap-2"
          >
            {t("servicesModeSequential")}
          </Button>
          <Button
            variant={autoRefresh ? "default" : "outline"}
            size="sm"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className="gap-2"
          >
            {t("servicesAutoRefresh")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLanguage}
            className="glass-card border-white/10 hover:border-green-500/50"
          >
            {language === "ar" ? "EN" : "ع"}
          </Button>
          <Button
            onClick={() => checkHealth(mode)}
            disabled={loading}
            className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {t("servicesRefresh")}
          </Button>
        </div>
      </div>

      {health && (
        <>
          <Card className="glass-card p-6 border-white/10">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-400">{t("servicesStatus")}</p>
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
                    {t(statusKeys[health.status])}
                  </Badge>
                  <Badge className="bg-primary/20 border-primary/40 text-primary">
                    {health.executionMode === "parallel"
                      ? t("executionParallel")
                      : t("executionSequential")}
                  </Badge>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-400">{t("servicesLastUpdate")}</p>
                <p className="text-sm font-mono text-green-400 mt-1">
                  {new Date(health.timestamp).toLocaleTimeString(language === "ar" ? "ar-EG" : "en-US")}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {t("servicesLatency")}: {Math.round(health.durationMs)} {t("milliseconds")}
                </p>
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
                      <h3 className="text-lg font-semibold">{t(serviceKeys[key as keyof typeof health.services])}</h3>
                    </div>
                    <p className="text-sm opacity-90">{translateMessage(service.message)}</p>
                    {service.latencyMs !== undefined && (
                      <p className="text-xs mt-2 opacity-70">
                        {t("servicesLatency")}: {Math.round(service.latencyMs)} {t("milliseconds")}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-green-500" />
        </div>
      )}
    </div>
  )
}
