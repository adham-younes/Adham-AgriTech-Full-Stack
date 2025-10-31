"use client"

import * as React from "react"
import Link from "next/link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { Language } from "@/lib/i18n/use-language"
import { ArrowUpRight } from "lucide-react"

export interface BilingualText {
  en: string
  ar: string
}

export interface TopicCardHighlight {
  id: string
  text: BilingualText
}

export interface TopicCardSource {
  label: BilingualText
  url: string
}

export interface TopicCardAction {
  href: string
  label: BilingualText
  download?: boolean
}

export interface TopicCardProps {
  lang: Language
  icon?: React.ReactNode
  tone?: "primary" | "emerald" | "amber"
  category?: BilingualText
  title: BilingualText
  description: BilingualText
  highlights?: TopicCardHighlight[]
  source?: TopicCardSource
  action?: TopicCardAction
  className?: string
}

const toneStyles: Record<NonNullable<TopicCardProps["tone"]>, string> = {
  primary: "from-primary/20 to-primary/5 border-primary/30",
  emerald: "from-emerald-500/20 to-emerald-500/5 border-emerald-400/30",
  amber: "from-amber-500/20 to-amber-500/5 border-amber-400/30",
}

export function TopicCard({
  lang,
  icon,
  tone = "primary",
  category,
  title,
  description,
  highlights,
  source,
  action,
  className,
}: TopicCardProps) {
  const primaryText = lang === "ar" ? description.ar : description.en
  const secondaryText = lang === "ar" ? description.en : description.ar
  const showHighlights = Boolean(highlights?.length)

  return (
    <Card
      className={cn(
        "relative overflow-hidden border transition-all duration-300 hover:shadow-3d-lg",
        "glass-card bg-gradient-to-br",
        toneStyles[tone],
        className,
      )}
    >
      <CardHeader className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {icon && (
              <div className="flex size-11 items-center justify-center rounded-xl bg-black/40 text-primary shadow-inner">
                {icon}
              </div>
            )}
            <div className="flex flex-col">
              <CardTitle className="text-lg font-semibold text-white">
                <span className="block">{title.en}</span>
                <span className="block text-sm text-white/80">{title.ar}</span>
              </CardTitle>
              {category && (
                <Badge className="mt-2 w-fit text-[11px] uppercase tracking-wide">
                  {lang === "ar" ? category.ar : category.en}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-gray-200">
        <p className="leading-relaxed" dir={lang === "ar" ? "rtl" : "ltr"}>
          {primaryText}
        </p>
        <p className="text-xs text-gray-400" dir={lang === "ar" ? "ltr" : "rtl"}>
          {secondaryText}
        </p>
        {showHighlights && (
          <ul className={cn("space-y-2 text-sm", lang === "ar" ? "pr-4" : "pl-4")}
            dir={lang === "ar" ? "rtl" : "ltr"}
          >
            {highlights!.map((highlight) => (
              <li key={highlight.id} className="relative">
                <span
                  className={cn(
                    "absolute top-2 h-2 w-2 rounded-full",
                    lang === "ar" ? "right-[-14px]" : "left-[-14px]",
                    tone === "emerald"
                      ? "bg-emerald-400"
                      : tone === "amber"
                        ? "bg-amber-400"
                        : "bg-primary",
                  )}
                />
                <span>{lang === "ar" ? highlight.text.ar : highlight.text.en}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      {(source || action) && (
        <CardFooter className="flex flex-col gap-3 border-t border-white/10 py-4">
          {source && (
            <div className="text-xs text-gray-400" dir={lang === "ar" ? "rtl" : "ltr"}>
              <span className="font-medium text-gray-300">
                {lang === "ar" ? source.label.ar : source.label.en}
              </span>
              {": "}
              <Link
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline-offset-4 hover:underline"
              >
                {source.url.replace(/^https?:\/\//, "")}
              </Link>
            </div>
          )}
          {action && (
            <div className="flex w-full justify-end">
              <Button
                asChild
                variant="outline"
                className="glass-card border-white/30 bg-transparent text-sm"
              >
                <Link
                  href={action.href}
                  target={action.href.startsWith("http") ? "_blank" : undefined}
                  rel={action.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  download={action.download}
                >
                  <span>{lang === "ar" ? action.label.ar : action.label.en}</span>
                  <ArrowUpRight className="ms-2 size-4" />
                </Link>
              </Button>
            </div>
          )}
        </CardFooter>
      )}
    </Card>
  )
}

export default TopicCard
