import type { Metadata } from "next"
import Link from "next/link"
import { Sprout, BookOpen, FileText } from "lucide-react"
import type React from "react"

export const metadata: Metadata = {
  title: "Knowledge Hub | Adham AgriTech",
  description:
    "Multilingual guides on smart farming, precision agriculture, greenhouse operations, satellite monitoring, data analytics, and remote sensing.",
}

const navItems = [
  { href: "/knowledge", label: "Overview" },
  { href: "/knowledge/reports", label: "Report Templates" },
]

export default function KnowledgeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-primary/20 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <Link href="/" className="flex items-center gap-3 text-primary transition hover:text-primary/80">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/20 text-primary shadow-inner">
              <Sprout className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-semibold">Adham AgriTech</p>
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Knowledge Hub</p>
            </div>
          </Link>
          <nav className="flex items-center gap-2 text-sm sm:gap-4">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-primary/20 px-4 py-2 text-primary transition hover:border-primary/50 hover:bg-primary/10"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/dashboard"
              className="flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/40 transition hover:scale-105"
            >
              <BookOpen className="h-4 w-4" />
              Workspace
            </Link>
          </nav>
        </div>
      </header>

      <main className="pb-16 pt-10 sm:pt-16">{children}</main>

      <footer className="border-t border-primary/20 bg-background/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Adham AgriTech. Cultivating knowledge for every grower.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/partners" className="hover:text-primary">
              Partners
            </Link>
            <Link href="/dashboard" className="hover:text-primary">
              Platform Workspace
            </Link>
            <Link href="/knowledge/reports" className="flex items-center gap-2 hover:text-primary">
              <FileText className="h-4 w-4" />
              Sample Reports
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
