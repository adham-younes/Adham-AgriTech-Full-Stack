"use client"

import type React from "react"
import { useMemo } from "react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  Sprout,
  Leaf,
  Droplets,
  Cloud,
  BarChart3,
  MessageSquare,
  Sparkles,
  Shield,
  Zap,
  BookOpen,
  FileText,
  ArrowRight,
} from "lucide-react"
import LanguageToggle from "@/components/language-toggle"
import { knowledgeCategories } from "@/lib/knowledge-data"

// Force redeploy trigger for DNS update
export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header with language toggle */}
      <header className="sticky top-0 z-50 border-b border-primary/20 bg-background/80 backdrop-blur-xl px-4 sm:px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-3 text-primary">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-primary/20 text-primary shadow-inner">
              <Sprout className="h-5 w-5" />
            </span>
            <div className="text-left">
              <p className="text-lg font-semibold">Adham AgriTech</p>
              <p className="text-xs uppercase tracking-wide text-primary/80">Knowledge-first farming</p>
            </div>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <Link href="/knowledge" className="transition hover:text-primary">
              Knowledge Hub
            </Link>
            <Link href="/knowledge/reports" className="transition hover:text-primary">
              Report Templates
            </Link>
            <Link href="/partners" className="transition hover:text-primary">
              Partners
            </Link>
            <Link href="/dashboard" className="transition hover:text-primary">
              Workspace Login
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link
              href="/knowledge"
              className="hidden rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/10 sm:inline-flex"
            >
              Explore knowledge
            </Link>
            <LanguageToggle />
          </div>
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
            Knowledge-powered agronomy for every grower
          </h1>
          <p className="mb-3 sm:mb-4 text-xl sm:text-3xl font-bold text-primary drop-shadow-glow">
            Learn, experiment, then activate the Adham workspace
          </p>
          <p className="mx-auto mb-8 sm:mb-12 max-w-2xl text-base sm:text-lg text-gray-400 leading-relaxed">
            Dive into multilingual guides on smart farming, precision agriculture, greenhouse climate control, and satellite monitoring before connecting live telemetry. Our public knowledge hub brings AI insights and field checklists to your team without a subscription.
          </p>

          <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:justify-center">
            <Button
              asChild
              size="lg"
              className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300"
            >
              <Link href="/knowledge">
                <BookOpen className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Explore Knowledge Hub
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="text-base sm:text-lg glass-card border-primary/30 hover:border-primary/60 hover:scale-105 transition-all duration-300 bg-transparent"
            >
              <Link href="/knowledge/reports">
                <FileText className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Download Sample Reports
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="text-base sm:text-lg glass-card border border-primary/30 bg-primary/10 text-primary hover:bg-primary/20 hover:text-primary"
            >
              <Link href="/dashboard">
                <Sparkles className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                Enter Workspace
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <EducationPreview />

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/5 to-background" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="mb-12 sm:mb-16 text-center">
            <h2 className="mb-3 sm:mb-4 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              Platform Features
            </h2>
            <p className="text-base sm:text-lg text-gray-400">
              Apply what you learn in the knowledge hub inside the Adham workspace when you are ready for automation.
            </p>
          </div>
          <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              icon={<Leaf className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="Crop Monitoring"
              description="Track crop health using satellite imagery and NDVI/EVI indicators"
            />
            <FeatureCard
              icon={<Droplets className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="Smart Irrigation"
              description="Control irrigation systems and schedule watering based on soil and weather data"
            />
            <FeatureCard
              icon={<Cloud className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="Weather Forecast"
              description="Accurate 7-day weather forecasts for better agricultural activity planning"
            />
            <FeatureCard
              icon={<BarChart3 className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="Soil Analysis"
              description="Comprehensive soil analysis with smart fertilizer and irrigation recommendations"
            />
            <FeatureCard
              icon={<MessageSquare className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="AI Assistant"
              description="Smart agricultural assistant that answers your questions and provides personalized advice"
            />
            <FeatureCard
              icon={<Shield className="h-6 w-6 sm:h-8 sm:w-8" />}
              title="Agronomy Alerts"
              description="Predictive insights powered by sensors, satellite data, and AI models to prevent crop losses"
            />
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-emerald-500/10 to-primary/10" />
        <div className="mx-auto max-w-6xl relative z-10">
          <div className="grid gap-6 sm:gap-8 sm:grid-cols-3">
            <StatCard number="10,000+" label="Active Farms" />
            <StatCard number="50,000+" label="Hectares Managed" />
            <StatCard number="30%" label="Productivity Increase" />
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-12 sm:py-20 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/10 to-background" />
        <div className="mx-auto max-w-4xl text-center relative z-10">
          <div className="glass-card p-8 sm:p-12 rounded-3xl shadow-3d">
            <Zap className="h-12 w-12 sm:h-16 sm:w-16 text-primary mx-auto mb-4 sm:mb-6 drop-shadow-glow" />
            <h2 className="mb-4 sm:mb-6 text-3xl sm:text-4xl md:text-5xl font-bold bg-gradient-to-b from-white to-gray-400 bg-clip-text text-transparent">
              Learn first. Automate next.
            </h2>
            <p className="mb-6 sm:mb-8 text-base sm:text-lg text-gray-400">
              Start in the knowledge hub, practice with downloadable reports, and upgrade to the workspace when you need live data automation.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button
                asChild
                size="lg"
                className="text-base sm:text-lg shadow-3d shadow-primary/50 hover:shadow-primary/70 hover:scale-105 transition-all duration-300"
              >
                <Link href="/knowledge">
                  <BookOpen className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  Visit Knowledge Hub
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="text-base sm:text-lg glass-card border-primary/30 hover:border-primary/60 hover:scale-105 transition-all duration-300 bg-transparent"
              >
                <Link href="/dashboard">
                  <Sparkles className="mr-2 h-4 w-4 sm:h-5 sm:w-5" />
                  Activate Workspace
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-primary/20 bg-background/50 backdrop-blur-xl px-4 sm:px-6 py-6 sm:py-8">
        <div className="mx-auto max-w-6xl">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 text-xs sm:text-sm text-gray-400">
            <p>© {new Date().getFullYear()} Adham AgriTech. Empowering resilient agriculture.</p>
            <div className="flex flex-wrap items-center gap-4 text-primary">
              <Link href="/knowledge" className="hover:text-primary/80 transition-colors">
                Knowledge Hub
              </Link>
              <Link href="/knowledge/reports" className="hover:text-primary/80 transition-colors">
                Report Templates
              </Link>
              <Link href="/dashboard" className="hover:text-primary/80 transition-colors">
                Workspace Login
              </Link>
              <Link href="/partners" className="hover:text-primary/80 transition-colors">
                Our Partners
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}

function EducationPreview() {
  const spotlight = useMemo(() => knowledgeCategories.slice(0, 3), [])

  return (
    <section className="px-4 sm:px-6 py-12 sm:py-20 bg-background">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            <BookOpen className="h-4 w-4" />
            Knowledge pathways
          </span>
          <h2 className="mt-4 text-3xl font-bold sm:text-5xl">Start with our most requested guides</h2>
          <p className="mt-3 text-base text-gray-400 sm:text-lg">
            Understand smart farming foundations, precision agriculture workflows, and greenhouse climate operations in Arabic, English, and French.
          </p>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          {spotlight.map((category) => (
            <div
              key={category.slug}
              className="group rounded-3xl border border-primary/20 bg-background/70 p-6 shadow-3d transition hover:-translate-y-1 hover:border-primary/50"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-semibold text-white">{category.title}</h3>
                <span className="rounded-full border border-primary/30 px-3 py-1 text-xs uppercase tracking-wide text-primary">
                  {Object.keys(category.languages).length} languages
                </span>
              </div>
              <p className="mt-3 text-sm text-gray-400">{category.tagline}</p>
              <ul className="mt-4 space-y-2 text-xs text-gray-400">
                {category.focusAreas.slice(0, 3).map((focus) => (
                  <li key={focus} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-glow" />
                    {focus}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-3">
                <Link
                  href={`/knowledge/${category.slug}`}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-primary transition hover:text-primary/80"
                >
                  Dive into pathway
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={{ pathname: "/knowledge/reports", query: { focus: category.slug } }}
                  className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-gray-400 transition hover:text-primary"
                >
                  Preview sample reports
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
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
