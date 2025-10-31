import type { ComponentType } from "react"
import Link from "next/link"
import { BookOpen, Languages, ArrowRight, Sparkle, Download, Globe2 } from "lucide-react"
import { knowledgeCategories, type KnowledgeCategory } from "@/lib/knowledge-data"

const iconMap: Record<string, ComponentType<{ className?: string }>> = {
  SatelliteDish: (props) => <Globe2 {...props} />, // fallback icon mapping
  Ruler: (props) => <Sparkle {...props} />, // custom alias
  Thermometer: (props) => <Sparkle {...props} />, // fallback
  Scan: (props) => <Sparkle {...props} />, // fallback
  BarChart: (props) => <Sparkle {...props} />, // fallback
  ScanLine: (props) => <Sparkle {...props} />, // fallback
}

export default function KnowledgeIndexPage() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-12 px-4 sm:px-6">
      <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-background via-primary/10 to-background p-8 sm:p-12 shadow-3d">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.25),transparent_55%)]" />
        <div className="relative z-10 grid gap-8 sm:grid-cols-2">
          <div className="space-y-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/20 px-4 py-1 text-sm font-semibold text-primary">
              <BookOpen className="h-4 w-4" />
              Multilingual Guides
            </span>
            <h1 className="text-3xl font-bold sm:text-5xl">
              Knowledge for Smart, Sustainable Agriculture
            </h1>
            <p className="text-base text-muted-foreground sm:text-lg">
              Explore actionable research, operations playbooks, and satellite intelligence guides crafted for agronomists, greenhouse managers, and precision farming teams in Arabic, English, and French.
            </p>
            <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2">
                <Languages className="h-4 w-4 text-primary" />
                Arabic • English • French
              </span>
              <span className="flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2">
                <Sparkle className="h-4 w-4 text-primary" />
                Updated with remote sensing best practices
              </span>
              <span className="flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2">
                <Download className="h-4 w-4 text-primary" />
                Sample analytics reports
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/knowledge/reports"
                className="flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-lg transition hover:scale-105"
              >
                Download Agronomic Templates
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/dashboard"
                className="flex items-center gap-2 rounded-full border border-primary/40 px-5 py-3 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/10"
              >
                Go to Operations Workspace
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
          <div className="flex items-center justify-center">
            <div className="rounded-2xl border border-primary/20 bg-background/70 p-6 shadow-3d">
              <h2 className="mb-3 text-xl font-semibold text-primary">Knowledge Tracks</h2>
              <ul className="space-y-3 text-sm text-muted-foreground">
                {knowledgeCategories.map((category) => (
                  <li key={category.slug} className="flex items-start gap-3">
                    <span className="mt-1 h-2 w-2 rounded-full bg-primary shadow-glow" />
                    <span>
                      <span className="font-semibold text-foreground">{category.title}</span>
                      <span className="block text-xs text-muted-foreground">{category.tagline}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-8">
        <div className="space-y-3 text-center">
          <h2 className="text-2xl font-bold sm:text-4xl">Explore Knowledge Pathways</h2>
          <p className="mx-auto max-w-3xl text-muted-foreground">
            Each pathway includes multilingual primers, actionable checklists, and data-backed recommendations for smart farming teams modernizing their agronomy programs.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {knowledgeCategories.map((category) => (
            <KnowledgeCard key={category.slug} category={category} />
          ))}
        </div>
      </section>

      <section className="rounded-3xl border border-primary/20 bg-background/80 p-8 shadow-3d sm:p-12">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold sm:text-3xl">Interactive Report Gallery</h2>
            <p className="mt-3 text-muted-foreground">
              Browse agronomic report templates covering soil health diagnostics, greenhouse climate tuning, and satellite-based scouting. Use them as starting points for your own stakeholder updates.
            </p>
            <Link
              href="/knowledge/reports"
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/10"
            >
              Browse Report Templates
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-4 rounded-2xl border border-primary/20 bg-primary/5 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <BookOpen className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold">Hands-on Learning</h3>
                <p className="text-sm text-muted-foreground">
                  Every template includes methodology notes, KPIs, and localization tips for multilingual reporting.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <Languages className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold">Multilingual Ready</h3>
                <p className="text-sm text-muted-foreground">
                  Switch between Arabic, English, and French copy to align with your growers and investors.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <Download className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-semibold">Ready to Download</h3>
                <p className="text-sm text-muted-foreground">
                  CSV and PDF-ready formats ensure smooth imports into BI tools or cooperative board decks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

function KnowledgeCard({ category }: { category: KnowledgeCategory }) {
  const IconComponent = iconMap[category.icon] ?? Sparkle

  return (
    <article className="flex flex-col gap-5 rounded-3xl border border-primary/20 bg-background/70 p-6 shadow-3d transition hover:-translate-y-1 hover:border-primary/50">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-primary shadow-inner">
          <IconComponent className="h-6 w-6" />
        </span>
        <div>
          <h3 className="text-xl font-semibold text-foreground">{category.title}</h3>
          <p className="text-sm uppercase tracking-wide text-muted-foreground">{category.tagline}</p>
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{category.description}</p>
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {category.focusAreas.map((area) => (
          <span key={area} className="rounded-full border border-primary/20 px-3 py-1">
            {area}
          </span>
        ))}
      </div>
      <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
        <p className="text-xs font-semibold uppercase text-primary">Available Languages</p>
        <div className="mt-2 flex flex-wrap gap-2 text-sm text-foreground">
          {Object.entries(category.languages).map(([lang, value]) => (
            <span key={lang} className="rounded-full bg-primary/15 px-3 py-1 text-xs font-medium uppercase tracking-wide text-primary">
              {value.title}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        {category.articles.slice(0, 2).map((article) => (
          <div key={article.id} className="rounded-2xl border border-primary/20 bg-background/60 p-4">
            <p className="text-sm font-semibold text-foreground">{article.title}</p>
            <p className="mt-1 text-xs text-muted-foreground">{article.summary}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {article.keyPoints.map((point) => (
                <span key={point} className="rounded-full border border-primary/20 px-3 py-1">
                  {point}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/knowledge/${category.slug}`}
          className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:scale-105"
        >
          View full pathway
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href={{ pathname: "/knowledge/reports", query: { focus: category.slug } }}
          className="flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 text-sm font-semibold text-primary transition hover:border-primary hover:bg-primary/10"
        >
          Preview relevant templates
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  )
}
