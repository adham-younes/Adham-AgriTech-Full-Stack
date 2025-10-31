import Link from "next/link"
import { Download, FileSpreadsheet, Layers, Globe2, ArrowLeft } from "lucide-react"

const reports = [
  {
    slug: "soil-health",
    title: "Soil Health Diagnostic",
    description:
      "Evaluate soil chemistry, structure, and biological activity with remediation actions aligned to precision zones.",
    format: "CSV + Methodology PDF",
    focus: "precision-agriculture",
    kpis: ["Organic matter trends", "CEC vs. nutrient balance", "Variable-rate lime plan"],
    download: "/reports/soil-health-template.csv",
    actions: [
      "Map lab data to management zones",
      "Blend with NDVI indices for targeted scouting",
      "Publish nutrient application schedule",
    ],
  },
  {
    slug: "greenhouse-climate",
    title: "Greenhouse Climate Optimization",
    description: "Dial-in climate recipes and energy budgets for greenhouse operations across phenological stages.",
    format: "Interactive Worksheet",
    focus: "greenhouse-operations",
    kpis: ["VPD compliance", "Energy cost per kg", "Fertigation uniformity"],
    download: "/reports/greenhouse-climate-template.csv",
    actions: [
      "Compare climate setpoints with observed telemetry",
      "Trigger alerts for out-of-range climate parameters",
      "Synchronize with labor planning milestones",
    ],
  },
  {
    slug: "satellite-scouting",
    title: "Satellite Scouting Brief",
    description:
      "Summarize satellite-derived anomalies, overlay field notes, and propose corrective actions for field teams.",
    format: "CSV + Narrative Outline",
    focus: "satellite-monitoring",
    kpis: ["NDVI deviation", "SAR moisture variance", "Resolved anomalies"],
    download: "/reports/satellite-scouting-template.csv",
    actions: [
      "Prioritize fields by severity index",
      "Assign agronomists with geofenced tasks",
      "Close the loop with dashboard insights",
    ],
  },
]

export default function KnowledgeReportsPage({ searchParams }: { searchParams?: { focus?: string } }) {
  const focus = searchParams?.focus

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 text-sm text-muted-foreground">
        <Link href="/knowledge" className="inline-flex items-center gap-2 text-primary transition hover:text-primary/80">
          <ArrowLeft className="h-4 w-4" />
          Back to knowledge hub
        </Link>
        <p className="rounded-full border border-primary/20 px-4 py-2 text-xs uppercase tracking-wide text-primary">
          Downloadable Templates & Interactive Workbooks
        </p>
      </div>

      <header className="rounded-3xl border border-primary/20 bg-background/80 p-8 shadow-3d">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-primary">Report Gallery</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Agronomic Reporting Templates</h1>
            <p className="mt-4 text-sm text-muted-foreground sm:text-base">
              Download starter templates to test Adham AgriTech analytics before connecting live farm data. Each file includes guidance notes in Arabic, English, and French to accelerate collaboration with growers and advisors.
            </p>
          </div>
          <div className="space-y-4 rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-6">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <FileSpreadsheet className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Editable data tables</p>
                <p className="text-xs text-muted-foreground">Map your telemetry into pre-built KPI dashboards.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <Layers className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Spatial overlays</p>
                <p className="text-xs text-muted-foreground">Blend shapefiles, NDVI, and soil layers for precision insights.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-lg">
                <Globe2 className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-semibold">Localization-ready</p>
                <p className="text-xs text-muted-foreground">Instructions translated for Arabic, English, and French teams.</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <section className="mt-10 grid gap-6 sm:grid-cols-2">
        {reports.map((report) => {
          const isHighlighted = focus && focus === report.focus

          return (
            <article
              key={report.slug}
              className={`flex h-full flex-col justify-between rounded-3xl border bg-background/70 p-6 shadow-3d transition hover:-translate-y-1 ${
                isHighlighted ? "border-primary/60 ring-2 ring-primary/50" : "border-primary/20"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-foreground">{report.title}</h2>
                  <span className="rounded-full border border-primary/20 px-3 py-1 text-xs uppercase tracking-wide text-primary">
                    {report.format}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{report.description}</p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {report.kpis.map((kpi) => (
                    <span key={kpi} className="rounded-full border border-primary/20 px-3 py-1">
                      {kpi}
                    </span>
                  ))}
                </div>
                <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">How to activate</p>
                  <ul className="mt-2 space-y-2 text-xs text-muted-foreground">
                    {report.actions.map((action) => (
                      <li key={action} className="flex items-start gap-2">
                        <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary shadow-glow" />
                        <span>{action}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Focus area: {report.focus.replace("-", " ")}</span>
                <a
                  href={report.download}
                  download
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:scale-105"
                >
                  <Download className="h-4 w-4" />
                  Download template
                </a>
              </div>
            </article>
          )
        })}
      </section>

      <div className="mt-12 rounded-3xl border border-primary/20 bg-primary/10 p-6 text-sm text-muted-foreground">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Need advanced analytics?</p>
        <p className="mt-1">
          Use these templates to evaluate workflow fit. When your team is ready to connect live telemetry, activate the dashboard workspace for automation, alerts, and predictive modeling.
        </p>
      </div>
    </div>
  )
}
