"use client"

import type React from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Bug,
  ThermometerSun,
  Droplets,
  Wind,
  AlertTriangle,
  BellRing,
  Radar,
  BarChart3,
  Calendar,
} from "lucide-react"

const HOTSPOTS = [
  {
    name: "Delta - Kafr El Sheikh",
    risk: "High",
    pest: "Fall armyworm",
    trigger: "Humidity above 70% for 3 days",
    action: "Deploy pheromone traps and scout nightly",
  },
  {
    name: "Upper Egypt - Minya",
    risk: "Medium",
    pest: "Red palm weevil",
    trigger: "Average temperature 28°C and stagnant irrigation",
    action: "Schedule trunk injection treatment in 48 hours",
  },
]

export default function PestMonitoringPage() {
  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl border border-lime-500/20 bg-black/60 p-6 shadow-3d">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-500/30 bg-lime-500/10 px-4 py-1 text-sm text-lime-200">
              <Bug className="h-4 w-4" />
              Early Warning Network
            </div>
            <h1 className="text-3xl font-bold text-white">Pest Intelligence</h1>
            <p className="max-w-2xl text-sm text-lime-100/80 leading-relaxed">
              Adham AgriTech fuses satellite vegetation indices, hyperlocal weather, and entomological models to forecast pest outbreaks before they strike. Automate alerts, collaborate with advisors, and protect yields sustainably.
            </p>
            <div className="flex flex-wrap gap-2">
              {["NDVI change detection", "Humidity & heat thresholds", "Lifecycle stage tracking"].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-lime-500/30 bg-lime-500/10 px-3 py-1 text-xs text-lime-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-lime-500/30 bg-gradient-to-br from-lime-900/70 via-black to-lime-600/40 p-4 text-lime-100">
            <div className="flex flex-col items-center justify-center gap-1 py-2">
              <Radar className="h-6 w-6 text-lime-300" />
              <span className="text-xs uppercase tracking-wide text-lime-200/70">Sensors synced</span>
              <span className="text-lg font-semibold">42</span>
            </div>
            <div className="flex flex-col items-center justify-center gap-1 py-2">
              <BellRing className="h-6 w-6 text-lime-300" />
              <span className="text-xs uppercase tracking-wide text-lime-200/70">Alerts this week</span>
              <span className="text-lg font-semibold">12</span>
            </div>
            <div className="col-span-2 text-center text-xs text-lime-200/70">
              Synced with OpenWeather, Copernicus NDWI, and Adham agronomists.
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Card className="glass-card border border-lime-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <BarChart3 className="h-5 w-5 text-lime-300" />
              Climate drivers
            </CardTitle>
            <CardDescription className="text-lime-100/70">
              Automated risk scoring blends microclimate, soil moisture, and canopy health.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <MetricCard
              icon={<ThermometerSun className="h-5 w-5" />}
              label="Temperature anomaly"
              value="+3.1°C"
              detail="Above seasonal average"
            />
            <MetricCard
              icon={<Droplets className="h-5 w-5" />}
              label="Leaf wetness"
              value="18 hrs"
              detail="Favors fungal spores"
            />
            <MetricCard
              icon={<Wind className="h-5 w-5" />}
              label="Wind corridor"
              value="NE 22 km/h"
              detail="Potential pest migration"
            />
            <MetricCard
              icon={<Calendar className="h-5 w-5" />}
              label="Lifecycle stage"
              value="Larvae peak"
              detail="Intervention critical"
            />
          </CardContent>
        </Card>

        <Card className="glass-card border border-lime-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <AlertTriangle className="h-5 w-5 text-lime-300" />
              Active hotspots
            </CardTitle>
            <CardDescription className="text-lime-100/70">
              Deploy scouts and share updates with agronomists in the collaboration hub.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {HOTSPOTS.map((hotspot) => (
              <div key={hotspot.name} className="rounded-2xl border border-lime-500/30 bg-black/50 p-4 shadow-inner">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-white">{hotspot.name}</h3>
                    <p className="text-xs text-lime-100/70">{hotspot.pest}</p>
                  </div>
                  <Badge
                    className={
                      hotspot.risk === "High"
                        ? "bg-red-500/20 text-red-200 border-red-500/40"
                        : "bg-yellow-500/20 text-yellow-200 border-yellow-500/40"
                    }
                  >
                    {hotspot.risk}
                  </Badge>
                </div>
                <dl className="mt-3 space-y-1 text-xs text-lime-100/80">
                  <div>
                    <dt className="font-semibold uppercase tracking-wide">Trigger</dt>
                    <dd>{hotspot.trigger}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold uppercase tracking-wide">Recommended action</dt>
                    <dd>{hotspot.action}</dd>
                  </div>
                </dl>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border border-lime-500/20">
        <CardHeader>
          <CardTitle className="text-white">Automation playbook</CardTitle>
          <CardDescription className="text-lime-100/70">
            Sample workflow that teams can activate from the irrigation and notification modules.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          {[
            {
              step: "1",
              title: "Monitor",
              description: "Subscribe fields to humidity and NDVI watchers via the sensor hub.",
            },
            {
              step: "2",
              title: "Predict",
              description: "Run Adham pest lifecycle model nightly; generate bilingual advisories.",
            },
            {
              step: "3",
              title: "Alert",
              description: "Send SMS & WhatsApp notifications when risk surpasses agreed thresholds.",
            },
            {
              step: "4",
              title: "Act",
              description: "Trigger irrigation adjustments or spray tasks and sync to the reports module.",
            },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-lime-500/30 bg-black/50 p-5 text-sm text-lime-100/80">
              <span className="text-xs font-semibold uppercase tracking-wide text-lime-300/80">Step {item.step}</span>
              <h3 className="mt-2 text-base font-semibold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed">{item.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  detail,
}: {
  icon: React.ReactNode
  label: string
  value: string
  detail: string
}) {
  return (
    <div className="rounded-2xl border border-lime-500/30 bg-black/50 p-5 text-lime-100/85 shadow-inner">
      <div className="flex items-center gap-2 text-lime-300">{icon}<span className="text-sm font-semibold">{label}</span></div>
      <p className="mt-2 text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-lime-200/70">{detail}</p>
    </div>
  )
}
