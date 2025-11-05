"use client"

import type React from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Sprout, Leaf, Droplets, Cloud, BarChart3, MessageSquare, Sparkles, Shield, Zap } from "lucide-react"
import LanguageToggle from "@/components/language-toggle"
import { useTranslation } from "@/lib/i18n/use-language"

// Force redeploy trigger for DNS update
export default function HomePage() {
  const { t, language } = useTranslation()

  const formatNumber = (value: number) =>
    new Intl.NumberFormat(language === "ar" ? "ar-EG" : "en-US").format(value)

  const features = [
    {
      icon: <Leaf className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.crop_monitoring.title"),
      description: t("landing.features.crop_monitoring.description"),
    },
    {
      icon: <Droplets className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.smart_irrigation.title"),
      description: t("landing.features.smart_irrigation.description"),
    },
    {
      icon: <Cloud className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.weather.title"),
      description: t("landing.features.weather.description"),
    },
    {
      icon: <BarChart3 className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.soil.title"),
      description: t("landing.features.soil.description"),
    },
    {
      icon: <MessageSquare className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.assistant.title"),
      description: t("landing.features.assistant.description"),
    },
    {
      icon: <Shield className="h-6 w-6 sm:h-8 sm:w-8" />,
      title: t("landing.features.insights.title"),
      description: t("landing.features.insights.description"),
    },
  ]

  const stats = [
    { number: `${formatNumber(10000)}+`, label: t("landing.stats.active_farms") },
    { number: `${formatNumber(50000)}+`, label: t("landing.stats.managed_hectares") },
    { number: `${formatNumber(30)}%`, label: t("landing.stats.productivity_increase") },
  ]

  const educationTopics =
    language === "ar"
      ? [
          {
            title: "الزراعة الدقيقة",
            description:
              "كيفية استخدام أجهزة الاستشعار والتحليلات المكانية لتحسين توزيع المياه والأسمدة بدقة عالية على مستوى النبات الواحد.",
          },
          {
            title: "البيوت المحمية الذكية",
            description:
              "أفضل الممارسات لإدارة البيوت المحمية عبر الأتمتة والتحكم في المناخ والإضاءة الاصطناعية (GrowLights) وتحسين جودة المحاصيل.",
          },
          {
            title: "تحليل صور الأقمار الصناعية",
            description:
              "فهم كيفية التقاط الأقمار الصناعية للبيانات الطيفية وتحويلها إلى مؤشرات مثل NDVI لمتابعة صحة النباتات والاحتياجات الغذائية.",
          },
          {
            title: "تشخيص الأمراض ونقص المغذيات",
            description:
              "مقدمة عن تدريب نماذج الرؤية الحاسوبية للتعرف على الأمراض والآفات ونقص العناصر الغذائية من خلال صور الأوراق والتربة.",
          },
        ]
      : [
          {
            title: "Precision Agriculture",
            description:
              "Leverage on-field sensors and spatial analytics to fine-tune water and fertilizer delivery for every single plant.",
          },
          {
            title: "Smart Greenhouse Operations",
            description:
              "Automate climate control, ventilation, and grow light schedules to boost greenhouse yields and product quality.",
          },
          {
            title: "Satellite Image Intelligence",
            description:
              "Understand how satellites capture spectral bands that translate into vegetation indices like NDVI for crop health tracking.",
          },
          {
            title: "Diagnosing Crop Stress",
            description:
              "Train computer vision models to detect diseases, pests, and nutrient deficiencies directly from leaf and soil imagery.",
          },
        ]

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header with language toggle */}
      <header className="sticky top-0 z-50 border-b border-primary/20 bg-background/80 backdrop-blur-xl px-4 sm:px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="text-xl sm:text-2xl font-bold text-primary">{t("branding.name")}</div>
          <LanguageToggle />
        </div>
      </header>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 sm:px-6 py-12 sm:py-20">
        {/* Animated background grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0a4d0a_1px,transparent_1px),linear-gradient(to_bottom,#0a4d0a_1px,transparent_1px)] bg-[size:2rem_2rem] sm:bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,#000_70%,transparent_110%)]" />

        {/* Glowing orbs */}
        <div className="absolute top-1/4 left-1/4 h-48 w-48 sm:h-96 sm:w-96 rounded-full bg-primary/20 blur-[80px] sm:blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 h-48 w-48 sm:h-96 sm:w-96 rounded-full bg-emerald-500/20 blur-[80px] sm:blur-[120px] animate-pulse delay-1000" />

        <div className="relative z-10 mx-auto max-w-5xl text-center">
          <div className="mb-6 sm:mb-8 flex justify-center">
            <div className="glass-card flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-3xl shadow-3d shadow-primary/50 hover:shadow-primary/70 transition-all duration-300 hover:scale-110">
              <Sprout className="h-8 w-8 sm:h-12 sm:w-12 text-primary drop-shadow-glow" />
            </div>
          </div>

          <h1 className="mb-4 sm:mb-6 text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight bg-gradient-to-b from-white via-white to-white/60 bg-clip-text text-transparent drop-shadow-2xl">
            {t("branding.name")}
          </h1>
          <p className="mb-3 sm:mb-4 text-xl sm:text-3xl font-bold text-primary drop-shadow-glow">
            {t("landing.hero_title")}
          </p>
          <p className="mx-auto mb-8 sm:mb-12 max-w-2xl text-base sm:text-lg text-gray-400 leading-relaxed">
            {t("landing.hero_subtitle")}
          </p>

          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:justify-center">
            <Button
              asChild
              size="lg"
              className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              <Link href="/dashboard">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                {t("landing.primary_cta")}
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="text-base sm:text-lg glass-card border-primary/30 hover:border-primary/60 hover:scale-105 transition-all duration-300 bg-transparent flex items-center gap-2"
            >
              <Link href="/dashboard/satellite">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                {t("landing.secondary_cta")}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="mb-12 sm:mb-16 text-center">
            <h2 className="mb-3 sm:mb-4 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              {t("landing.features_title")}
            </h2>
            <p className="text-base sm:text-lg text-gray-400">{t("landing.features_subtitle")}</p>
          </div>
          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <FeatureCard key={feature.title} icon={feature.icon} title={feature.title} description={feature.description} />
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-emerald-500/10 to-primary/10" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="grid gap-6 sm:gap-8 sm:grid-cols-3">
            {stats.map((stat) => (
              <StatCard key={stat.label} number={stat.number} label={stat.label} />
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/15 to-background" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="mb-10 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              {language === "ar" ? "مركز المعرفة الزراعية الذكية" : "Smart Agriculture Knowledge Hub"}
            </h2>
            <p className="mt-3 text-base sm:text-lg text-gray-400">
              {language === "ar"
                ? "مواد تعليمية موجزة لدعم المزارعين والفرق التقنية في الانتقال إلى الزراعة الرقمية المتقدمة."
                : "Bite-sized lessons to help growers and technical teams adopt advanced digital farming practices."}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {educationTopics.map((topic) => (
              <article
                key={topic.title}
                className="glass-card rounded-3xl border border-primary/20 p-6 text-start shadow-3d hover:shadow-3d-lg transition-all duration-300"
              >
                <h3 className="text-xl font-semibold text-white mb-3">{topic.title}</h3>
                <p className="text-sm sm:text-base text-gray-300 leading-relaxed">{topic.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/10 to-background" />
        <div className="mx-auto max-w-4xl text-center relative z-10">
          <div className="glass-card p-8 sm:p-12 rounded-3xl shadow-3d">
            <Zap className="h-12 w-12 sm:h-16 sm:w-16 text-primary mx-auto mb-4 sm:mb-6 drop-shadow-glow" />
            <h2 className="mb-4 sm:mb-6 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              {t("landing.cta.title")}
            </h2>
            <p className="mb-6 sm:mb-8 text-base sm:text-lg text-gray-400">
              {t("landing.cta.subtitle")}
            </p>
            <Button
              asChild
              size="lg"
              className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300 flex items-center gap-2"
            >
              <Link href="/dashboard">
                <Sparkles className="h-4 w-4 sm:h-5 sm:w-5" />
                {t("landing.cta.button")}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-primary/20 bg-background/50 backdrop-blur-xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <p className="text-xs sm:text-sm text-gray-400">© 2025 {t("branding.name")}. {t("landing.footer.rights")}</p>
            <Link href="/partners" className="text-xs sm:text-sm text-primary hover:text-primary/80 transition-colors">
              {t("landing.footer.partners")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="group glass-card rounded-2xl p-4 sm:p-6 shadow-3d hover:shadow-3d-lg transition-all duration-300 hover:scale-105 hover:border-primary/50">
      <div className="mb-3 sm:mb-4 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-inner transition-all duration-300 group-hover:bg-primary group-hover:text-black group-hover:shadow-glow">
        {icon}
      </div>
      <h3 className="mb-2 text-lg sm:text-xl font-semibold text-white">{title}</h3>
      <p className="text-sm sm:text-base text-gray-400 leading-relaxed">{description}</p>
    </div>
  )
}

function StatCard({ number, label }: { number: string; label: string }) {
  return (
    <div className="glass-card rounded-2xl p-6 sm:p-8 text-center shadow-3d hover:shadow-3d-lg transition-all duration-300 hover:scale-105">
      <p className="text-3xl sm:text-5xl font-bold text-primary drop-shadow-glow mb-2">{number}</p>
      <p className="text-sm sm:text-base text-gray-400">{label}</p>
    </div>
  )
}
