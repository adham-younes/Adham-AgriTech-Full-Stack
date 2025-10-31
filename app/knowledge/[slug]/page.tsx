import { notFound } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ArrowRight, Languages, Sparkle, FileText } from "lucide-react"
import { knowledgeCategories, getKnowledgeCategory } from "@/lib/knowledge-data"

interface KnowledgePathParams {
  params: { slug: string }
}

export function generateStaticParams() {
  return knowledgeCategories.map((category) => ({ slug: category.slug }))
}

export default function KnowledgePathwayPage({ params }: KnowledgePathParams) {
  const category = getKnowledgeCategory(params.slug)

  if (!category) {
    return notFound()
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <Link href="/knowledge" className="inline-flex items-center gap-2 text-primary transition hover:text-primary/80">
          <ArrowLeft className="h-4 w-4" />
          Back to knowledge hub
        </Link>
        <Link
          href={{ pathname: "/knowledge/reports", query: { focus: category.slug } }}
          className="inline-flex items-center gap-2 rounded-full border border-primary/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-primary transition hover:border-primary hover:bg-primary/10"
        >
          <FileText className="h-4 w-4" />
          Relevant report templates
        </Link>
      </div>

      <header className="space-y-6 rounded-3xl border border-primary/20 bg-background/80 p-8 shadow-3d">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-primary">Knowledge Pathway</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-5xl">{category.title}</h1>
            <p className="mt-3 max-w-3xl text-sm text-muted-foreground sm:text-base">{category.description}</p>
          </div>
          <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/10 p-4 text-xs uppercase text-primary shadow-inner">
            <p className="font-semibold">Focus Areas</p>
            <ul className="mt-3 grid gap-2 text-muted-foreground">
              {category.focusAreas.map((focus) => (
                <li key={focus} className="rounded-full border border-primary/20 px-3 py-1 text-[0.7rem] font-medium text-foreground">
                  {focus}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2 text-primary">
            <Languages className="h-4 w-4" />
            {Object.values(category.languages)
              .map((language) => language.title)
              .join(" • ")}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 px-4 py-2 text-primary">
            <Sparkle className="h-4 w-4" />
            Strategic playbooks and field checklists
          </span>
        </div>
      </header>

      <section className="mt-10 space-y-8">
        {category.articles.map((article) => (
          <article key={article.id} className="rounded-3xl border border-primary/20 bg-background/70 p-6 shadow-3d">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-foreground sm:text-2xl">{article.title}</h2>
                <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{article.summary}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {article.keyPoints.map((point) => (
                    <span key={point} className="rounded-full border border-primary/20 px-3 py-1">
                      {point}
                    </span>
                  ))}
                </div>
              </div>
              <details className="w-full overflow-hidden rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4 sm:w-72">
                <summary className="cursor-pointer text-xs font-semibold uppercase tracking-wide text-primary">
                  Language summaries
                </summary>
                <div className="mt-3 space-y-3 text-xs text-muted-foreground">
                  {Object.entries(article.languages).map(([lang, languageContent]) => (
                    <div key={lang} className="rounded-xl border border-primary/20 bg-background/80 p-3">
                      <p className="font-semibold text-primary">{languageContent.title}</p>
                      <p className="mt-1 leading-relaxed">{languageContent.summary}</p>
                    </div>
                  ))}
                </div>
              </details>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              {Object.entries(article.languages).map(([lang, languageContent]) => (
                <div key={lang} className="rounded-2xl border border-primary/20 bg-background/60 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-primary">{languageContent.title}</p>
                  <div className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                    {languageContent.content}
                  </div>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>

      <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-primary/20 bg-primary/5 p-6 text-sm text-muted-foreground">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Continue learning</p>
          <p className="mt-1 max-w-2xl">
            Explore additional tracks or jump into our downloadable reports to apply these insights inside your agronomy organization.
          </p>
        </div>
        <Link
          href="/knowledge/reports"
          className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg transition hover:scale-105"
        >
          View report gallery
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  )
}
