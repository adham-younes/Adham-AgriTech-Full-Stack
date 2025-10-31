"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle2, AlertCircle, Loader2, RefreshCw } from "lucide-react"
import { useAppLanguage } from "@/components/language-provider"

interface ServiceStatus {
  status: "success" | "error" | "warning"
  message: string
}

interface HealthResponse {
  status: "healthy" | "degraded" | "error"
  timestamp: string
  durationMs: number
  mode: "parallel" | "serial"
  services: {
    weather: ServiceStatus
    sensors: ServiceStatus
    copernicus: ServiceStatus
    supabase: ServiceStatus
  }
}

export default function ServicesPage() {
  const { t, language } = useAppLanguage()
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<"parallel" | "serial">("parallel")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    void checkHealth(mode)
  }, [mode])

  const getStatusColor = (status: ServiceStatus["status"]) => {
    switch (status) {
      case "success":
        return "bg-green-500/20 border-green-500/50 text-green-400"
      case "error":
        return "bg-red-500/20 border-red-500/50 text-red-400"
      default:
        return "bg-yellow-500/20 border-yellow-500/50 text-yellow-400"
    }
  }

  const getStatusIcon = (status: ServiceStatus["status"]) => {
    if (status === "success") {
      return <CheckCircle2 className="h-5 w-5 text-green-400" />
    }
    return <AlertCircle className="h-5 w-5 text-red-400" />
  }

  async function checkHealth(selectedMode: "parallel" | "serial") {
    setLoading(true)
    setErrorMessage(null)

    try {
      const response = await fetch(`/api/services/health?mode=${selectedMode}`)

      if (!response.ok) {
        throw new Error(await response.text())
      }

      const data: HealthResponse = await response.json()
      setHealth(data)
    } catch (error) {
      console.error("[services] Error checking integrations:", error)
      setErrorMessage(t("servicesErrorLoading"))
    } finally {
      setLoading(false)
    }
  }

  const serviceLabels: Record<string, string> = {
    weather: t("serviceWeather"),
    sensors: t("serviceSensors"),
    copernicus: t("serviceCopernicus"),
    supabase: t("serviceSupabase"),
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            {t("servicesStatusTitle")}
          </h1>
          <p className="text-gray-400 mt-2 max-w-2xl">{t("servicesStatusSubtitle")}</p>
        </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-1">
          {(["parallel", "serial"] as const).map((option) => (
            <Button
              key={option}
                type="button"
                variant={mode === option ? "default" : "ghost"}
                size="sm"
                className={`text-xs sm:text-sm ${mode === option ? "bg-emerald-500 text-white" : "text-emerald-300"}`}
                onClick={() => setMode(option)}
                aria-pressed={mode === option}
              >
              {option === "parallel" ? t("servicesModeParallel") : t("servicesModeSerial")}
            </Button>
          ))}
        </div>
        <Button
          onClick={() => void checkHealth(mode)}
          disabled={loading}
          className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          {t("servicesRefresh")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("servicesModeDescription")}</p>
    </div>

    {errorMessage && (
      <Card className="glass-card border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
        {errorMessage}
        </Card>
      )}

      {health && (
        <>
          <Card className="glass-card p-6 border-white/10">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-sm text-gray-400">{t("servicesOverallStatus")}</p>
                <div className="mt-2 flex items-center gap-2">
                  <Badge
                    className={`${
                      health.status === "healthy"
                        ? "bg-green-500/20 border-green-500/50 text-green-400"
                        : health.status === "degraded"
                          ? "bg-yellow-500/20 border-yellow-500/50 text-yellow-400"
                          : "bg-red-500/20 border-red-500/50 text-red-400"
                    } border`}
                  >
                    {health.status === "healthy"
                      ? t("statusHealthy")
                      : health.status === "degraded"
                        ? t("statusDegraded")
                        : t("statusError")}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                <span>
                  {t("servicesModeLabel")}: {health.mode === "parallel" ? t("servicesModeParallel") : t("servicesModeSerial")}
                </span>
                <span>
                  {t("servicesDurationLabel")}: {health.durationMs.toFixed(0)} ms
                </span>
                <span>
                  {t("servicesLastUpdate")}: {" "}
                  {new Date(health.timestamp).toLocaleTimeString(language === "ar" ? "ar-EG" : "en-US")}
                </span>
              </div>
            </div>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            {Object.entries(health.services).map(([key, service]) => (
              <Card key={key} className={`glass-card p-6 border ${getStatusColor(service.status)}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 space-y-2">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(service.status)}
                      <h3 className="text-lg font-semibold">{serviceLabels[key] ?? key}</h3>
                    </div>
                    <p className="text-sm leading-relaxed opacity-90">{service.message}</p>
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
