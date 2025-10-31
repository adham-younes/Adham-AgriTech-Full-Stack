"use client"

import type React from "react"
import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  BrainCircuit,
  Activity,
  RadioTower,
  CloudSunRain,
  Leaf,
  Droplets,
  TrendingUp,
  Sparkles,
} from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"

const sensorNetworks = [
  {
    id: "field-alpha",
    name: "Field Alpha",
    soilMoisture: 38,
    canopyTemp: 29.4,
    nitrogen: "Adequate",
    anomalies: ["Localized water stress"],
  },
  {
    id: "field-beta",
    name: "Field Beta",
    soilMoisture: 56,
    canopyTemp: 27.1,
    nitrogen: "Low",
    anomalies: ["Nitrogen deficiency"],
  },
  {
    id: "orchard-east",
    name: "Orchard East",
    soilMoisture: 44,
    canopyTemp: 28.7,
    nitrogen: "Optimal",
    anomalies: [],
  },
]

const agronomyInsights = {
  irrigation: {
    recommendation: "Schedule a 12mm drip cycle for Field Alpha this evening to relieve water stress.",
    confidence: 92,
  },
  nutrition: {
    recommendation: "Apply 18kg/ha nitrogen top-dressing for Field Beta within 48 hours.",
    confidence: 88,
  },
  disease: {
    recommendation: "Monitor orchard canopy for fungal bloom; humidity and leaf wetness exceed 90th percentile.",
    confidence: 74,
  },
}

const ndviTrends = [
  { label: "Jan", value: 0.52 },
  { label: "Feb", value: 0.58 },
  { label: "Mar", value: 0.64 },
  { label: "Apr", value: 0.69 },
  { label: "May", value: 0.71 },
  { label: "Jun", value: 0.67 },
]

const sensorReadings = {
  moisture: [34, 36, 38, 37, 35, 39, 40],
  temperature: [28.2, 28.8, 29.1, 29.4, 29.8, 30.1, 29.5],
  conductivity: [1.2, 1.25, 1.28, 1.3, 1.35, 1.33, 1.31],
}

export default function AgronomyInsightsPage() {
  const [activeField, setActiveField] = useState(sensorNetworks[0])

  const canopyScore = useMemo(() => {
    return Math.round((activeField.soilMoisture / 60) * 100)
  }, [activeField.soilMoisture])

  return (
    <div className="space-y-8 p-6 sm:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">Agronomy Intelligence</h1>
          <p className="text-muted-foreground">
            Real-time agronomic insights powered by sensor telemetry, satellite imagery, and AI forecasting.
          </p>
        </div>
        <Button className="gap-2" variant="outline">
          <Sparkles className="h-4 w-4" />
          Generate New Insight
        </Button>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl">
                <BrainCircuit className="h-5 w-5 text-primary" />
                AI Recommendations
              </CardTitle>
              <CardDescription>
                Blended models combining ground sensors, Copernicus satellite bands, and seasonal AI forecasting.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400">
              Updated 5 minutes ago
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <InsightCard
              title="Irrigation"
              description={agronomyInsights.irrigation.recommendation}
              confidence={agronomyInsights.irrigation.confidence}
              icon={<Droplets className="h-5 w-5" />}
            />
            <InsightCard
              title="Nutrition"
              description={agronomyInsights.nutrition.recommendation}
              confidence={agronomyInsights.nutrition.confidence}
              icon={<Leaf className="h-5 w-5" />}
            />
            <InsightCard
              title="Disease Risk"
              description={agronomyInsights.disease.recommendation}
              confidence={agronomyInsights.disease.confidence}
              icon={<Activity className="h-5 w-5" />}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RadioTower className="h-5 w-5 text-primary" />
              Sensor Network
            </CardTitle>
            <CardDescription>Select a field to review telemetry status and anomalies.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              {sensorNetworks.map((field) => (
                <button
                  key={field.id}
                  onClick={() => setActiveField(field)}
                  className={cn(
                    "w-full rounded-xl border px-4 py-3 text-left transition-all",
                    activeField.id === field.id
                      ? "border-primary/60 bg-primary/10 text-primary"
                      : "border-border hover:border-primary/40 hover:bg-primary/5",
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{field.name}</span>
                    <Badge variant="outline" className="border-transparent bg-emerald-500/10 text-emerald-400">
                      {field.anomalies.length ? `${field.anomalies.length} alerts` : "Stable"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Soil moisture {field.soilMoisture}% · Canopy {field.canopyTemp.toFixed(1)}°C
                  </p>
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4">
              <p className="text-sm font-medium text-primary">Canopy health score</p>
              <p className="mt-2 text-3xl font-bold text-primary">{canopyScore}%</p>
              <p className="mt-1 text-xs text-primary/80">
                Calculated using NDVI gradients, leaf wetness, and evapotranspiration data.
              </p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudSunRain className="h-5 w-5 text-primary" />
              Weather & Vegetation Trend
            </CardTitle>
            <CardDescription>
              Weekly NDVI composite aligned with hyper-local weather observations for {activeField.name}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-end gap-4">
              {ndviTrends.map((point) => (
                <div key={point.label} className="flex-1">
                  <div
                    className="rounded-t-lg bg-gradient-to-t from-emerald-500/30 to-emerald-400"
                    style={{ height: `${point.value * 100}px` }}
                  />
                  <p className="mt-2 text-center text-xs text-muted-foreground">{point.label}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              Vegetation index baseline recalibrated using Sentinel-2 bands 8/4/3 and on-ground spectral readings.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Telemetry Streams
            </CardTitle>
            <CardDescription>Compare daily sensor summaries across moisture, canopy temperature, and EC.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="moisture" className="space-y-4">
              <TabsList className="grid grid-cols-3">
                <TabsTrigger value="moisture">Moisture</TabsTrigger>
                <TabsTrigger value="temperature">Canopy Temp</TabsTrigger>
                <TabsTrigger value="conductivity">EC</TabsTrigger>
              </TabsList>
              <TabsContent value="moisture">
                <StreamList unit="%" data={sensorReadings.moisture} />
              </TabsContent>
              <TabsContent value="temperature">
                <StreamList unit="°C" data={sensorReadings.temperature} />
              </TabsContent>
              <TabsContent value="conductivity">
                <StreamList unit="dS/m" data={sensorReadings.conductivity} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}

function InsightCard({
  title,
  description,
  confidence,
  icon,
}: {
  title: string
  description: string
  confidence: number
  icon: React.ReactNode
}) {
  return (
    <div className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card/60 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-primary">
          {icon}
          <span className="font-semibold">{title}</span>
        </div>
        <Badge variant="outline" className="border-primary/40 text-primary">
          {confidence}% confidence
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

function StreamList({ data, unit }: { data: number[]; unit: string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {data.map((value, index) => (
        <div
          key={index}
          className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm"
        >
          <span className="text-muted-foreground">Day {index + 1}</span>
          <span className="font-semibold text-primary">
            {value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  )
}
