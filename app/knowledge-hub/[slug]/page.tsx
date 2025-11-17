import Image from "next/image"
import { notFound } from "next/navigation"
import Link from "next/link"

import { getArticleBySlug, getAllArticlesMetadata } from "@/lib/content/articles"

interface KnowledgeHubArticlePageProps {
  params: { slug: string }
}

export async function generateStaticParams() {
  return getAllArticlesMetadata().map((article) => ({ slug: article.slug }))
}

export default async function KnowledgeHubArticlePage({ params }: KnowledgeHubArticlePageProps) {
  const article = await getArticleBySlug(params.slug)
  if (!article) {
    notFound()
  }

  const { frontmatter, content } = article

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 space-y-6">
      <div className="space-y-2">
        <p className="text-xs uppercase tracking-[0.3em] text-primary/80">{frontmatter.category}</p>
        <h1 className="text-4xl font-bold text-white">{frontmatter.title}</h1>
        <p className="text-sm text-muted-foreground">{frontmatter.summary}</p>
      </div>
      <div className="relative h-60 w-full overflow-hidden rounded-3xl">
        <Image src={frontmatter.coverImage} alt={frontmatter.title} fill className="object-cover" />
      </div>
      <div className="prose prose-invert prose-headings:text-white">
        {content}
      </div>
      <Link href="/knowledge-hub" className="text-primary hover:underline">
        ← العودة إلى ثورة الزراعة الرقمية / Back to the Digital Agriculture Revolution
      </Link>
    </article>
  )
}
