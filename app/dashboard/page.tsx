import type React from "react"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sprout, MapPin, Droplets, TrendingUp, AlertTriangle, Cloud } from "lucide-react"
import { getServerLanguage } from "@/lib/i18n/server-language"
import { translations, type Language } from "@/lib/i18n/translations"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const language: Language = getServerLanguage()
  const t = translations[language]

  // Fetch user's farms count
  const { count: farmsCount } = await supabase
    .from("farms")
    .select("*", { count: "exact", head: true })
    .eq("owner_id", user!.id)

  // Fetch user's fields count
  const { count: fieldsCount } = await supabase
    .from("fields")
    .select("*, farms!inner(*)", { count: "exact", head: true })
    .eq("farms.owner_id", user!.id)

  // Fetch recent notifications
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user!.id)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(5)

  const stats = [
    {
      title: t.farms,
      value: farmsCount || 0,
      icon: <Sprout className="h-5 w-5" />,
      trend: t.statsFarmsTrend,
    },
    {
      title: t.fields,
      value: fieldsCount || 0,
      icon: <MapPin className="h-5 w-5" />,
      trend: t.statsFieldsTrend,
    },
    {
      title: t.statsWaterUsage,
      value: t.statsWaterUsageValue,
      icon: <Droplets className="h-5 w-5" />,
      trend: t.statsWaterUsageTrend,
      trendPositive: true,
    },
    {
      title: t.statsProductivity,
      value: t.statsProductivityValue,
      icon: <TrendingUp className="h-5 w-5" />,
      trend: t.statsProductivityTrend,
      trendPositive: true,
    },
  ]

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 rounded-2xl shadow-3d">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          {t.dashboardHeroTitle}
        </h2>
        <p className="text-gray-400 mt-2">{t.dashboardHeroSubtitle}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => (
          <StatsCard key={item.title} {...item} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weather Widget */}
        <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5" />
              {t.weatherWidgetTitle}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold">28°C</p>
                  <p className="text-sm text-muted-foreground">{t.weatherCondition}</p>
                </div>
                <Cloud className="h-16 w-16 text-primary" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{t.weatherHumidity}</p>
                  <p className="font-semibold">65%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t.weatherWind}</p>
                  <p className="font-semibold">12 {language === "ar" ? "كم/س" : "km/h"}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{t.weatherRain}</p>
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
              {t.alertsCardTitle}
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
                        {language === "ar" ? notification.title_ar || notification.title : notification.title || notification.title_ar}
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
                <p className="text-center text-sm text-muted-foreground py-4">{t.alertsEmpty}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-primary/20 shadow-3d">
        <CardHeader>
          <CardTitle>{t.quickActionsTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickActionButton title={t.quickActionAddFarm} href="/dashboard/farms/new" />
            <QuickActionButton title={t.quickActionAddField} href="/dashboard/fields/new" />
            <QuickActionButton title={t.quickActionSoilAnalysis} href="/dashboard/soil-analysis/new" />
            <QuickActionButton title={t.quickActionScheduleIrrigation} href="/dashboard/irrigation/new" />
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
    <a
      href={href}
      className="glass-card flex items-center justify-center rounded-xl border-primary/30 p-6 text-center transition-all duration-300 hover:border-primary hover:scale-105 hover:shadow-glow"
    >
      <span className="text-sm font-medium text-white">{title}</span>
    </a>
  )
}
