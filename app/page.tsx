"use client"

import Image from "next/image"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Sprout, Leaf, Droplets, Cloud, BarChart3, MessageSquare, Sparkles, Shield, Zap } from "lucide-react"
import { useTranslation } from "@/lib/i18n/use-language"

export default function HomePage() {
  const { t, language } = useTranslation()
  const isArabic = language === 'ar'

  const heroStats = [
    {
      label: isArabic ? "حقول نشطة" : "Active fields",
      value: "2,430",
      delta: isArabic ? "+18% هذا الشهر" : "+18% this month",
    },
    {
      label: isArabic ? "آخر صورة قمر صناعي" : "Latest satellite capture",
      value: isArabic ? "قبل 3 ساعات" : "3h ago",
      delta: "EOSDA",
    },
    {
      label: isArabic ? "تنبيهات الطقس" : "Weather alerts",
      value: "4",
      delta: isArabic ? "وادي النطرون / المنيا" : "Wadi El-Natrun · Minya",
    },
  ]

  const liveMetrics = [
    {
      title: isArabic ? "NDVI المباشر" : "Live NDVI",
      value: "0.72",
      trend: isArabic ? "+0.05 خلال أسبوع" : "+0.05 weekly",
      description: isArabic
        ? "مراقبة 35 حقل ذكي مع متوسط صحة نباتية عالي."
        : "Tracking 35 smart fields with above-average vegetation health.",
      image: "/education/satellite.jpg",
    },
    {
      title: isArabic ? "استهلاك المياه" : "Water usage",
      value: "-14%",
      trend: isArabic ? "توفير هذا الموسم" : "Savings this season",
      description: isArabic
        ? "تحليل 12 شبكة ري بالتنقيط مع توصيات ضخ ذكية."
        : "Analyzing 12 drip networks with smart pumping guidance.",
      image: "/education/greenhouse.jpg",
    },
    {
      title: isArabic ? "كشف الآفات" : "Pest scouting",
      value: "9 حالات",
      trend: isArabic ? "تم احتواؤها" : "Resolved",
      description: isArabic
        ? "صور درون عالية الدقة تربط الحالات بمركز المعرفة تلقائيًا."
        : "High-res drone captures linked to the knowledge hub automatically.",
      image: "/education/precision.jpg",
    },
  ]

  const stories = [
    {
      title: isArabic ? "مزرعة النيل في رشيد" : "Nile Farm - Rashid",
      impact: isArabic ? "+27% إنتاج قمحي" : "+27% wheat yield",
      summary: isArabic
        ? "دمج خرائط NDVI مع توصيات الري قلّل استهلاك المياه 18% ورفع الإنتاجية."
        : "Combining NDVI layers with irrigation playbooks cut water use by 18% while boosting yield.",
      quote: isArabic
        ? '"نرى الإجهاد قبل حدوثه بأيام، ونرسل فرقنا فورًا."'
        : '"We see stress days before it hits and mobilize crews instantly."',
      author: isArabic ? "- م. أحمد، مدير المزرعة" : "- Eng. Ahmed, Farm Director",
      image: "/assets/images/real_photos/precision-harvest.jpg",
    },
    {
      title: isArabic ? "واحة الحساسات" : "Sensor Oasis",
      impact: isArabic ? "-32% مياه" : "-32% water",
      summary: isArabic
        ? "الحساسات المتصلة والمساعد الذكي خفّضا الهدر وحددا مواعيد الري."
        : "Connected probes plus the AI assistant trimmed waste and locked irrigation timing.",
      quote: isArabic
        ? '"المساعد يقترح مقالات عند كل توصية، فيسهُل تدريب الفريق."'
        : '"Assistant links articles with each recommendation, so the crew learns fast."',
      author: isArabic ? "- سارة، مهندسة زراعية" : "- Sara, Agronomist",
      image: "/assets/images/real_photos/soil-sensor.jpg",
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-black">
      {/* Hero */}
      <section className="relative flex min-h-[80vh] items-center justify-center overflow-hidden px-4 sm:px-6 py-12 sm:py-20">
        <Image
          src="/assets/images/real_photos/smart-farming-technology.jpg"
          alt="Smart farming hero"
          fill
          priority
          className="object-cover opacity-30"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/80 via-black/60 to-black" />

        <div className="relative z-10 mx-auto max-w-5xl text-center space-y-8">
          <div className="mb-6 sm:mb-8 flex justify-center">
            <div className="glass-card flex h-16 w-16 sm:h-24 sm:w-24 items-center justify-center rounded-3xl shadow-3d shadow-primary/50 hover:shadow-primary/70 transition-all duration-300 hover:scale-110">
              <Sprout className="h-8 w-8 sm:h-12 sm:w-12 text-primary drop-shadow-glow" />
            </div>
          </div>
          <h1 className="mb-4 sm:mb-6 text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold tracking-tight bg-gradient-to-b from-white via-white to-white/60 bg-clip-text text-transparent drop-shadow-2xl">
            {t('branding.name')}
          </h1>
          <p className="mb-3 sm:mb-4 text-xl sm:text-3xl font-bold text-primary drop-shadow-glow">{t('branding.tagline')}</p>
          <p className="mx-auto mb-8 sm:mb-12 max-w-2xl text-base sm:text-lg text-gray-400 leading-relaxed">
            {t('landing.hero_subtitle')}
          </p>
          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:justify-center">
            <Button asChild size="lg" className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300">
              <Link href="/dashboard">
                <Sparkles className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                {t('landing.primary_cta')}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-base sm:text-lg glass-card border-primary/30 hover:border-primary/60 hover:scale-105 transition-all duration-300 bg-transparent">
              <Link href="/dashboard/satellite">{t('landing.secondary_cta')}</Link>
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {heroStats.map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left">
                <p className="text-xs uppercase tracking-wide text-white/60">{stat.label}</p>
                <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
                <p className="text-xs text-emerald-300 mt-1">{stat.delta}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live metrics */}
      <section className="px-4 sm:px-6 py-12 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-3xl font-bold text-white">
                {isArabic ? "مؤشرات لحظية" : "Live Farm Intelligence"}
              </h2>
              <p className="text-sm text-muted-foreground">
                {isArabic
                  ? "ربط الأقمار الصناعية والحساسات والمساعد الذكي في لوحة واحدة."
                  : "Tie satellites, sensors, and the AI assistant into one glance."}
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/satellite">{isArabic ? "فتح لوحة التحكم" : "Open dashboard"}</Link>
            </Button>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {liveMetrics.map((metric) => (
              <div key={metric.title} className="glass-card rounded-3xl overflow-hidden border border-white/10">
                <div className="relative h-40 w-full">
                  <Image
                    src={metric.image}
                    alt={metric.title}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40" />
                  <div className="absolute bottom-3 left-3">
                    <p className="text-sm text-white/70">{metric.trend}</p>
                    <p className="text-3xl font-bold text-white">{metric.value}</p>
                  </div>
                </div>
                <div className="p-5 space-y-2">
                  <h3 className="text-lg font-semibold text-white">{metric.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{metric.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-primary/5 to-black" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="mb-12 sm:mb-16 text-center">
            <h2 className="mb-3 sm:mb-4 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">{t('landing.features_title')}</h2>
            <p className="text-base sm:text-lg text-gray-400">{t('landing.features_subtitle')}</p>
          </div>
          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard icon={<Leaf className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.crop_monitoring.title')} description={t('landing.features.crop_monitoring.description')} />
            <FeatureCard icon={<Droplets className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.smart_irrigation.title')} description={t('landing.features.smart_irrigation.description')} />
            <FeatureCard icon={<Cloud className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.weather.title')} description={t('landing.features.weather.description')} />
            <FeatureCard icon={<BarChart3 className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.soil.title')} description={t('landing.features.soil.description')} />
            <FeatureCard icon={<MessageSquare className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.assistant.title')} description={t('landing.features.assistant.description')} />
            <FeatureCard icon={<Shield className="h-6 w-6 sm:h-8 sm:w-8" />} title={t('landing.features.security.title')} description={t('landing.features.security.description')} />
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="px-4 sm:px-6 py-12 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-emerald-500/10 to-primary/10" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="grid gap-6 sm:gap-8 sm:grid-cols-3">
            <StatCard number="10,000+" label={t('landing.stats.active_farms')} />
            <StatCard number="50,000+" label={t('landing.stats.managed_hectares')} />
            <StatCard number="30%" label={t('landing.stats.productivity_increase')} />
          </div>
        </div>
      </section>

      {/* Success stories */}
      <section className="px-4 sm:px-6 py-12 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs uppercase tracking-[0.2em] text-primary/80">{isArabic ? "قصص حقيقية" : "Field-proven"}</p>
            <h2 className="text-3xl font-bold text-white">
              {isArabic ? "أثر ملموس في المزارع" : "Impact across every hectare"}
            </h2>
            <p className="text-muted-foreground text-sm">
              {isArabic
                ? "من خلال صور الأقمار الصناعية، تنبيهات الطقس، والمساعد الذكي"
                : "Powered by satellite imagery, weather intelligence, and AI guidance."}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2">
            {stories.map((story) => (
              <div key={story.title} className="glass-card rounded-3xl overflow-hidden">
                <div className="relative h-48 w-full">
                  <Image src={story.image} alt={story.title} fill className="object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30" />
                  <div className="absolute bottom-4 left-4">
                    <p className="text-xs text-white/70">{story.impact}</p>
                    <h3 className="text-xl font-semibold text-white">{story.title}</h3>
                  </div>
                </div>
                <div className="p-5 space-y-3">
                  <p className="text-sm text-muted-foreground leading-relaxed">{story.summary}</p>
                  <blockquote className="text-sm italic text-white/80 border-s border-primary/40 ps-3">
                    {story.quote}
                    <span className="block text-xs text-primary mt-1">{story.author}</span>
                  </blockquote>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video spotlight */}
      <section className="px-4 sm:px-6 py-12 sm:py-20">
        <div className="glass-card mx-auto max-w-6xl rounded-3xl border border-white/10 overflow-hidden">
          <div className="grid md:grid-cols-2">
            <div className="relative h-64 md:h-full">
              <video
                className="h-full w-full object-cover"
                autoPlay
                loop
                muted
                playsInline
                poster="/assets/images/real_photos/greenhouse-lights.png"
              >
                <source src="/assets/images/real_photos/greenhouse-insights.mp4" type="video/mp4" />
              </video>
              <div className="absolute top-4 left-4 rounded-full bg-black/70 px-3 py-1 text-xs text-white/80">
                {isArabic ? "مقتطف تدريبي" : "Training Highlight"}
              </div>
            </div>
            <div className="p-6 space-y-4">
              <h3 className="text-2xl font-semibold text-white">
                {isArabic ? "كيف نقرأ خرائط NDVI" : "How we read NDVI maps"}
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isArabic
                  ? "مقتطف من مركز المعرفة يشرح خطوات مقارنة لقطات الأقمار الصناعية مع قراءات الحساسات لتحديد مناطق الإجهاد، مع توصيات عملية داخل لوحة التحكم."
                  : "A knowledge hub snippet showing how satellite captures sync with sensor data to flag stress zones, complete with actionable playbooks inside the dashboard."}
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">NDVI</span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">EOSDA</span>
                <span className="rounded-full bg-primary/10 px-3 py-1 text-primary">IoT</span>
              </div>
              <Button asChild>
                <Link href="/knowledge-hub">{isArabic ? "شاهد المزيد" : "Watch more"}</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Educational Content (replaces partners) */}
      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-primary/10 to-black" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="mb-8 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">{t('education.title')}</h2>
            <p className="mt-2 text-gray-400">{t('education.subtitle')}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <EduCard
              title={t('education.cards.satellite.title')}
              accent="from-cyan-400/60 via-sky-500/30 to-slate-900/40"
              body={t('education.cards.satellite.body')}
              imageSrc="/education/satellite.jpg"
              imageAlt="Global satellite view illustrating agricultural regions and terrain patterns."
            />
            <EduCard
              title={t('education.cards.greenhouse.title')}
              accent="from-purple-400/60 via-fuchsia-500/30 to-indigo-900/40"
              body={t('education.cards.greenhouse.body')}
              imageSrc="/education/greenhouse.jpg"
              imageAlt="Smart greenhouse interior with illuminated rows of crops under grow-lights."
            />
            <EduCard
              title={t('education.cards.revolutionary.title')}
              accent="from-emerald-400/60 via-emerald-500/30 to-emerald-900/40"
              body={t('education.cards.revolutionary.body')}
              imageSrc="/education/precision.jpg"
              imageAlt="Top-down capture of precision-farmed plots with sensors and drone support."
            />
          </div>
          <div className="mt-8 text-center">
            <Button asChild variant="outline">
              <Link href="/learn">{t('education.more_link')}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-black via-primary/10 to-black" />
        <div className="mx-auto max-w-4xl text-center relative z-10">
          <div className="glass-card p-8 sm:p-12 rounded-3xl shadow-3d">
            <Zap className="h-12 w-12 sm:h-16 sm:w-16 text-primary mx-auto mb-4 sm:mb-6 drop-shadow-glow" />
            <h2 className="mb-4 sm:mb-6 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">Ready to Improve Your Farm's Productivity?</h2>
            <p className="mb-6 sm:mb-8 text-base sm:text-lg text-gray-400">Join thousands of farmers using Adham AgriTech to manage their farms</p>
            <Button asChild size="lg" className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300">
              <Link href="/dashboard">
                <Sparkles className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                {t('landing.cta.button')}
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-primary/20 bg-black/50 backdrop-blur-xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <p className="text-xs sm:text-sm text-gray-400">© 2025 Adham AgriTech. {isArabic ? 'جميع الحقوق محفوظة.' : 'All rights reserved.'}</p>
            <Link href="/learn" className="text-xs sm:text-sm text-primary hover:text-primary/80 transition-colors">{isArabic ? 'المركز التعليمي' : 'Educational Center'}</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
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

function EduCard({
  title,
  accent,
  body,
  imageSrc,
  imageAlt,
}: {
  title: string
  accent: string
  body: string
  imageSrc: string
  imageAlt: string
}) {
  return (
    <div className="glass-card rounded-2xl overflow-hidden shadow-3d hover:shadow-3d-lg transition">
      <div className="relative h-44 w-full">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          sizes="(min-width: 1280px) 360px, (min-width: 768px) 50vw, 100vw"
          className="object-cover"
          priority={false}
        />
        <div className={`absolute inset-0 bg-gradient-to-br ${accent} mix-blend-multiply`} />
        <div className="absolute inset-0 bg-black/35" />
      </div>
      <div className="p-5">
        <h3 className="text-lg font-semibold mb-1 text-white">{title}</h3>
        <p className="text-sm text-gray-300 leading-relaxed">{body}</p>
      </div>
    </div>
  )
}
