"use client"

import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import { createBrowserClient } from "@supabase/ssr"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useTranslation } from "@/lib/i18n/use-language"
import { formatDateTimeLocale } from "@/lib/utils/date"
import { getCropByNameOrId, getSoilTypeByNameOrId } from "@/lib/domain/crops"

type Lang = "ar" | "en"

export default function FieldDetailsPage() {
  const params = useParams()
  const { language, setLanguage } = useTranslation()
  const [field, setField] = useState<any | null>(null)
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<Lang>(language === "en" ? "en" : "ar")
  const [cropLabel, setCropLabel] = useState<{ ar?: string | null; en?: string | null } | null>(null)
  const [soilLabel, setSoilLabel] = useState<{ ar?: string | null; en?: string | null } | null>(null)
  const [metrics, setMetrics] = useState<{
    ndvi?: { latest: number | null; history: number[] }
    moisture?: { latest: number | null }
    temperature?: { latest: number | null }
    weather?: { latest: any | null; history: any[] }
  } | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  async function resolveDomainLabels(fieldData: any) {
    try {
      const cropName = typeof fieldData.crop_type === "string" ? fieldData.crop_type.trim() : ""
      const soilName = typeof fieldData.soil_type === "string" ? fieldData.soil_type.trim() : ""

      if (!cropName && !soilName) {
        setCropLabel(null)
        setSoilLabel(null)
        return
      }

      const [crop, soil] = await Promise.all([
        cropName ? getCropByNameOrId(supabase, { name: cropName }) : Promise.resolve(null),
        soilName ? getSoilTypeByNameOrId(supabase, { name: soilName }) : Promise.resolve(null),
      ])

      setCropLabel(crop ? { ar: crop.name_ar, en: crop.name_en } : null)
      setSoilLabel(soil ? { ar: soil.name_ar, en: soil.name_en } : null)
    } catch (error) {
      console.warn("[FieldDetails] Failed to resolve crop/soil labels:", error)
      setCropLabel(null)
      setSoilLabel(null)
    }
  }

  useEffect(() => {
    fetchField()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id])

  useEffect(() => {
    if (language === "ar" || language === "en") {
      setLang(language)
    }
  }, [language])

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const res = await fetch(`/api/fields/${params.id}/metrics`)
        if (!res.ok) return
        const payload = await res.json()
        setMetrics(payload)
      } catch (error) {
        console.warn("[FieldMetrics] Failed to load metrics", error)
      }
    }
    loadMetrics()
  }, [params.id])

  async function fetchField() {
    try {
      const { data, error } = await supabase
        .from("fields")
        .select("*, farms(name, location, latitude, longitude)")
        .eq("id", params.id)
        .maybeSingle()

      if (error) throw error
      setField(data ?? null)
      if (data) {
        void resolveDomainLabels(data)
      } else {
        setCropLabel(null)
        setSoilLabel(null)
      }
    } catch (error) {
      console.error("[v0] Error fetching field details:", error)
      setField(null)
    } finally {
      setLoading(false)
    }
  }

  const t = {
    ar: {
      back: "رجوع",
      title: "تفاصيل الحقل",
      farm: "المزرعة",
      location: "الموقع",
      area: "المساحة",
      cropType: "نوع المحصول",
      soilType: "نوع التربة",
      coordinates: "الإحداثيات",
      ndvi: "مؤشر NDVI",
      moisture: "رطوبة المحصول",
      lastReading: "آخر قراءة",
      notFound: "لم يتم العثور على هذا الحقل",
    },
    en: {
      back: "Back",
      title: "Field Details",
      farm: "Farm",
      location: "Location",
      area: "Area",
      cropType: "Crop Type",
      soilType: "Soil Type",
      coordinates: "Coordinates",
      ndvi: "NDVI",
      moisture: "Crop moisture",
      lastReading: "Last reading",
      notFound: "Field not found",
    },
  } as const

  const parseMaybeNumber = (value: unknown) =>
    typeof value === "string"
      ? Number.parseFloat(value)
      : typeof value === "number"
        ? value
        : null

  if (loading) {
    return <div className="flex items-center justify-center py-12">...</div>
  }

  if (!field) {
    return (
      <div className="space-y-4">
        <Link href="/dashboard/fields">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <p className="text-muted-foreground">{t[lang].notFound}</p>
      </div>
    )
  }

  const areaFeddan = (() => {
    const feddan = parseMaybeNumber(field.area)
    return feddan != null ? feddan.toFixed(2) : "--"
  })()

  const ndviDisplay = (() => {
    const ndvi =
      metrics?.ndvi?.latest ??
      parseMaybeNumber(field.last_ndvi ?? field.ndvi_score ?? field.last_ndvi_score)
    return ndvi != null ? ndvi.toFixed(2) : "--"
  })()

  const moistureDisplay = (() => {
    const moisture =
      metrics?.moisture?.latest ??
      parseMaybeNumber(field.last_moisture ?? field.moisture_index ?? field.last_moisture_index)
    return moisture != null ? `${moisture.toFixed(1)}%` : "--"
  })()

  const temperatureDisplay = (() => {
    const temp =
      metrics?.temperature?.latest ??
      parseMaybeNumber(field.last_temperature ?? field.temperature_c ?? field.last_temperature_c)
    return temp != null ? `${temp.toFixed(1)}°C` : "--"
  })()

  const lastReadingDisplay = (() => {
    const ts = field.last_reading_at
    if (!ts) return "--"
    return (
      formatDateTimeLocale(ts, lang === "ar" ? "ar-EG" : "en-US", { dateStyle: "short", timeStyle: "short" }, "--") ||
      "--"
    )
  })()

  const farm = field.farms?.[0] ?? field.farms ?? null

  const ndviTrend = (() => {
    if (metrics?.ndvi?.history?.length) {
      return metrics.ndvi.history
    }
    const base = parseMaybeNumber(field.last_ndvi ?? field.ndvi_score) ?? 0.38
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    return [base - 0.05, base - 0.02, base, base + 0.02, base + 0.01].map((v) =>
      clamp(Number.isFinite(v) ? Number(v.toFixed(2)) : base),
    )
  })()

  const moistureTrend = (() => {
    const base = parseMaybeNumber(field.last_moisture ?? field.moisture_index) ?? 42
    return [base - 3, base - 1, base, base + 2, base - 2].map((v) =>
      Math.max(0, Number.isFinite(v) ? Number(v.toFixed(1)) : base),
    )
  })()

  const latestWeather = metrics?.weather?.latest

  const displayCropType = (() => {
    if (cropLabel) {
      return lang === "ar" ? cropLabel.ar ?? cropLabel.en ?? field.crop_type ?? "--" : cropLabel.en ?? cropLabel.ar ?? field.crop_type ?? "--"
    }
    return field.crop_type ?? "--"
  })()

  const displaySoilType = (() => {
    if (soilLabel) {
      return lang === "ar" ? soilLabel.ar ?? soilLabel.en ?? field.soil_type ?? "--" : soilLabel.en ?? soilLabel.ar ?? field.soil_type ?? "--"
    }
    return field.soil_type ?? "--"
  })()

  const recommendedAction = (() => {
    const ndvi = metrics?.ndvi?.latest ?? parseMaybeNumber(field.last_ndvi ?? field.ndvi_score)
    const moisture = metrics?.moisture?.latest ?? parseMaybeNumber(field.last_moisture ?? field.moisture_index)
    const temp = metrics?.temperature?.latest ?? parseMaybeNumber(field.last_temperature ?? field.temperature_c)
    const rainComing =
      metrics?.weather?.history?.some((wx) => {
        const p = parseMaybeNumber(wx.precipitation)
        return p != null && p >= 3
      }) ?? false

    if (moisture != null && moisture < 25 && !rainComing) {
      return lang === "ar"
        ? "ري خلال 24 ساعة بجرعة خفيفة لأن الرطوبة منخفضة ولا توجد أمطار متوقعة."
        : "Irrigate within 24h (light dose). Moisture is low and no rain is expected."
    }
    if (ndvi != null && ndvi < 0.3) {
      return lang === "ar"
        ? "مؤشر NDVI منخفض: راجع صورة القمر الصناعي وحدد بقع الإجهاد، ثم نفّذ ري تصحيحي."
        : "NDVI is low: inspect latest imagery for stressed zones and run a corrective irrigation."
    }
    if (temp != null && temp > 36) {
      return lang === "ar"
        ? "درجات حرارة مرتفعة: جدولة ري مبكر صباحاً أو مساءً لتقليل الإجهاد الحراري."
        : "High canopy temp: schedule irrigation early morning/evening to reduce heat stress."
    }
    if (rainComing) {
      return lang === "ar"
        ? "أمطار متوقعة: أَجّل الري 12–24 ساعة وراقب الرطوبة بعد الهطول."
        : "Rain expected: delay irrigation 12–24h and re-check soil moisture after rainfall."
    }
    return lang === "ar"
      ? "لا تنبيهات حرجة حالياً. تابع المراقبة وحدّث الحدود إذا تغيرت مساحة الحقل."
      : "No critical actions now. Keep monitoring; update the boundary if the field shape changes."
  })()

  const ndviTimelineLabels = (() => {
    const locale = lang === "ar" ? "ar-EG" : "en-US"
    const historyDates: string[] = []
    if (metrics?.weather?.history?.length) {
      metrics.weather.history.slice(0, ndviTrend.length).forEach((wx: any) => {
        if (wx?.date) {
          const label =
            formatDateTimeLocale(wx.date, locale, { dateStyle: "short" }, "") ||
            ""
          if (label) historyDates.push(label)
        }
      })
    } else if (field.last_reading_at) {
      const baseLabel =
        formatDateTimeLocale(field.last_reading_at, locale, { dateStyle: "short" }, "") ||
        ""
      if (baseLabel) {
        // Repeat the same date across the bars to keep layout stable when we only have a single reading
        return Array.from({ length: ndviTrend.length }, () => baseLabel)
      }
    }
    if (!historyDates.length) return []
    // If we have fewer labels than bars, pad with empty strings
    while (historyDates.length < ndviTrend.length) {
      historyDates.push("")
    }
    return historyDates.slice(0, ndviTrend.length)
  })()

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/fields">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{field.name}</h1>
            <p className="text-muted-foreground">{t[lang].title}</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            const next = lang === "ar" ? "en" : "ar"
            setLang(next)
            setLanguage(next)
          }}
        >
          {lang === "ar" ? "EN" : "ع"}
        </Button>
      </div>

      {/* بلاطات مدمجة صغيرة */}
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4 bg-emerald-950/60 border-emerald-800/60">
          <p className="text-xs text-emerald-200/80">{lang === "ar" ? "الحقل" : "Field"}</p>
          <p className="text-xl font-semibold text-emerald-100">{field.name}</p>
          <p className="text-sm text-emerald-200/70 mt-1">
            {t[lang].farm}: {farm?.name ?? "--"}
          </p>
        </Card>

        <Card className="p-4 bg-blue-950/60 border-blue-800/60">
          <p className="text-xs text-blue-200/80">{t[lang].area}</p>
          <p className="text-xl font-semibold text-blue-100">
            {areaFeddan} {lang === "ar" ? "فدان" : "feddans"}
          </p>
          <p className="text-xs text-blue-200/70 mt-1">{displayCropType}</p>
        </Card>

        <Card className="p-4 bg-amber-950/60 border-amber-800/60">
          <p className="text-xs text-amber-200/80">{lang === "ar" ? "الموقع" : "Location"}</p>
          <p className="text-sm font-mono text-amber-50">
            {field.latitude != null && field.longitude != null
              ? `${Number(field.latitude).toFixed(5)}, ${Number(field.longitude).toFixed(5)}`
              : "--"}
          </p>
          {farm?.location && <p className="text-xs text-amber-200/70 mt-1">{farm.location}</p>}
        </Card>

        <Card className="p-4 bg-slate-900/70 border-slate-800/70">
          <p className="text-xs text-slate-200/80">{lang === "ar" ? "التربة" : "Soil"}</p>
          <p className="text-lg font-semibold text-slate-50">{displaySoilType}</p>
          <p className="text-xs text-slate-300/70 mt-1">
            {lang === "ar" ? "آخر قراءة" : "Last"}: {lastReadingDisplay}
          </p>
        </Card>
      </div>

      {/* مؤشرات بألوان */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="p-4 border-emerald-700/40 bg-emerald-900/40">
          <p className="text-xs text-emerald-200/80">{t[lang].ndvi}</p>
          <p className="text-3xl font-bold text-emerald-100">{ndviDisplay}</p>
          <div className="mt-2 flex items-end gap-1 text-[10px] text-emerald-50/80">
            {ndviTrend.map((v, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <div key={idx} className="w-full rounded bg-emerald-500/25" style={{ height: `${20 + v * 60}px` }} />
            ))}
          </div>
        </Card>

        <Card className="p-4 border-sky-700/40 bg-sky-900/40">
          <p className="text-xs text-sky-200/80">{t[lang].moisture}</p>
          <p className="text-3xl font-bold text-sky-100">{moistureDisplay}</p>
          <div className="mt-2 flex items-end gap-1 text-[10px] text-sky-50/80">
            {moistureTrend.map((v, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <div key={idx} className="w-full rounded bg-sky-500/30" style={{ height: `${20 + v}px` }} />
            ))}
          </div>
        </Card>

        <Card className="p-4 border-amber-700/40 bg-amber-900/40">
          <p className="text-xs text-amber-200/80">{lang === "ar" ? "حرارة الغطاء" : "Canopy temp"}</p>
          <p className="text-3xl font-bold text-amber-100">{temperatureDisplay}</p>
          {latestWeather?.condition && (
            <p className="text-[11px] text-amber-100/80 mt-1">
              {lang === "ar" ? "طقس: " : "Weather: "}
              {latestWeather.condition}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-4 border-emerald-700/40 bg-gradient-to-br from-emerald-900/30 via-slate-900/20 to-slate-950">
          <p className="text-sm text-emerald-100/80">{lang === "ar" ? "اتجاه NDVI" : "NDVI trend"}</p>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-bold text-emerald-200">{ndviDisplay}</span>
            <span className="text-xs text-emerald-100/70">
              {lang === "ar" ? "آخر قراءة" : "latest"}
            </span>
          </div>
          <div className="mt-3 flex items-end gap-2 text-xs text-emerald-100/80">
            {ndviTrend.map((v, idx) => (
              // eslint-disable-next-line react/no-array-index-key
              <div
                key={idx}
                className="h-12 w-full rounded bg-emerald-500/20"
                style={{ height: `${20 + v * 60}px` }}
                title={`${v}`}
              />
            ))}
          </div>
          {ndviTimelineLabels.length > 0 && (
            <div className="mt-2 grid grid-cols-5 gap-1 text-[10px] text-emerald-100/70">
              {ndviTimelineLabels.map((label, idx) => (
                // eslint-disable-next-line react/no-array-index-key
                <span key={idx} className="truncate text-center">
                  {label}
                </span>
              ))}
            </div>
          )}
          {metrics?.ndvi?.latest == null && (
            <p className="mt-3 text-xs text-amber-200">
              {lang === "ar" ? "لا توجد قراءات تاريخية بعد." : "No historical readings yet."}
            </p>
          )}
        </Card>

        <Card className="p-4 border-primary/50 bg-gradient-to-br from-primary/20 via-slate-900/20 to-slate-950">
          <p className="text-sm text-primary-100/90">{lang === "ar" ? "إجراء مقترح" : "Suggested action"}</p>
          <p className="mt-3 text-base text-primary-50/90 leading-relaxed">{recommendedAction}</p>
          {latestWeather?.condition && (
            <p className="mt-2 text-[11px] text-muted-foreground">
              {lang === "ar" ? "حالة الطقس الأخيرة: " : "Last weather: "}
              {latestWeather.condition} · {(latestWeather.temperature ?? "--") as any}°C ·{" "}
              {latestWeather.humidity ?? "--"}%
            </p>
          )}
        </Card>
      </div>
    </div>
  )
}
