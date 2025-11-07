"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BookOpen, Filter, Search, Video } from "lucide-react"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ArticleMetadata } from "@/lib/content/articles"
import { useTranslation } from "@/lib/i18n/use-language"

interface KnowledgeHubClientProps {
  articles: ArticleMetadata[]
}

const categories = [
  { key: "all", ar: "الكل", en: "All" },
  { key: "ndvi", ar: "NDVI", en: "NDVI" },
  { key: "irrigation", ar: "الري", en: "Irrigation" },
  { key: "pests", ar: "الآفات", en: "Pests" },
]

export function KnowledgeHubClient({ articles }: KnowledgeHubClientProps) {
  const { language } = useTranslation()
  const isArabic = language === "ar"
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")

  const filtered = useMemo(() => {
    return articles.filter((article) => {
      const matchesCategory = category === "all" ? true : article.category === category
      const haystack = `${article.title} ${article.summary} ${article.tags?.join(" ")}`.toLowerCase()
      return matchesCategory && haystack.includes(query.trim().toLowerCase())
    })
  }, [articles, category, query])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold">{isArabic ? "مركز المعرفة" : "Knowledge Hub"}</h1>
          <p className="text-sm text-muted-foreground">
            {isArabic
              ? "مقالات وفيديوهات لتطبيق الزراعة الذكية عملياً"
              : "Articles and videos that turn precision agriculture into action."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-2">
            <Video className="h-4 w-4" />
            {isArabic ? "فيديوهات" : "Videos"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <Button
              key={cat.key}
              variant={category === cat.key ? "default" : "ghost"}
              size="sm"
              onClick={() => setCategory(cat.key)}
            >
              {isArabic ? cat.ar : cat.en}
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={isArabic ? "ابحث عن مقال" : "Search articles"}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="max-w-sm"
          />
          <Button variant="outline" size="sm" className="gap-2">
            <Filter className="h-4 w-4" />
            {isArabic ? "تصفية" : "Filter"}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {filtered.map((article) => (
          <Link key={article.slug} href={`/knowledge-hub/${article.slug}`}>
            <Card className="p-5 hover:border-primary transition-colors cursor-pointer h-full flex flex-col">
              <div className="mb-3 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-primary" />
                <div>
                  <h3 className="text-lg font-semibold">{article.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {isArabic ? `المستوى: ${article.level}` : `Level: ${article.level}`}
                  </p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground flex-1">{article.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs text-primary">
                {article.tags?.slice(0, 3).map((tag) => (
                  <span key={tag} className="rounded-full bg-primary/10 px-3 py-1">
                    {tag}
                  </span>
                ))}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  )
}
