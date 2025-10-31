"use client"

import { useState } from "react"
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
  BrainCircuit,
  Handshake,
  Activity,
  Menu,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { useLanguage } from "@/components/dashboard/language-context"

interface MobileMenuProps {
  user: any
  profile: any
}

const navigation = [
  { name: { ar: "لوحة التحكم", en: "Dashboard" }, href: "/dashboard", icon: LayoutDashboard },
  { name: { ar: "المزارع", en: "Farms" }, href: "/dashboard/farms", icon: Sprout },
  { name: { ar: "الحقول", en: "Fields" }, href: "/dashboard/fields", icon: MapPin },
  { name: { ar: "تحليل التربة", en: "Soil Analysis" }, href: "/dashboard/soil-analysis", icon: Droplets },
  { name: { ar: "مراقبة المحاصيل", en: "Crop Monitoring" }, href: "/dashboard/crop-monitoring", icon: Sprout },
  { name: { ar: "الطقس", en: "Weather" }, href: "/dashboard/weather", icon: Cloud },
  { name: { ar: "الري", en: "Irrigation" }, href: "/dashboard/irrigation", icon: Droplets },
  { name: { ar: "المساعد الذكي", en: "AI Assistant" }, href: "/dashboard/ai-assistant", icon: MessageSquare },
  { name: { ar: "تحليلات المحاصيل", en: "Agronomy Insights" }, href: "/dashboard/agronomy-insights", icon: BrainCircuit },
  { name: { ar: "التقارير", en: "Reports" }, href: "/dashboard/reports", icon: FileText },
  { name: { ar: "الإشعارات", en: "Notifications" }, href: "/dashboard/notifications", icon: Bell },
  { name: { ar: "السوق", en: "Marketplace" }, href: "/dashboard/marketplace", icon: ShoppingCart },
  { name: { ar: "المنتدى", en: "Forum" }, href: "/dashboard/forum", icon: Users },
  { name: { ar: "حالة الخدمات", en: "Services" }, href: "/dashboard/services", icon: Activity },
  { name: { ar: "الشركاء", en: "Partners" }, href: "/partners", icon: Handshake },
]

export function MobileMenu({ user, profile }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  const { language, toggleLanguage, direction } = useLanguage()

  return (
    <>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="icon"
          className="md:hidden"
          onClick={toggleLanguage}
          aria-label={language === "ar" ? "Switch to English" : "التبديل إلى العربية"}
        >
          {language === "ar" ? "EN" : "ع"}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="md:hidden hover:bg-white/5 transition-all duration-300"
        >
          {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setIsOpen(false)} />
      )}

      {/* Mobile Menu */}
      <div
        className={cn(
          "fixed right-0 top-16 z-50 h-[calc(100vh-4rem)] w-64 border-l border-sidebar-border bg-sidebar overflow-y-auto transition-transform duration-300 md:hidden",
          isOpen ? "translate-x-0" : "translate-x-full",
          direction === "rtl" && "right-auto left-0 border-l-0 border-r",
        )}
        dir={direction}
      >
        <nav className="space-y-1 p-4">
          {navigation.map((item) => {
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-lg glow-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-accent-foreground",
                )}
              >
                <item.icon className="h-5 w-5" />
                <span>{item.name[language]}</span>
              </Link>
            )
          })}
        </nav>

        <div className="border-t border-sidebar-border p-4">
          <Link
            href="/dashboard/settings"
            onClick={() => setIsOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
              pathname === "/dashboard/settings"
                ? "bg-primary text-primary-foreground shadow-lg glow-primary"
                : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-accent-foreground",
            )}
          >
            <Settings className="h-5 w-5" />
            <span>{language === "ar" ? "الإعدادات" : "Settings"}</span>
          </Link>
        </div>
      </div>
    </>
  )
}
