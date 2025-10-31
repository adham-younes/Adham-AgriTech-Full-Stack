"use client"

import { useMemo, useState } from "react"
import { SatelliteMap } from "@/components/satellite-map"
import { Field3DMap, FIELD_ANALYTICS_DEMO, type FieldAnalytics } from "@/components/field-3d-map"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useLanguage } from "@/components/dashboard/language-context"
import {
  Satellite,
  MapPin,
  Activity,
  TrendingUp,
  AlertTriangle,
  Download,
  RefreshCw,
  Eye,
} from "lucide-react"

const severityStyles: Record<string, string> = {
  low: "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300",
  medium: "bg-amber-500/15 border border-amber-500/30 text-amber-200",
  high: "bg-red-500/15 border border-red-500/30 text-red-300",
}

export default function SatellitePage() {
  const { language: lang, toggleLanguage, direction } = useLanguage()
  const [selectedField, setSelectedField] = useState<FieldAnalytics>(FIELD_ANALYTICS_DEMO[0])

  const t = {
    ar: {
      title: "مراقبة الأقمار الصناعية ثلاثية الأبعاد",
      subtitle: "حدد الحقل لمشاهدة تحليلات الصحة والري مباشرة",
      refresh: "تحديث البيانات",
      export: "تصدير",
      map3dTitle: "عرض ثلاثي الأبعاد للحقول",
      map3dDesc: "مشهد شامل لحالة الحقول مع مؤشرات الصحة والترطيب",
      fieldOverview: "ملخص الحقل",
      crop: "المحصول",
      area: "المساحة",
      irrigation: "حالة الري",
      alerts: "التنبيهات",
      noAlerts: "لا توجد تنبيهات",
      ndvi: "مؤشر NDVI",
      moisture: "رطوبة التربة",
      trendTitle: "تحليلات متقدمة",
      ndviCardTitle: "تحليل مؤشر الغطاء النباتي",
      ndviCardDesc: "مستوى الحيوية في الحقول",
      weatherCardTitle: "تأثير الطقس",
      weatherCardDesc: "العوامل المناخية الحديثة",
      alertsCardTitle: "تنبيهات فورية",
      alertsCardDesc: "حالات تحتاج لتدخل عاجل",
      viewAnalysis: "عرض التحليل",
      forecast: "توقع الطقس",
      viewAlerts: "جميع التنبيهات",
      quickActions: "إجراءات سريعة",
      quickActionsDesc: "مهام مراقبة الأقمار الصناعية",
      actions: ["تحليل NDVI", "تتبع النمو", "كشف المشكلات", "تصدير البيانات"],
      map2dTitle: "الخريطة التفاعلية",
      map2dDesc: "انتقل إلى العرض ثنائي الأبعاد ومواقع الحقول",
      severity: { low: "منخفض", medium: "متوسط", high: "مرتفع" },
    },
    en: {
      title: "3D Satellite Monitoring",
      subtitle: "Select a field to unlock instant health and irrigation insights",
      refresh: "Refresh Data",
      export: "Export",
      map3dTitle: "3D Field Experience",
      map3dDesc: "Immersive overview of field performance and soil moisture",
      fieldOverview: "Field Summary",
      crop: "Crop",
      area: "Area",
      irrigation: "Irrigation",
      alerts: "Alerts",
      noAlerts: "No alerts",
      ndvi: "NDVI",
      moisture: "Soil moisture",
      trendTitle: "Advanced Analytics",
      ndviCardTitle: "Vegetation Index",
      ndviCardDesc: "Crop vitality across monitored blocks",
      weatherCardTitle: "Weather Impact",
      weatherCardDesc: "Recent climatic conditions",
      alertsCardTitle: "Live Alerts",
      alertsCardDesc: "Situations that need attention",
      viewAnalysis: "View analysis",
      forecast: "Weather forecast",
      viewAlerts: "All alerts",
      quickActions: "Quick actions",
      quickActionsDesc: "Frequently used monitoring workflows",
      actions: ["NDVI analysis", "Growth tracking", "Issue detection", "Export data"],
      map2dTitle: "Interactive Map",
      map2dDesc: "Switch to the detailed 2D overview of field markers",
      severity: { low: "Low", medium: "Medium", high: "High" },
    },
  }

  const strings = t[lang]

  const detailMetrics = useMemo(
    () => [
      {
        label: strings.ndvi,
        value: `${(selectedField.ndvi * 100).toFixed(0)}%`,
        tone: "text-emerald-300",
      },
      {
        label: strings.moisture,
        value: `${(selectedField.moisture * 100).toFixed(0)}%`,
        tone: "text-sky-300",
      },
      {
        label: lang === "ar" ? "المساحة" : "Area",
        value: `${selectedField.areaHectares.toFixed(1)} ha`,
        tone: "text-blue-300",
      },
    ],
    [lang, selectedField, strings.moisture, strings.ndvi],
  )

  return (
    <div className="space-y-6" dir={direction}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
            {strings.title}
          </h1>
          <p className="text-gray-400 mt-2">{strings.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={toggleLanguage}>
            {lang === "ar" ? "EN" : "ع"}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <RefreshCw className="h-4 w-4" />
            {strings.refresh}
          </Button>
          <Button variant="outline" size="sm" className="gap-2">
            <Download className="h-4 w-4" />
            {strings.export}
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Satellite className="h-5 w-5 text-primary" />
              {strings.map3dTitle}
            </CardTitle>
            <CardDescription>{strings.map3dDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Field3DMap
              selectedFieldId={selectedField.id}
              onFieldSelect={(field) => setSelectedField(field)}
            />
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle>{strings.fieldOverview}</CardTitle>
            <CardDescription>{selectedField.name[lang]}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-3">
              <div className="rounded-xl border border-primary/20 bg-primary/10 p-4">
                <p className="text-xs text-muted-foreground">{strings.crop}</p>
                <p className="text-lg font-semibold text-primary mt-1">{selectedField.crop[lang]}</p>
              </div>
              <div className="rounded-xl border border-primary/20 bg-primary/10 p-4">
                <p className="text-xs text-muted-foreground">{strings.irrigation}</p>
                <p className="text-sm font-medium mt-1 text-emerald-300">
                  {selectedField.irrigationStatus[lang]}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {detailMetrics.map((metric) => (
                <div key={metric.label} className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
                  <p className="text-[11px] text-muted-foreground">{metric.label}</p>
                  <p className={`text-lg font-semibold ${metric.tone}`}>{metric.value}</p>
                </div>
              ))}
            </div>

            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-400" />
                {strings.alerts}
              </p>
              <div className="space-y-2">
                {selectedField.alerts.length === 0 ? (
                  <p className="text-xs text-muted-foreground">{strings.noAlerts}</p>
                ) : (
                  selectedField.alerts.map((alert) => (
                    <div key={alert.id} className={`rounded-lg px-3 py-2 text-xs ${severityStyles[alert.severity]}`}>
                      <div className="flex items-center justify-between">
                        <span>{alert[lang]}</span>
                        <Badge variant="secondary" className="bg-black/20 border-white/10 text-[10px]">
                          {strings.severity[alert.severity]}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{strings.map2dTitle}</CardTitle>
          <CardDescription>{strings.map2dDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <SatelliteMap
            height="420px"
            showControls
            onLocationSelect={(lat, lng) => console.log("selected", lat, lng)}
            language={lang}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="h-5 w-5 text-green-500" />
              {strings.ndviCardTitle}
            </CardTitle>
            <CardDescription>{strings.ndviCardDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {FIELD_ANALYTICS_DEMO.map((field) => (
              <div key={field.id} className="flex items-center justify-between text-sm">
                <span>{field.name[lang]}</span>
                <Badge variant="secondary" className="bg-emerald-500/20 text-emerald-300">
                  {(field.ndvi * 100).toFixed(0)}%
                </Badge>
              </div>
            ))}
            <Button className="w-full" size="sm">
              <Eye className="h-4 w-4 mr-2" />
              {strings.viewAnalysis}
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <TrendingUp className="h-5 w-5 text-blue-500" />
              {strings.weatherCardTitle}
            </CardTitle>
            <CardDescription>{strings.weatherCardDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span>{lang === "ar" ? "درجة الحرارة" : "Temperature"}</span>
              <span className="text-blue-400">28°C</span>
            </div>
            <div className="flex justify-between">
              <span>{lang === "ar" ? "الرطوبة" : "Humidity"}</span>
              <span className="text-blue-400">65%</span>
            </div>
            <div className="flex justify-between">
              <span>{lang === "ar" ? "الأمطار (7 أيام)" : "Rainfall (7d)"}</span>
              <span className="text-blue-400">12mm</span>
            </div>
            <div className="flex justify-between">
              <span>{lang === "ar" ? "سرعة الرياح" : "Wind speed"}</span>
              <span className="text-blue-400">8 km/h</span>
            </div>
            <Button className="w-full" size="sm" variant="outline">
              <MapPin className="h-4 w-4 mr-2" />
              {strings.forecast}
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-orange-500" />
              {strings.alertsCardTitle}
            </CardTitle>
            <CardDescription>{strings.alertsCardDesc}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {FIELD_ANALYTICS_DEMO.flatMap((field) => field.alerts.map((alert) => ({ field, alert }))).map(({ field, alert }) => (
              <div key={`${field.id}-${alert.id}`} className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-3">
                <p className="text-sm font-medium text-orange-300">{field.name[lang]}</p>
                <p className="text-xs text-muted-foreground mt-1">{alert[lang]}</p>
              </div>
            ))}
            <Button className="w-full" size="sm" variant="outline">
              {strings.viewAlerts}
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{strings.quickActions}</CardTitle>
          <CardDescription>{strings.quickActionsDesc}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {strings.actions.map((action, index) => {
              const Icon = [Activity, TrendingUp, AlertTriangle, Download][index]
              return (
                <Button key={action} variant="outline" className="h-20 flex-col gap-2">
                  <Icon className="h-6 w-6" />
                  <span className="text-xs">{action}</span>
                </Button>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
