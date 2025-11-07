"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useTranslation } from "@/lib/i18n/use-language"
import {
  LayoutDashboard,
  Sprout,
  MapPin,
  Droplets,
  Cloud,
  MessageSquare,
  Bell,
  FileText,
  ShoppingCart,
  Users,
  Settings,
  BrainCircuit,
  Handshake,
  Activity,
  Satellite,
  Code,
} from "lucide-react"

interface SidebarProps {
  user: any
  profile: any
}

const baseNavigation = [
  { translationKey: "navigation.dashboard", href: "/dashboard", icon: LayoutDashboard },
  { translationKey: "navigation.satellite", href: "/dashboard/satellite", icon: Satellite },
  { translationKey: "navigation.farms", href: "/dashboard/farms", icon: Sprout },
  { translationKey: "navigation.fields", href: "/dashboard/fields", icon: MapPin },
  { translationKey: "navigation.soil_analysis", href: "/dashboard/soil-analysis", icon: Droplets },
  { translationKey: "navigation.crop_monitoring", href: "/dashboard/crop-monitoring", icon: Sprout },
  { translationKey: "navigation.weather", href: "/dashboard/weather", icon: Cloud },
  { translationKey: "navigation.irrigation", href: "/dashboard/irrigation", icon: Droplets },
  { translationKey: "navigation.ai_assistant", href: "/dashboard/ai-assistant", icon: MessageSquare },
  { translationKey: "navigation.agronomy_insights", href: "/dashboard/agronomy-insights", icon: BrainCircuit },
  { translationKey: "navigation.reports", href: "/dashboard/reports", icon: FileText },
  { translationKey: "navigation.notifications", href: "/dashboard/notifications", icon: Bell },
  { translationKey: "navigation.marketplace", href: "/dashboard/marketplace", icon: ShoppingCart },
  { translationKey: "navigation.forum", href: "/dashboard/forum", icon: Users },
  { translationKey: "navigation.services", href: "/dashboard/services", icon: Activity },
  { translationKey: "navigation.features", href: "/dashboard/features", icon: Code },
  { translationKey: "navigation.partners", href: "/partners", icon: Handshake },
]

export function DashboardSidebar({ user, profile }: SidebarProps) {
  const pathname = usePathname()
  const { t } = useTranslation()

  return (
    <aside className="flex w-full flex-col border-l bg-sidebar">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
        <div className="glow-primary flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg">
          <Sprout className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold">{t("branding.name")}</span>
          <span className="text-xs text-muted-foreground">{t("branding.tagline")}</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4">
        {(() => {
          const showPartners = process.env.NEXT_PUBLIC_SHOW_PARTNERS === 'true'
          const showAdvanced = process.env.NEXT_PUBLIC_ENABLE_ADVANCED_NAV === 'true'
          const advancedSet = new Set([
            '/dashboard/agronomy-insights',
            '/dashboard/reports',
            '/dashboard/marketplace',
            '/dashboard/forum',
            '/dashboard/features',
            '/partners',
          ])
          // Hide partners unless enabled; hide other advanced until explicitly enabled
          const navigation = baseNavigation.filter((i) => {
            if (i.href === '/partners') return showPartners
            return advancedSet.has(i.href) ? showAdvanced : true
          })
          return navigation
        })().map((item) => {
          const isActive = pathname === item.href

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                isActive
                  ? "bg-primary text-primary-foreground shadow-lg glow-primary"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-accent-foreground",
              )}
            >
              <span className="flex items-center gap-3">
                <item.icon className="h-5 w-5 flex-shrink-0" />
                <span>{t(item.translationKey)}</span>
              </span>
            </Link>
          )
        })}
      </nav>

      {/* Settings */}
      <div className="border-t border-sidebar-border p-4">
        <Link
          href="/dashboard/settings"
          className={cn(
            "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
            pathname === "/dashboard/settings"
              ? "bg-primary text-primary-foreground shadow-lg glow-primary"
              : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-accent-foreground",
          )}
        >
          <Settings className="h-5 w-5 flex-shrink-0" />
          <span>{t("navigation.settings")}</span>
        </Link>
      </div>
    </aside>
  )
}
