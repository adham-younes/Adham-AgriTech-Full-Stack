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
  const [lang, setLang] = useState<"ar" | "en">("ar")

  const t = {
    ar: {
      pageTitle: "تحليلات زراعية",
      subtitle: "رؤى زراعية فورية مدعومة ببيانات المستشعرات وصور الأقمار الصناعية وتنبؤات الذكاء الاصطناعي.",
      generate: "إنشاء توصية جديدة",
      updatedAgo: "تم التحديث منذ 5 دقائق",
      aiRecs: "توصيات بالذكاء الاصطناعي",
      aiRecsDesc: "نماذج مدمجة تجمع بين المستشعرات الأرضية وشرائط الأقمار الصناعية والتنبؤات الموسمية.",
      sensorNetwork: "شبكة المستشعرات",
      sensorSelect: "اختر حقلاً لمراجعة حالة القياسات والتنبيهات.",
      alerts: (n: number) => (n === 1 ? "1 تنبيه" : `${n} تنبيهات`),
      stable: "مستقر",
      soilCanopy: (m: number, c: number) => `رطوبة التربة ${m}% · حرارة الغطاء ${c.toFixed(1)}°م`,
      canopyHealth: "درجة صحة الغطاء النباتي",
      canopyNote: "حُسبت باستخدام تدرجات NDVI ورطوبة الورق وبيانات البخر-نتح.",
      wxVeg: "الطقس واتجاه الغطاء النباتي",
      wxVegDesc: (name: string) => `مركب NDVI أسبوعي متوافق مع رصد الطقس الموضعي لحقل ${name}.`,
      vegNote: "أُعيد معايرة خط الأساس لمؤشر الغطاء باستخدام حزم Sentinel‑2 (8/4/3) وقياسات أرضية.",
      streams: "بيانات القياسات",
      streamsDesc: "قارن ملخصات المستشعرات اليومية للرطوبة وحرارة الغطاء والموصلية.",
      tabs: { moisture: "الرطوبة", temperature: "حرارة الغطاء", conductivity: "الموصلية" },
      day: (i: number) => `اليوم ${i}`,
      confidence: (p: number) => `${p}% ثقة`,
      howToTitle: "طريقة الاستخدام",
      howToSteps: [
        "اختر حقلاً من شبكة المستشعرات لعرض حالته.",
        "راجع التوصيات الذكية وحدد إجراءات الري/التغذية.",
        "استخدم التبويبات لمقارنة قراءات الرطوبة والحرارة والموصلية عبر الأيام.",
      ],
      langToggle: "EN",
    },
    en: {
      pageTitle: "Agronomy Intelligence",
      subtitle: "Real‑time agronomic insights powered by sensor telemetry, satellite imagery, and AI forecasting.",
      generate: "Generate New Insight",
      updatedAgo: "Updated 5 minutes ago",
      aiRecs: "AI Recommendations",
      aiRecsDesc: "Blended models combining ground sensors, satellite bands, and seasonal AI forecasting.",
      sensorNetwork: "Sensor Network",
      sensorSelect: "Select a field to review telemetry status and anomalies.",
      alerts: (n: number) => `${n} alerts`,
      stable: "Stable",
      soilCanopy: (m: number, c: number) => `Soil moisture ${m}% · Canopy ${c.toFixed(1)}°C`,
      canopyHealth: "Canopy health score",
      canopyNote: "Calculated using NDVI gradients, leaf wetness, and evapotranspiration data.",
      wxVeg: "Weather & Vegetation Trend",
      wxVegDesc: (name: string) => `Weekly NDVI composite aligned with hyper‑local weather observations for ${name}.`,
      vegNote: "Vegetation index baseline recalibrated using Sentinel‑2 bands 8/4/3 and ground spectral readings.",
      streams: "Telemetry Streams",
      streamsDesc: "Compare daily sensor summaries across moisture, canopy temperature, and EC.",
      tabs: { moisture: "Moisture", temperature: "Canopy Temp", conductivity: "EC" },
      day: (i: number) => `Day ${i}`,
      confidence: (p: number) => `${p}% confidence`,
      howToTitle: "How to use",
      howToSteps: [
        "Pick a field from Sensor Network to focus the view.",
        "Read AI recommendations and decide irrigation/nutrition actions.",
        "Use tabs to compare moisture, canopy temperature, and EC across days.",
      ],
      langToggle: "ع",
    },
  }

  const canopyScore = useMemo(() => Math.round((activeField.soilMoisture / 60) * 100), [activeField.soilMoisture])

  return (
    <div className="space-y-8 p-6 sm:p-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">{t[lang].pageTitle}</h1>
          <p className="text-muted-foreground">{t[lang].subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="gap-2" onClick={() => setLang(lang === "ar" ? "en" : "ar")}> 
            {t[lang].langToggle}
          </Button>
          <Button className="gap-2" variant="outline">
            <Sparkles className="h-4 w-4" />
            {t[lang].generate}
          </Button>
        </div>
      </header>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-xl">
                <BrainCircuit className="h-5 w-5 text-primary" />
                {t[lang].aiRecs}
              </CardTitle>
              <CardDescription>{t[lang].aiRecsDesc}</CardDescription>
            </div>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-400">
              {t[lang].updatedAgo}
            </Badge>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <InsightCard
              title={lang === "ar" ? "الري" : "Irrigation"}
              description={agronomyInsights.irrigation.recommendation}
              confidence={agronomyInsights.irrigation.confidence}
              confidenceLabel={t[lang].confidence(agronomyInsights.irrigation.confidence)}
              icon={<Droplets className="h-5 w-5" />}
            />
            <InsightCard
              title={lang === "ar" ? "التغذية" : "Nutrition"}
              description={agronomyInsights.nutrition.recommendation}
              confidence={agronomyInsights.nutrition.confidence}
              confidenceLabel={t[lang].confidence(agronomyInsights.nutrition.confidence)}
              icon={<Leaf className="h-5 w-5" />}
            />
            <InsightCard
              title={lang === "ar" ? "مخاطر الأمراض" : "Disease Risk"}
              description={agronomyInsights.disease.recommendation}
              confidence={agronomyInsights.disease.confidence}
              confidenceLabel={t[lang].confidence(agronomyInsights.disease.confidence)}
              icon={<Activity className="h-5 w-5" />}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RadioTower className="h-5 w-5 text-primary" />
              {t[lang].sensorNetwork}
            </CardTitle>
            <CardDescription>{t[lang].sensorSelect}</CardDescription>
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
                      {field.anomalies.length ? t[lang].alerts(field.anomalies.length) : t[lang].stable}
                    </Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t[lang].soilCanopy(field.soilMoisture, field.canopyTemp)}
                  </p>
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-primary/30 bg-primary/10 p-4">
              <p className="text-sm font-medium text-primary">{t[lang].canopyHealth}</p>
              <p className="mt-2 text-3xl font-bold text-primary">{canopyScore}%</p>
              <p className="mt-1 text-xs text-primary/80">{t[lang].canopyNote}</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CloudSunRain className="h-5 w-5 text-primary" />
              {t[lang].wxVeg}
            </CardTitle>
            <CardDescription>{t[lang].wxVegDesc(activeField.name)}</CardDescription>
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
            <p className="text-xs text-muted-foreground">{t[lang].vegNote}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              {t[lang].streams}
            </CardTitle>
            <CardDescription>{t[lang].streamsDesc}</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="moisture" className="space-y-4">
              <TabsList className="grid grid-cols-3">
                <TabsTrigger value="moisture">{t[lang].tabs.moisture}</TabsTrigger>
                <TabsTrigger value="temperature">{t[lang].tabs.temperature}</TabsTrigger>
                <TabsTrigger value="conductivity">{t[lang].tabs.conductivity}</TabsTrigger>
              </TabsList>
              <TabsContent value="moisture">
                <StreamList unit="%" data={sensorReadings.moisture} dayLabel={t[lang].day} />
              </TabsContent>
              <TabsContent value="temperature">
                <StreamList unit="°C" data={sensorReadings.temperature} dayLabel={t[lang].day} />
              </TabsContent>
              <TabsContent value="conductivity">
                <StreamList unit="dS/m" data={sensorReadings.conductivity} dayLabel={t[lang].day} />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </section>

      <section>
        <Card>
          <CardHeader>
            <CardTitle>{t[lang].howToTitle}</CardTitle>
            <CardDescription>
              {lang === "ar"
                ? "ملخص سريع لاستخدام التحليلات لاتخاذ قرارات عملية"
                : "Quick guide to use analytics for actionable decisions"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-6 text-sm text-muted-foreground">
              {t[lang].howToSteps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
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
  confidenceLabel,
  icon,
}: {
  title: string
  description: string
  confidence: number
  confidenceLabel: string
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
          {confidenceLabel}
        </Badge>
      </div>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

function StreamList({ data, unit, dayLabel }: { data: number[]; unit: string; dayLabel: (i: number) => string }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {data.map((value, index) => (
        <div
          key={index}
          className="flex items-center justify-between rounded-xl border border-border/60 bg-muted/20 px-3 py-2 text-sm"
        >
          <span className="text-muted-foreground">{dayLabel(index + 1)}</span>
          <span className="font-semibold text-primary">
            {value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  )
}
