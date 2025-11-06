"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Sprout, Droplets, Cloud, Bot, LineChart, Satellite } from "lucide-react"
import { useTranslation } from "@/lib/i18n/use-language"

export default function HomePage() {
  const { t } = useTranslation()

  const features = [
    {
      key: "crop_monitoring",
      title: t("landing.features.crop_monitoring.title"),
      desc: t("landing.features.crop_monitoring.description"),
      icon: <Sprout className="h-6 w-6 text-emerald-400" />,
    },
    {
      key: "smart_irrigation",
      title: t("landing.features.smart_irrigation.title"),
      desc: t("landing.features.smart_irrigation.description"),
      icon: <Droplets className="h-6 w-6 text-sky-400" />,
    },
    {
      key: "weather",
      title: t("landing.features.weather.title"),
      desc: t("landing.features.weather.description"),
      icon: <Cloud className="h-6 w-6 text-cyan-300" />,
    },
    {
      key: "soil",
      title: t("landing.features.soil.title"),
      desc: t("landing.features.soil.description"),
      icon: <Droplets className="h-6 w-6 text-teal-300" />,
    },
    {
      key: "assistant",
      title: t("landing.features.assistant.title"),
      desc: t("landing.features.assistant.description"),
      icon: <Bot className="h-6 w-6 text-violet-300" />,
    },
    {
      key: "insights",
      title: t("landing.features.insights.title"),
      desc: t("landing.features.insights.description"),
      icon: <LineChart className="h-6 w-6 text-amber-300" />,
    },
  ]

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="relative overflow-hidden px-6 py-20 sm:py-28">
        <div className="mx-auto max-w-5xl text-center">
          <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
            <Satellite className="h-7 w-7 text-primary" />
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-glow">
            {t("landing.hero_title")}
          </h1>
          <p className="mt-5 text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">
            {t("landing.hero_subtitle")}
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/dashboard/satellite">{t("landing.secondary_cta")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/auth/login">{t("landing.primary_cta")}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Quick Stats (Feddan & Productivity) */}
      <section className="px-6 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-bold text-primary">1,250</div>
                <div className="mt-1 text-sm text-muted-foreground">فدان مُدار</div>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-bold text-emerald-400">+18%</div>
                <div className="mt-1 text-sm text-muted-foreground">زيادة الإنتاجية</div>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-bold text-cyan-300">7</div>
                <div className="mt-1 text-sm text-muted-foreground">مؤشرات أقمار صناعية (NDVI/EVI…)</div>
              </CardContent>
            </Card>
            <Card className="glass-card">
              <CardContent className="p-6 text-center">
                <div className="text-4xl font-bold text-violet-300">24/7</div>
                <div className="mt-1 text-sm text-muted-foreground">مراقبة واستشارات ذكية</div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-12">
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <h2 className="text-3xl sm:text-4xl font-bold">
              {t("landing.features_title")}
            </h2>
            <p className="mt-2 text-muted-foreground">{t("landing.features_subtitle")}</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.key} className="glass-card">
                <CardContent className="p-6">
                  <div className="mb-3">{f.icon}</div>
                  <h3 className="text-lg font-semibold mb-1">{f.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-16">
        <div className="mx-auto max-w-4xl text-center">
          <h3 className="text-2xl sm:text-3xl font-bold">
            {t("landing.cta.title")}
          </h3>
          <p className="mt-2 text-muted-foreground">{t("landing.cta.subtitle")}</p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/auth/login">{t("landing.primary_cta")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/dashboard/satellite">{t("landing.secondary_cta")}</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/learn">محتوى تعليمي</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
