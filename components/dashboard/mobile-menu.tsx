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
  Handshake,
  Activity,
  Satellite,
  Menu,
  X,
  UserCheck,
} from "lucide-react"
import { Button } from "@/components/ui/button"

interface MobileMenuProps {
  user: any
  profile: any
}

const navigation = [
  {
    titleAr: "محور بيانات الحقول",
    titleEn: "Field-Data Hub",
    items: [
      { name: "لوحة المحور", nameEn: "Hub Overview", href: "/dashboard", icon: LayoutDashboard },
      { name: "التعاون", nameEn: "Collaboration", href: "/dashboard/collaboration", icon: UserCheck },
    ],
  },
  {
    titleAr: "التجميع",
    titleEn: "Data Ingestion",
    items: [
      { name: "المزارع", nameEn: "Farms", href: "/dashboard/farms", icon: Sprout },
      { name: "الحقول", nameEn: "Fields", href: "/dashboard/fields", icon: MapPin },
      { name: "الطقس", nameEn: "Weather", href: "/dashboard/weather", icon: Cloud },
      { name: "الأقمار الصناعية", nameEn: "Satellite", href: "/dashboard/satellite", icon: Satellite },
    ],
  },
  {
    titleAr: "النماذج والذكاء",
    titleEn: "Models & Intelligence",
    items: [
      { name: "مراقبة المحاصيل", nameEn: "Crop Monitoring", href: "/dashboard/crop-monitoring", icon: Sprout },
      { name: "تحليل التربة", nameEn: "Soil Analysis", href: "/dashboard/soil-analysis", icon: Droplets },
      { name: "الري الذكي", nameEn: "Irrigation", href: "/dashboard/irrigation", icon: Droplets },
      { name: "المساعد الذكي", nameEn: "AI Assistant", href: "/dashboard/ai-assistant", icon: MessageSquare },
    ],
  },
  {
    titleAr: "طبقة الخدمات",
    titleEn: "Service Layer",
    items: [
      { name: "حالة الخدمات", nameEn: "Services", href: "/dashboard/services", icon: Activity },
      { name: "التقارير", nameEn: "Reports", href: "/dashboard/reports", icon: FileText },
      { name: "الإشعارات", nameEn: "Notifications", href: "/dashboard/notifications", icon: Bell },
    ],
  },
  {
    titleAr: "الواجهة والتجربة",
    titleEn: "Frontend & UX",
    items: [
      { name: "السوق", nameEn: "Marketplace", href: "/dashboard/marketplace", icon: ShoppingCart },
      { name: "المنتدى", nameEn: "Forum", href: "/dashboard/forum", icon: Users },
      { name: "خريطة الميزات", nameEn: "Feature Roadmap", href: "/dashboard/features", icon: FileText },
      { name: "الشركاء", nameEn: "Partners", href: "/partners", icon: Handshake },
    ],
  },
]

export function MobileMenu({ user, profile }: MobileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()

  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden hover:bg-white/5 transition-all duration-300"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm md:hidden" onClick={() => setIsOpen(false)} />
      )}

      <div
        className={cn(
          "fixed right-0 top-16 z-50 h-[calc(100vh-4rem)] w-64 border-l border-sidebar-border bg-sidebar overflow-y-auto transition-transform duration-300 md:hidden",
          isOpen ? "translate-x-0" : "translate-x-full",
        )}
      >
        <nav className="space-y-4 p-4">
          {navigation.map((section) => (
            <div key={section.titleEn} className="space-y-2">
              <p className="px-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground/70">
                {section.titleAr} · {section.titleEn}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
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
                      <span>{item.name}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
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
            <span>الإعدادات</span>
          </Link>
        </div>
      </div>
    </>
  )
}
