"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle2, AlertTriangle, Loader2, RefreshCw, Satellite, Cpu, Users, Layers } from "lucide-react"

interface HealthResponse {
  status: "healthy" | "degraded" | "error"
  timestamp: string
  services: Record<
    string,
    {
      status: "success" | "warning" | "error"
      message: string
      latencyMs: number
      lastIngestedAt: string
      coverage: number
    }
  >
}

const facetConfig = [
  {
    id: "data-ingestion",
    title: "Data Ingestion",
    description: "Sensor mesh, weather APIs, and satellite imagery consolidated into the Field-Data Hub",
    icon: Layers,
    services: ["sensors", "weather", "satellite"],
  },
  {
    id: "models",
    title: "Models & Intelligence",
    description: "Analytics pipeline transforming raw signals into NDVI, NDWI, irrigation, and anomaly metrics",
    icon: Cpu,
    services: ["analytics"],
  },
  {
    id: "service-layer",
    title: "Service Layer",
    description: "APIs exposing hub outputs to alerts, collaboration tools, and partner integrations",
    icon: Satellite,
    services: ["sensors", "analytics"],
  },
  {
    id: "frontend",
    title: "Frontend & UX",
    description: "Dashboards, maps, and collaboration panels powered by Field-Data Hub streams",
    icon: Users,
    services: ["weather", "analytics", "satellite"],
  },
]

export default function ServicesPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkHealth()
  }, [])

  async function checkHealth() {
    setLoading(true)
    try {
      const response = await fetch("/api/services/health")
      const data: HealthResponse = await response.json()
      setHealth(data)
    } catch (error) {
      console.error("Error checking services health:", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusStyling = (status: string) => {
    switch (status) {
      case "success":
        return {
          badge: "bg-emerald-500/20 border-emerald-500/40 text-emerald-200",
          icon: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
          label: "Operational",
        }
      case "warning":
        return {
          badge: "bg-amber-500/20 border-amber-500/40 text-amber-200",
          icon: <AlertTriangle className="h-5 w-5 text-amber-400" />,
          label: "Attention",
        }
      default:
        return {
          badge: "bg-rose-500/20 border-rose-500/40 text-rose-200",
          icon: <AlertTriangle className="h-5 w-5 text-rose-400" />,
          label: "Issue",
        }
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-4xl font-bold text-white">Field-Data Hub services</h1>
          <p className="text-sm text-muted-foreground">
            Monitor the health of ingestion pipelines, analytics engines, and collaboration surfaces that power the platform.
          </p>
        </div>
        <Button
          onClick={checkHealth}
          disabled={loading}
          className="gap-2 bg-primary/80 hover:bg-primary"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Refresh probes
        </Button>
      </div>

      {health && (
        <Card className="glass-card border-white/10 p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Overall status</p>
              <Badge
                className={`mt-2 border px-3 py-1 text-sm ${
                  health.status === "healthy"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
                    : health.status === "degraded"
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
                      : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                }`}
              >
                {health.status === "healthy" ? "Healthy" : health.status === "degraded" ? "Degraded" : "Outage"}
              </Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              Last checked {new Date(health.timestamp).toLocaleTimeString()}
            </div>
          </div>
        </Card>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      )}

      {health && (
        <div className="grid gap-6 lg:grid-cols-2">
          {facetConfig.map((facet) => (
            <Card key={facet.id} className="glass-card border-white/10 p-6">
              <div className="flex items-center gap-3">
                <facet.icon className="h-6 w-6 text-primary" />
                <div>
                  <h2 className="text-xl font-semibold text-white">{facet.title}</h2>
                  <p className="text-sm text-muted-foreground">{facet.description}</p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {facet.services.map((serviceId) => {
                  const service = health.services[serviceId]
                  if (!service) return null
                  const style = getStatusStyling(service.status)
                  return (
                    <div key={`${facet.id}-${serviceId}`} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-white">
                          {style.icon}
                          <p className="font-medium capitalize">{serviceId.replace(/-/g, " ")}</p>
                        </div>
                        <Badge className={`border ${style.badge}`}>{style.label}</Badge>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">{service.message}</p>
                      <p className="mt-1 text-xs text-muted-foreground/80">
                        {(service.latencyMs / 1000).toFixed(1)}s latency · {service.coverage}% coverage ·
                        refreshed {new Date(service.lastIngestedAt).toLocaleTimeString()}
                      </p>
                    </div>
                  )
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
