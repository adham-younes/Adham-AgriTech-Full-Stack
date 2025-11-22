"use client"

import { useEffect, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { analyticsService, type SoilCropData } from "@/services/analytics"
import { useTranslation } from "@/lib/i18n/use-language"
import { Activity, Droplets, Sprout, Thermometer } from "lucide-react"
import { cn } from "@/lib/utils"

interface SoilCropAnalyticsProps {
    fieldId: string
}

export function SoilCropAnalytics({ fieldId }: SoilCropAnalyticsProps) {
    const { t } = useTranslation()
    const [data, setData] = useState<SoilCropData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function loadData() {
            try {
                const result = await analyticsService.getFieldAnalytics(fieldId)
                setData(result)
            } catch (error) {
                console.error("Failed to load analytics:", error)
            } finally {
                setLoading(false)
            }
        }

        if (fieldId) {
            loadData()
        }
    }, [fieldId])

    if (loading) {
        return (
            <Card className="glass-card h-full animate-pulse">
                <CardHeader>
                    <div className="h-6 w-1/3 rounded bg-white/10" />
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 gap-4">
                        {[1, 2, 3, 4].map((i) => (
                            <div key={i} className="h-24 rounded-xl bg-white/5" />
                        ))}
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (!data) return null

    const getHealthColor = (score: number) => {
        if (score >= 75) return { text: "text-emerald-400", bg: "bg-emerald-400/10", border: "border-emerald-400/20" }
        if (score >= 50) return { text: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" }
        return { text: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" }
    }

    const getNdviColor = (ndvi: number) => {
        if (ndvi >= 0.6) return { text: "text-primary", bg: "bg-primary/10", border: "border-primary/20" }
        if (ndvi >= 0.3) return { text: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" }
        return { text: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" }
    }

    const getMoistureColor = (moisture: number) => {
        if (moisture >= 60) return { text: "text-blue-400", bg: "bg-blue-400/10", border: "border-blue-400/20" }
        if (moisture >= 30) return { text: "text-yellow-400", bg: "bg-yellow-400/10", border: "border-yellow-400/20" }
        return { text: "text-red-400", bg: "bg-red-400/10", border: "border-red-400/20" }
    }

    const healthStyle = getHealthColor(data.healthScore)
    const ndviStyle = getNdviColor(data.ndvi)
    const moistureStyle = getMoistureColor(data.moisture)

    const metrics = [
        {
            label: t("analytics.health_score"),
            value: `${data.healthScore}%`,
            icon: Activity,
            color: healthStyle.text,
            bg: healthStyle.bg,
            border: healthStyle.border,
        },
        {
            label: t("analytics.ndvi"),
            value: data.ndvi.toFixed(2),
            icon: Sprout,
            color: ndviStyle.text,
            bg: ndviStyle.bg,
            border: ndviStyle.border,
        },
        {
            label: t("analytics.moisture"),
            value: `${data.moisture}%`,
            icon: Droplets,
            color: moistureStyle.text,
            bg: moistureStyle.bg,
            border: moistureStyle.border,
        },
        {
            label: t("analytics.temperature"),
            value: `${data.temperature}°C`,
            icon: Thermometer,
            color: "text-orange-400",
            bg: "bg-orange-400/10",
            border: "border-orange-400/20",
        },
    ]

    return (
        <Card className="glass-card h-full border-white/10">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg font-semibold text-white">
                    <Sprout className="h-5 w-5 text-primary" />
                    {t("analytics.soil_crop_title")}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-2 gap-4">
                    {metrics.map((metric) => (
                        <div
                            key={metric.label}
                            className={cn(
                                "flex flex-col gap-2 rounded-xl border p-4 transition-all hover:scale-105",
                                metric.bg,
                                metric.border,
                            )}
                        >
                            <div className="flex items-center justify-between">
                                <metric.icon className={cn("h-5 w-5", metric.color)} />
                                <span className={cn("text-xs font-medium opacity-70", metric.color)}>
                                    {metric.label}
                                </span>
                            </div>
                            <span className="text-2xl font-bold text-white">{metric.value}</span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
