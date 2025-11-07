import type React from "react"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Sprout,
  MapPin,
  Droplets,
  TrendingUp,
  AlertTriangle,
  Cloud,
  ShieldCheck,
  Bot,
  BookOpen,
  Satellite,
} from "lucide-react"
import { demoWorkgroups } from "@/lib/domain/workgroups"
import { WorkgroupChannelCard } from "@/components/dashboard/workgroup-channel-card"
import { TaskPlannerCard } from "@/components/dashboard/task-planner-card"
import dynamic from "next/dynamic"
const SatelliteImageryCard = dynamic(
  () => import("@/components/dashboard/satellite-imagery-card").then((m) => m.SatelliteImageryCard),
  {
    ssr: false,
    loading: () => (
      <div className="h-[500px] w-full rounded-xl border border-white/10 bg-muted/40 flex items-center justify-center text-sm text-muted-foreground">
        Loading satellite map…
      </div>
    ),
  },
)
import {
  getPlatformHealth,
  type ServiceHealthSnapshot,
  type ServiceHealthStatus,
} from "@/lib/services/health-check"

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch user's farms count
  const { count: farmsCount } = await supabase
    .from("farms")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user!.id)

  // Fetch user's fields count
  const { count: fieldsCount } = await supabase
    .from("fields")
    .select("*, farms!inner(*)", { count: "exact", head: true })
    .eq("farms.user_id", user!.id)

  // Fetch recent notifications
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user!.id)
    .eq("is_read", false)
    .order("created_at", { ascending: false })
    .limit(5)

  const healthSnapshot = await getPlatformHealth({ supabase })

  return (
    <div className="space-y-6">
      <div className="glass-card p-6 rounded-2xl shadow-3d">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          لوحة التحكم الرئيسية
        </h2>
        <p className="text-gray-400 mt-2">راقب مزارعك بتحليلات ذكية وصور أقمار صناعية</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="الحقول" value={fieldsCount || 0} icon={<MapPin className="h-5 w-5" />} trend="+5 هذا الشهر" />
        <StatsCard title="المزارع" value={farmsCount || 0} icon={<Sprout className="h-5 w-5" />} trend="+2 هذا الشهر" />
        <StatsCard
          title="الإنتاجية"
          value="87%"
          icon={<TrendingUp className="h-5 w-5" />}
          trend="+5% عن الشهر الماضي"
          trendPositive
        />
        <StatsCard
          title="استهلاك المياه"
          value="1,234 م³"
          icon={<Droplets className="h-5 w-5" />}
          trend="-12% عن الشهر الماضي"
          trendPositive
        />
      </div>

      {(Number(fieldsCount || 0) === 0 && Number(farmsCount || 0) === 0) && (
        <div className="rounded-xl border border-white/10 bg-background/40 p-5">
          <p className="text-sm text-muted-foreground mb-3">
            لا توجد مزارع أو حقول بعد. ابدأ بإضافة مزرعة أو إنشاء أول حقل لك.
          </p>
          <div className="flex flex-wrap gap-2">
            <a href="/dashboard/farms" className="underline text-primary">إدارة المزارع</a>
            <span className="text-muted-foreground">•</span>
            <a href="/dashboard/fields/new" className="underline text-primary">إضافة حقل</a>
          </div>
        </div>
      )}

      <ServiceHealthCard services={healthSnapshot.services} />

      {/* Satellite Imagery Card */}
      <SatelliteImageryCard />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weather Widget */}
        <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cloud className="h-5 w-5" />
              حالة الطقس
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-3xl font-bold">28°C</p>
                  <p className="text-sm text-muted-foreground">صافي جزئياً</p>
                </div>
                <Cloud className="h-16 w-16 text-primary" />
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">الرطوبة</p>
                  <p className="font-semibold">65%</p>
                </div>
                <div>
                  <p className="text-muted-foreground">الرياح</p>
                  <p className="font-semibold">12 كم/س</p>
                </div>
                <div>
                  <p className="text-muted-foreground">الأمطار</p>
                  <p className="font-semibold">0 مم</p>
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
              التنبيهات والإشعارات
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
                      <p className="text-sm font-medium">{notification.title_ar || notification.title}</p>
                      <p className="text-xs text-muted-foreground">{notification.message_ar || notification.message}</p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-sm text-muted-foreground py-4">لا توجد إشعارات جديدة</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border-primary/20 shadow-3d">
        <CardHeader>
          <CardTitle>إجراءات سريعة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <QuickActionButton
              title="إضافة حقل"
              href="/dashboard/fields/new"
              icon={<MapPin className="h-5 w-5" />}
            />
            <QuickActionButton
              title="تحليل التربة"
              href="/dashboard/soil-analysis/new"
              icon={<Droplets className="h-5 w-5" />}
            />
            <QuickActionButton
              title="جدولة الري"
              href="/dashboard/irrigation/new"
              icon={<Sprout className="h-5 w-5" />}
            />
            <QuickActionButton
              title="إطلاق المساعد الذكي"
              href="/dashboard/ai-assistant"
              icon={<Bot className="h-5 w-5" />}
            />
          </div>
        </CardContent>
      </Card>

      <KnowledgeCard />

      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-white/80">قنوات العمل الخاصة</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {demoWorkgroups.map((workgroup) => (
              <WorkgroupChannelCard key={workgroup.id} snapshot={workgroup} />
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white/80 mb-4">المهام السريعة</h3>
          <TaskPlannerCard />
        </div>
      </div>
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

