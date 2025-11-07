"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Sprout } from "lucide-react"
import { useTranslation } from "@/lib/i18n/use-language"

export function TopNav() {
  const pathname = usePathname()
  const { t, language } = useTranslation()
  const isDashboard = pathname?.startsWith("/dashboard")

  if (isDashboard) return null

  const showPartners = process.env.NEXT_PUBLIC_SHOW_PARTNERS === "true"

  const links: Array<{ href: string; label: string } | null> = [
    { href: "/", label: language === "ar" ? "الرئيسية" : "Home" },
    { href: "/dashboard", label: t("navigation.dashboard") },
    { href: "/knowledge-hub", label: language === "ar" ? "مركز المعرفة" : "Knowledge Hub" },
    { href: "/dashboard/services", label: t("navigation.services") },
    showPartners ? { href: "/partners", label: t("navigation.partners") } : null,
    { href: "/about", label: language === "ar" ? "الرؤية" : "Vision" },
    { href: "/about#project-lead", label: language === "ar" ? "منفّذ المشروع" : "Project Lead" },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 text-primary">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary/20">
            <Sprout className="h-5 w-5" />
          </span>
          <span className="text-base sm:text-lg font-semibold">{t("branding.name")}</span>
        </Link>

        <nav className="hidden md:flex items-center gap-4 text-sm">
          {links.filter(Boolean).map((item) => (
            <Link
              key={item!.href}
              href={item!.href}
              className={`rounded-md px-3 py-1.5 transition-colors hover:text-primary ${
                pathname === item!.href ? "text-primary" : "text-white/80"
              }`}
            >
              {item!.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
