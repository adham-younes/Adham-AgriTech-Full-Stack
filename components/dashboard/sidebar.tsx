"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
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
  Handshake,
  Activity,
  Satellite,
  Code,
  Lock,
  UserCheck,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { ROUTE_FEATURE_MAP } from "@/lib/domain/types/billing"
import { useFeatureAccess } from "@/lib/domain/hooks/useFeatureAccess"

interface SidebarProps {
  user: any
  profile: any
}

const navigation = [
  {
    title: "Field-Data Hub",
    items: [
      { name: "Hub Overview", href: "/dashboard", icon: LayoutDashboard },
      { name: "Collaboration", href: "/dashboard/collaboration", icon: UserCheck },
    ],
  },
  {
    title: "Data Ingestion",
    items: [
      { name: "Farms", href: "/dashboard/farms", icon: Sprout },
      { name: "Fields", href: "/dashboard/fields", icon: MapPin },
      { name: "Weather", href: "/dashboard/weather", icon: Cloud },
      { name: "Satellite", href: "/dashboard/satellite", icon: Satellite },
    ],
  },
  {
    title: "Models & Intelligence",
    items: [
      { name: "Crop Monitoring", href: "/dashboard/crop-monitoring", icon: Sprout },
      { name: "Soil Analysis", href: "/dashboard/soil-analysis", icon: Droplets },
      { name: "Irrigation", href: "/dashboard/irrigation", icon: Droplets },
      { name: "AI Assistant", href: "/dashboard/ai-assistant", icon: MessageSquare },
    ],
  },
  {
    title: "Service Layer",
    items: [
      { name: "Services", href: "/dashboard/services", icon: Activity },
      { name: "Reports", href: "/dashboard/reports", icon: FileText },
      { name: "Notifications", href: "/dashboard/notifications", icon: Bell },
    ],
  },
  {
    title: "Frontend & UX",
    items: [
      { name: "Marketplace", href: "/dashboard/marketplace", icon: ShoppingCart },
      { name: "Forum", href: "/dashboard/forum", icon: Users },
      { name: "Feature Roadmap", href: "/dashboard/features", icon: Code },
      { name: "Partners", href: "/partners", icon: Handshake },
    ],
  },
]

export function DashboardSidebar({ user, profile }: SidebarProps) {
  const pathname = usePathname()
  const { checkAccess } = useFeatureAccess()

  return (
    <aside className="flex w-full flex-col border-l bg-sidebar">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6">
        <div className="glow-primary flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg">
          <Sprout className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className="flex flex-col">
          <span className="text-sm font-semibold">Adham AgriTech</span>
          <span className="text-xs text-muted-foreground">Field-Data Hub Platform</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-6 overflow-y-auto p-4">
        {navigation.map((section) => (
          <div key={section.title} className="space-y-2">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
              {section.title}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const isActive = pathname === item.href
                const featureId = ROUTE_FEATURE_MAP[item.href]
                const access = featureId ? checkAccess(featureId) : { enabled: true }
                const isLocked = featureId ? !access.enabled : false

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-disabled={isLocked}
                    className={cn(
                      "group flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-all",
                      isActive
                        ? "bg-primary text-primary-foreground shadow-lg glow-primary"
                        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-accent-foreground",
                      isLocked && !isActive && "opacity-60 hover:opacity-80",
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon className="h-5 w-5 flex-shrink-0" />
                      <span>{item.name}</span>
                    </span>
                    {isLocked && (
                      <Badge
                        variant="secondary"
                        className="flex items-center gap-1 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200"
                      >
                        <Lock className="h-3 w-3" />
                        Upgrade
                      </Badge>
                    )}
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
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
          <span>Settings</span>
        </Link>
      </div>
    </aside>
  )
}
