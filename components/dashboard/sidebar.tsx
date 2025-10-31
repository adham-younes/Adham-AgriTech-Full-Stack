"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { useLanguage } from "@/components/dashboard/language-context"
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

const navigation = [
  {
    name: { ar: "لوحة التحكم", en: "Dashboard" },
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: { ar: "المزارع", en: "Farms" },
    href: "/dashboard/farms",
    icon: Sprout,
  },
  {
    name: { ar: "الحقول", en: "Fields" },
    href: "/dashboard/fields",
    icon: MapPin,
  },
  {
    name: { ar: "تحليل التربة", en: "Soil Analysis" },
    href: "/dashboard/soil-analysis",
    icon: Droplets,
  },
  {
    name: { ar: "مراقبة المحاصيل", en: "Crop Monitoring" },
    href: "/dashboard/crop-monitoring",
    icon: Sprout,
  },
  {
    name: { ar: "الطقس", en: "Weather" },
    href: "/dashboard/weather",
    icon: Cloud,
  },
  {
    name: { ar: "الري", en: "Irrigation" },
    href: "/dashboard/irrigation",
    icon: Droplets,
  },
  {
    name: { ar: "المساعد الذكي", en: "AI Assistant" },
    href: "/dashboard/ai-assistant",
    icon: MessageSquare,
  },
  {
    name: { ar: "تحليلات المحاصيل", en: "Agronomy Insights" },
    href: "/dashboard/agronomy-insights",
    icon: BrainCircuit,
  },
  {
    name: { ar: "التقارير", en: "Reports" },
    href: "/dashboard/reports",
    icon: FileText,
  },
  {
    name: { ar: "الإشعارات", en: "Notifications" },
    href: "/dashboard/notifications",
    icon: Bell,
  },
  {
    name: { ar: "السوق", en: "Marketplace" },
    href: "/dashboard/marketplace",
    icon: ShoppingCart,
  },
  {
    name: { ar: "المنتدى", en: "Forum" },
    href: "/dashboard/forum",
    icon: Users,
  },
  {
    name: { ar: "حالة الخدمات", en: "Services" },
    href: "/dashboard/services",
    icon: Activity,
  },
  {
    name: { ar: "الأقمار الصناعية", en: "Satellite" },
    href: "/dashboard/satellite",
    icon: Satellite,
  },
  {
    name: { ar: "الميزات", en: "Features" },
    href: "/dashboard/features",
    icon: Code,
  },
  {
    name: { ar: "الشركاء", en: "Partners" },
    href: "/partners",
    icon: Handshake,
  },
]

export function DashboardSidebar({ user, profile }: SidebarProps) {
  const pathname = usePathname()
  const { language, direction } = useLanguage()

  return (
    <aside className="flex w-full flex-col border-l bg-sidebar">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6" dir={direction}>
        <div className="glow-primary flex h-10 w-10 items-center justify-center rounded-xl bg-primary shadow-lg">
          <Sprout className="h-5 w-5 text-primary-foreground" />
        </div>
        <div className={cn("flex flex-col", direction === "rtl" ? "text-right" : "text-left")}>
          <span className="text-sm font-semibold">{language === "ar" ? "أدهم أجريتك" : "Adham AgriTech"}</span>
          <span className="text-xs text-muted-foreground">
            {language === "ar" ? "منصة الزراعة الذكية" : "Smart Agriculture Platform"}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-4" dir={direction}>
        {navigation.map((item) => {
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
              <span className={cn(
                "flex items-center gap-3",
                direction === "rtl" && "flex-row-reverse text-right",
              )}>
                <item.icon className="h-5 w-5 flex-shrink-0" />
                <span>{item.name[language]}</span>
              </span>
            </Link>
          )
        })}
      </nav>

      {/* Settings */}
      <div className="border-t border-sidebar-border p-4" dir={direction}>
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
          <span>{language === "ar" ? "الإعدادات" : "Settings"}</span>
        </Link>
      </div>
    </aside>
  )
}