function QuickActionButton({
  title,
  href,
  icon,
}: {
  title: string
  href: string
  icon?: React.ReactNode
}) {
  return (
    <a
      href={href}
      className="glass-card flex items-center justify-center gap-3 rounded-xl border-primary/30 p-6 text-center transition-all duration-300 hover:border-primary hover:scale-105 hover:shadow-glow"
    >
      {icon && <span className="text-primary/80">{icon}</span>}
      <span className="text-sm font-medium text-white">{title}</span>
    </a>
  )
}

function ServiceHealthCard({ services }: { services: ServiceHealthSnapshot[] }) {
  return (
    <Card className="glass-card border-primary/20 shadow-3d">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-400" />
          صحة المنصة والخدمات
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {services.map((service) => (
            <div
              key={service.id}
              className="flex flex-col gap-3 rounded-xl border border-white/10 bg-background/40 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">{service.label}</p>
                {service.details && <p className="mt-1 text-xs text-muted-foreground">{service.details}</p>}
              </div>
              <span className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(service.status)}`}>
                {statusLabel(service.status)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function statusClasses(status: ServiceHealthStatus) {
  switch (status) {
    case "operational":
      return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
    case "degraded":
      return "bg-amber-500/15 text-amber-300 border border-amber-500/30"
    case "down":
    default:
      return "bg-rose-500/15 text-rose-300 border border-rose-500/30"
  }
}

function statusLabel(status: ServiceHealthStatus) {
  switch (status) {
    case "operational":
      return "جاهز"
    case "degraded":
      return "متأثر"
    case "down":
    default:
      return "متوقف"
  }
}

function KnowledgeCard() {
  const sections = [
    {
      title: "الزراعة الدقيقة",
      description:
        "استخدم أجهزة الاستشعار وخرائط التربة لتحديد جرعات الأسمدة والري لكل منطقة داخل الحقل، مما يقلل الهدر ويزيد الإنتاجية.",
      bullets: [
        "تجميع قراءات NDVI وEC لتحديد مناطق الإجهاد.",
        "تطبيق الري المتغير بالاعتماد على بيانات الرطوبة الحية.",
        "توجيه الطائرات بدون طيار لرش المغذيات حسب الكثافة النباتية.",
      ],
    },
    {
      title: "الزراعة في الدفيئات",
      description:
        "إدارة الحرارة والرطوبة والإضاءة داخل الدفيئة الذكية لضمان نمو ثابت طوال العام حتى في الظروف المناخية الصعبة.",
      bullets: [
        "تركيب حساسات CO₂ والرطوبة للتحكم الآلي في التهوية.",
        "مراقبة نمو النباتات بالكاميرات الحرارية لتوقع الإجهاد.",
        "دمج أنظمة الري بالتنقيط مع محاليل مغذية دقيقة.",
      ],
    },
    {
      title: "إضاءة GrowLight",
      description:
        "استخدم مصابيح LED متعددة الأطياف لتعويض نقص الضوء الطبيعي وضبط أطوال الموجة حسب مرحلة نمو النبات.",
      bullets: [
        "ضبط نسب الأزرق/الأحمر لتعزيز التمثيل الضوئي.",
        "جدولة ساعات الإضاءة للحفاظ على دورات نمو متوازنة.",
        "دمج الإضاءة مع مستشعرات الكثافة الضوئية داخل الدفيئة.",
      ],
    },
    {
      title: "الأقمار الصناعية لخدمة الزراعة",
      description:
        "توفر الأقمار الصناعية Sentinel وPlanet وEOSDA صوراً دورية لرصد صحة المحاصيل والتنبؤ بالمخاطر قبل حدوثها.",
      bullets: [
        "تحليل مؤشر NDVI وNDWI لرصد الغطاء النباتي والرطوبة.",
        "دمج الصور مع بيانات الطقس لرسم خرائط المخاطر الأسبوعية.",
        "استخدام التاريخ الزمني للصور لتقييم تأثير الممارسات الزراعية.",
      ],
    },
  ]

  return (
    <Card className="glass-card border-primary/20 shadow-3d">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-sky-300" />
          دليل الزراعة الذكية المتكامل
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-6 md:grid-cols-2">
          {sections.map((section) => (
            <div
              key={section.title}
              className="rounded-2xl border border-white/10 bg-background/40 p-5 shadow-inner"
            >
              <h4 className="text-lg font-semibold text-white mb-2">{section.title}</h4>
              <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{section.description}</p>
              <ul className="space-y-2 text-xs text-white/80">
                {section.bullets.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 rounded-full bg-primary/70" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
