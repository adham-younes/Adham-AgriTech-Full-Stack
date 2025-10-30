"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { HubAlert } from "@/lib/hub/field-data-hub"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, Check, CheckCheck, Info, Droplets, Sprout, Cloud, RefreshCcw } from "lucide-react"

interface AlertsResponse {
  alerts: HubAlert[]
  generatedAt: string
}

export default function NotificationsPage() {
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [alerts, setAlerts] = useState<HubAlert[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAlerts = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch("/api/field-data/alerts")
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("auth")
        }
        throw new Error("request")
      }
      const data: AlertsResponse = await response.json()
      setAlerts(data.alerts)
    } catch (err) {
      console.error("[hub] Failed to load alerts", err)
      setError((err as Error).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAlerts()
  }, [loadAlerts])

  const t = {
    ar: {
      title: "الإشعارات",
      subtitle: "تابع آخر التحديثات والتنبيهات",
      markAllRead: "تعليم الكل كمقروء",
      noNotifications: "لا توجد إشعارات",
      unread: "غير مقروء",
      read: "مقروء",
      refresh: "تحديث",
      types: {
        weather: "طقس",
        irrigation: "ري",
        soil: "تربة",
        crop: "محصول",
        system: "نظام",
      },
    },
    en: {
      title: "Notifications",
      subtitle: "Stay updated with latest alerts",
      markAllRead: "Mark All as Read",
      noNotifications: "No notifications",
      unread: "Unread",
      read: "Read",
      refresh: "Refresh",
      types: {
        weather: "Weather",
        irrigation: "Irrigation",
        soil: "Soil",
        crop: "Crop",
        system: "System",
      },
    },
  }

  const categorizedAlerts = useMemo(() => alerts, [alerts])

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "weather":
        return <Cloud className="h-5 w-5" />
      case "irrigation":
        return <Droplets className="h-5 w-5" />
      case "soil":
      case "crop":
        return <Sprout className="h-5 w-5" />
      default:
        return <Info className="h-5 w-5" />
    }
  }

  const markAlert = async (alert: HubAlert, status: "acknowledged" | "resolved") => {
    try {
      const response = await fetch("/api/field-data/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId: alert.id, source: alert.source, status }),
      })
      if (!response.ok) {
        throw new Error("update")
      }
      await loadAlerts()
    } catch (err) {
      console.error("[hub] Failed to update alert", err)
    }
  }

  const markAllAsRead = async () => {
    await Promise.all(
      alerts
        .filter((alert) => alert.status !== "acknowledged")
        .map((alert) => markAlert(alert, "acknowledged")),
    )
  }

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error === "auth") {
    return (
      <Card className="p-12 text-center">
        <p className="text-muted-foreground">Please sign in to view alerts.</p>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bell className="h-8 w-8 text-primary" />
            {t[lang].title}
          </h1>
          <p className="text-muted-foreground mt-1">{t[lang].subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadAlerts}>
            <RefreshCcw className="h-4 w-4 mr-2" />
            {t[lang].refresh}
          </Button>
          <Button variant="outline" size="sm" onClick={markAllAsRead}>
            <CheckCheck className="h-4 w-4 mr-2" />
            {t[lang].markAllRead}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
            {lang === "ar" ? "EN" : "ع"}
          </Button>
        </div>
      </div>

      {categorizedAlerts.length === 0 ? (
        <Card className="p-12 text-center">
          <Bell className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">{t[lang].noNotifications}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {categorizedAlerts.map((alert) => (
            <Card
              key={alert.id}
              className={`p-4 transition-colors ${alert.status !== "acknowledged" ? "bg-primary/5 border-primary/20" : ""}`}
            >
              <div className="flex items-start gap-4">
                <div className={`p-2 rounded-lg ${alert.status !== "acknowledged" ? "bg-primary/10" : "bg-muted"}`}>
                  {getTypeIcon(alert.source)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <div>
                      <h3 className="font-semibold">{alert.title}</h3>
                      {alert.fieldName && (
                        <p className="text-xs text-muted-foreground">Field: {alert.fieldName}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant="outline" className="capitalize">
                        {alert.severity}
                      </Badge>
                      {alert.status !== "acknowledged" && (
                        <Button variant="ghost" size="sm" onClick={() => markAlert(alert, "acknowledged")}>
                          <Check className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">{alert.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(alert.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
