import type React from "react"
import { cookies, headers } from "next/headers"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sprout, MapPin, Droplets, TrendingUp, AlertTriangle, Cloud } from "lucide-react"

type DashboardLanguage = "ar" | "en"

function resolveDashboardLanguage(): DashboardLanguage {
  const cookieLang = cookies().get("dashboardLanguage")?.value
  if (cookieLang === "ar" || cookieLang === "en") {
    return cookieLang
  }

  const accept = headers().get("accept-language")?.toLowerCase() ?? ""
  if (accept.startsWith("ar")) {
    return "ar"
  }

  return "en"
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const language = resolveDashboardLanguage()
  const direction = language === "ar" ? "rtl" : "ltr"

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

  const strings = {
    ar: {
      heading: "لوحة الزراعة الذكية",
      subheading: "راقب مزارعك بذكاء بالاعتماد على الذكاء الاصطناعي وبيانات الأقمار الصناعية",
      stats: {
        farms: { title: "المزارع", trend: "+2 هذا الشهر", trendPositive: true },
        fields: { title: "الحقول", trend: "+5 هذا الشهر", trendPositive: true },
        water: { title: "استهلاك المياه", value: "1,234 م³", trend: "-12% عن الشهر الماضي", trendPositive: false },
        productivity: { title: "الإنتاجية", value: "87%", trend: "+5% عن الشهر الماضي", trendPositive: true },
      },
      weather: {
        title: "حالة الطقس",
        status: "صافي جزئياً",
        temperature: "28°C",
        metrics: {
          humidity: { label: "الرطوبة", value: "65%" },
          wind: { label: "الرياح", value: "12 كم/س" },
          rain: { label: "الأمطار", value: "0 مم" },
        },
      },
      alerts: {
        title: "التنبيهات والإشعارات",
        empty: "لا توجد إشعارات جديدة",
      },
      quickActions: {
        title: "إجراءات سريعة",
        items: ["إضافة مزرعة", "إضافة حقل", "تحليل التربة", "جدولة الري"],
      },
    },
    en: {
      heading: "Smart Agriculture Dashboard",
      subheading: "Monitor your farms with AI-driven insights and satellite intelligence",
      stats: {
        farms: { title: "Farms", trend: "+2 this month", trendPositive: true },
        fields: { title: "Fields", trend: "+5 this month", trendPositive: true },
        water: { title: "Water usage", value: "1,234 m³", trend: "-12% vs last month", trendPositive: false },
        productivity: { title: "Productivity", value: "87%", trend: "+5% vs last month", trendPositive: true },
      },
      weather: {
        title: "Weather overview",
        status: "Partly clear",
        temperature: "28°C",
        metrics: {
          humidity: { label: "Humidity", value: "65%" },
          wind: { label: "Wind", value: "12 km/h" },
          rain: { label: "Rain", value: "0 mm" },
        },
      },
      alerts: {
        title: "Alerts & notifications",
        empty: "You're all caught up",
      },
      quickActions: {
        title: "Quick actions",
        items: ["Add farm", "Add field", "Soil analysis", "Plan irrigation"],
      },
    },
  } as const

  const text = strings[language]

  const stats = [
    {
      title: text.stats.farms.title,
      value: (farmsCount || 0).toLocaleString(language === "ar" ? "ar-EG" : "en-US"),
      icon: <Sprout className="h-5 w-5" />,
      trend: text.stats.farms.trend,
      trendPositive: text.stats.farms.trendPositive,
    },
    {
      title: text.stats.fields.title,
      value: (fieldsCount || 0).toLocaleString(language === "ar" ? "ar-EG" : "en-US"),
      icon: <MapPin className="h-5 w-5" />,
      trend: text.stats.fields.trend,
      trendPositive: text.stats.fields.trendPositive,
    },
    {
      title: text.stats.water.title,
      value: text.stats.water.value,
      icon: <Droplets className="h-5 w-5" />,
      trend: text.stats.water.trend,
      trendPositive: text.stats.water.trendPositive,
    },
    {
      title: text.stats.productivity.title,
      value: text.stats.productivity.value,
      icon: <TrendingUp className="h-5 w-5" />,
      trend: text.stats.productivity.trend,
      trendPositive: text.stats.productivity.trendPositive,
    },
  ]

  return (
    <div className="space-y-6" dir={direction}>
      <div className="glass-card p-6 rounded-2xl shadow-3d">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          {text.heading}
        </h2>
        <p className="text-gray-400 mt-2">{text.subheading}</p>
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
            direction={direction}
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weather Widget */}
        <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5" />
              {text.weather.title}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold">{text.weather.temperature}</p>
                  <p className="text-sm text-muted-foreground">{text.weather.status}</p>
                </div>
                <Cloud className="h-16 w-16 text-primary" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">{text.weather.metrics.humidity.label}</p>
                  <p className="font-semibold">{text.weather.metrics.humidity.value}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{text.weather.metrics.wind.label}</p>
                  <p className="font-semibold">{text.weather.metrics.wind.value}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">{text.weather.metrics.rain.label}</p>
                  <p className="font-semibold">{text.weather.metrics.rain.value}</p>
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
              {text.alerts.title}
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
                <p className="text-center text-sm text-muted-foreground py-4">{text.alerts.empty}</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-primary/20 shadow-3d">
        <CardHeader>
          <CardTitle>{text.quickActions.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickActionButton title={text.quickActions.items[0]} href="/dashboard/farms/new" />
            <QuickActionButton title={text.quickActions.items[1]} href="/dashboard/fields/new" />
            <QuickActionButton title={text.quickActions.items[2]} href="/dashboard/soil-analysis/new" />
            <QuickActionButton title={text.quickActions.items[3]} href="/dashboard/irrigation/new" />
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
  direction,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: string
  trendPositive?: boolean
  direction: "rtl" | "ltr"
}) {
  return (
    <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300 hover:scale-105" dir={direction}>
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
