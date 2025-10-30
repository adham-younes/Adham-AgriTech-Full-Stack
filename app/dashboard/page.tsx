import type React from "react"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { HubMap } from "@/components/dashboard/hub-map"
import { fieldDataHub } from "@/lib/field-data/hub"
import {
  RadioTower,
  CloudSunRain,
  Satellite,
  Cpu,
  Droplets,
  AlertTriangle,
  Users,
  MessageSquarePlus,
  Activity,
} from "lucide-react"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const snapshot = fieldDataHub.getSnapshot()
  const ingestion = snapshot.ingestion
  const metrics = snapshot.metrics
  const alerts = snapshot.alerts
  const collaboration = snapshot.collaboration
  const insightSummary = snapshot.insightSummary

  const facets = [
    {
      id: "ingestion",
      title: "Data Ingestion",
      description:
        "Weather APIs, IoT sensor feeds, and satellite passes stream into the Field-Data Hub with live quality scoring.",
      icon: RadioTower,
      items: ingestion.map((source) => ({
        title: source.name,
        status: source.status,
        message: source.message,
        latency: `${(source.latencyMs / 1000).toFixed(1)}s latency`,
        coverage: `${source.coverage}% coverage`,
      })),
    },
    {
      id: "models",
      title: "Models & Intelligence",
      description:
        "NDVI/NDWI analytics, irrigation urgency modelling, and anomaly detection are refreshed each ingest cycle.",
      icon: Cpu,
      items: [
        {
          title: "Vegetation Index",
          status: insightSummary.ndviAverage > 0.6 ? "success" : "warning",
          message: `Average NDVI ${insightSummary.ndviAverage}`,
          latency: "15 min refresh",
          coverage: `${metrics.length} fields analysed`,
        },
        {
          title: "Water Balance",
          status: insightSummary.ndwiAverage > 0 ? "success" : "warning",
          message: `Average NDWI ${insightSummary.ndwiAverage}`,
          latency: "15 min refresh",
          coverage: `${insightSummary.irrigationHotspots} irrigation hotspots`,
        },
        {
          title: "Anomaly Detection",
          status: insightSummary.anomalyAlerts > 0 ? "warning" : "success",
          message: `${insightSummary.anomalyAlerts} anomaly alerts active`,
          latency: "Realtime scoring",
          coverage: "All hub-connected fields",
        },
      ],
    },
    {
      id: "service",
      title: "Service Layer",
      description:
        "Collaboration, alerting, and integrations expose hub intelligence to agronomists, field teams, and partner services.",
      icon: Activity,
      items: [
        {
          title: "Collaboration Notes",
          status: collaboration.notes.length ? "success" : "warning",
          message: `${collaboration.notes.length} expert notes in the last 24h`,
          latency: "Instant sync",
          coverage: "Agronomists & farmers",
        },
        {
          title: "Task Assignments",
          status: collaboration.tasks.some((task) => task.status !== "complete") ? "warning" : "success",
          message: `${collaboration.tasks.length} active workflow items`,
          latency: "Two-way updates",
          coverage: "Operations team",
        },
        {
          title: "Farmer Alerts",
          status: alerts.some((alert) => alert.priority === "high") ? "warning" : "success",
          message: `${alerts.length} alerts streaming to the mobile app`,
          latency: "Push notifications",
          coverage: "Connected farmers",
        },
      ],
    },
    {
      id: "frontend",
      title: "Frontend & UX",
      description:
        "The dashboard, map overlays, and collaboration panels form feedback loops that feed decisions back into the hub.",
      icon: Users,
      items: [
        {
          title: "Hub Overview",
          status: "success",
          message: "Unified view of ingestion and intelligence",
          latency: "Live",
          coverage: "Executive & agronomy teams",
        },
        {
          title: "Collaboration Studio",
          status: "success",
          message: "Image uploads, shared notes, and agronomist chat",
          latency: "Live",
          coverage: "Cross-functional teams",
        },
        {
          title: "Alert Feed",
          status: alerts.length ? "warning" : "success",
          message: alerts.length ? `${alerts.length} actionable alerts ready` : "No active alerts",
          latency: "Live",
          coverage: "All subscribed farms",
        },
      ],
    },
  ]

  return (
    <div className="space-y-8">
      <div className="glass-card rounded-3xl border border-primary/30 p-8 shadow-3d backdrop-blur">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.3em] text-primary/70">Field-Data Hub</p>
            <h2 className="mt-2 text-4xl font-bold leading-tight text-white sm:text-5xl">
              Central command for data-driven farming
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
              Streams from sensors, satellites, and weather services converge here. Models transform them into NDVI/NDWI metrics,
              irrigation insights, and anomaly alerts that flow directly into collaboration and alerting workflows.
            </p>
          </div>
          <Card className="w-full max-w-sm border-primary/40 bg-primary/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-primary">
                <MessageSquarePlus className="h-5 w-5" />
                Connected Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-primary/90">
              <p>{user?.email}</p>
              <p className="text-xs text-primary/70">
                Your workspace receives live updates whenever agronomists annotate imagery or farmers trigger field alerts.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <InsightCard title="Avg NDVI" value={insightSummary.ndviAverage.toFixed(2)} subtitle="Vegetation health" icon={<Satellite className="h-5 w-5" />} />
        <InsightCard title="Avg NDWI" value={insightSummary.ndwiAverage.toFixed(2)} subtitle="Moisture balance" icon={<Droplets className="h-5 w-5" />} />
        <InsightCard title="Irrigation Hotspots" value={insightSummary.irrigationHotspots} subtitle="Fields needing action" icon={<AlertTriangle className="h-5 w-5" />} trend="Priority" />
        <InsightCard title="Anomaly Alerts" value={insightSummary.anomalyAlerts} subtitle="High attention zones" icon={<CloudSunRain className="h-5 w-5" />} trend="Watchlist" />
      </div>

      <section className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="glass-card rounded-3xl border border-white/10 p-6 shadow-3d">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-semibold text-white">Interactive field intelligence</h3>
              <p className="text-sm text-muted-foreground">
                Toggle NDVI, NDWI, irrigation urgency, and anomaly overlays to inspect hub-processed outputs.
              </p>
            </div>
          </div>
          <div className="mt-6">
            <HubMap metrics={metrics} />
          </div>
        </div>

        <div className="space-y-4">
          <Card className="glass-card border-white/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <MessageSquarePlus className="h-5 w-5 text-primary" />
                Collaboration feed
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {collaboration.notes.slice(0, 3).map((note) => (
                <div key={note.id} className="rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white/90">
                  <p className="font-semibold text-primary/80">
                    {note.author} · {note.role}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(note.createdAt).toLocaleString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="mt-2 leading-relaxed text-sm text-white/80">{note.content}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="glass-card border-white/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                Active farmer alerts
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.slice(0, 4).map((alert) => (
                <div
                  key={alert.id}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3 text-sm text-white/90"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-white">{alert.title}</p>
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        alert.priority === "high"
                          ? "bg-red-500/20 text-red-300"
                          : alert.priority === "medium"
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-emerald-500/20 text-emerald-200"
                      }`}
                    >
                      {alert.priority}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(alert.issuedAt).toLocaleString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="mt-2 leading-relaxed text-sm text-white/80">{alert.message}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        {facets.map((facet) => (
          <Card key={facet.id} className="glass-card border-white/10">
            <CardHeader className="space-y-2">
              <CardTitle className="flex items-center gap-2 text-white">
                <facet.icon className="h-5 w-5 text-primary" />
                {facet.title}
              </CardTitle>
              <p className="text-sm text-muted-foreground">{facet.description}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              {facet.items.map((item) => (
                <div
                  key={`${facet.id}-${item.title}`}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.message}</p>
                    <p className="mt-1 text-[11px] text-muted-foreground/80">
                      {item.latency} · {item.coverage}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-1 text-xs font-medium ${
                      item.status === "success"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : item.status === "warning"
                          ? "bg-amber-500/20 text-amber-200"
                          : "bg-rose-500/20 text-rose-200"
                    }`}
                  >
                    {item.status === "success" ? "Healthy" : item.status === "warning" ? "Attention" : "Issue"}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}

function InsightCard({
  title,
  value,
  subtitle,
  icon,
  trend,
}: {
  title: string
  value: string | number
  subtitle: string
  icon: React.ReactNode
  trend?: string
}) {
  return (
    <Card className="glass-card border-white/10">
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{title}</p>
          <p className="mt-2 text-3xl font-semibold text-white">{value}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
          {trend && <p className="mt-1 text-xs text-primary/70">{trend}</p>}
        </div>
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          {icon}
        </div>
      </CardContent>
    </Card>
  )
}
