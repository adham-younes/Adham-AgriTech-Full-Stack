"use client"

import type React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sprout, MapPin, Droplets, TrendingUp, AlertTriangle, Cloud } from "lucide-react"
import { useLanguageContext } from "@/lib/i18n/language-context"
import Link from "next/link"

type Notification = {
  id: string
  title?: string | null
  title_ar?: string | null
  message?: string | null
  message_ar?: string | null
  type?: string | null
}

interface DashboardClientProps {
  farmsCount: number
  fieldsCount: number
  notifications: Notification[]
}

export default function DashboardClient({ farmsCount, fieldsCount, notifications }: DashboardClientProps) {
  const { t, language } = useLanguageContext()

  const stats = [
    {
      title: t("farms"),
      value: farmsCount,
      icon: <Sprout className="h-5 w-5" />,
      trend: t("trendFarms"),
      trendPositive: true,
    },
    {
      title: t("fields"),
      value: fieldsCount,
      icon: <MapPin className="h-5 w-5" />,
      trend: t("trendFields"),
      trendPositive: true,
    },
    {
      title: t("waterUsage"),
      value: language === "ar" ? "1,234 م³" : "1,234 m³",
      icon: <Droplets className="h-5 w-5" />,
      trend: t("trendWater"),
      trendPositive: false,
    },
    {
      title: t("productivity"),
      value: "87%",
      icon: <TrendingUp className="h-5 w-5" />,
      trend: t("trendProductivity"),
      trendPositive: true,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 rounded-2xl shadow-3d">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          {t("smartDashboardTitle")}
        </h2>
        <p className="text-gray-400 mt-2">{t("smartDashboardSubtitle")}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatsCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            trend={stat.trend}
            trendPositive={stat.trendPositive}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weather Widget */}
        <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5" />
              {t("weatherWidgetTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold">28°C</p>
                  <p className="text-sm text-muted-foreground">{t("partlyCloudy")}</p>
                </div>
                <Cloud className="h-16 w-16 text-primary" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{t("humidity")}</p>
                  <p className="font-semibold">65%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("wind")}</p>
                  <p className="font-semibold">12 {language === "ar" ? "كم/س" : "km/h"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t("rain")}</p>
                  <p className="font-semibold">0 {language === "ar" ? "مم" : "mm"}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Alerts */}
        <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              {t("alertsTitle")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {notifications && notifications.length > 0 ? (
                notifications.map((notification) => (
                  <div key={notification.id} className="flex items-start gap-3 rounded-lg border p-3">
                    <div
                      className={`mt-0.5 h-2 w-2 rounded-full ${
                        notification.type === "alert"
                          ? "bg-destructive"
                          : notification.type === "warning"
                            ? "bg-yellow-500"
                            : "bg-primary"
                      }`}
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {language === "ar"
                          ? notification.title_ar || notification.title
                          : notification.title || notification.title_ar}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {language === "ar"
                          ? notification.message_ar || notification.message
                          : notification.message || notification.message_ar}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">{t("alertsEmpty")}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-primary/20 shadow-3d">
        <CardHeader>
          <CardTitle>{t("quickActions")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickActionButton title={t("addFarm")} href="/dashboard/farms/new" />
            <QuickActionButton title={t("addField")} href="/dashboard/fields/new" />
            <QuickActionButton title={t("newSoilAnalysis")} href="/dashboard/soil-analysis/new" />
            <QuickActionButton title={t("scheduleIrrigation")} href="/dashboard/irrigation/new" />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StatsCard({
  title,
  value,
  icon,
  trend,
  trendPositive,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: string
  trendPositive?: boolean
}) {
  return (
    <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300 hover:scale-105">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-400">{title}</p>
            <p className="text-3xl font-bold mt-2 text-white">{value}</p>
            {trend && <p className={`text-xs mt-1 ${trendPositive ? "text-primary" : "text-gray-400"}`}>{trend}</p>}
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-inner group-hover:shadow-glow transition-all duration-300">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function QuickActionButton({ title, href }: { title: string; href: string }) {
  return (
    <Link
      href={href}
      className="glass-card flex items-center justify-center rounded-xl border-primary/30 p-6 text-center transition-all duration-300 hover:border-primary hover:scale-105 hover:shadow-glow"
    >
      <span className="text-sm font-medium text-white">{title}</span>
    </Link>
  )
}
