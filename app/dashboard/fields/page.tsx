"use client"

import { useEffect, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Plus, Loader2 } from "lucide-react"
import Link from "next/link"
import { useTranslation } from "@/lib/i18n/use-language"
import { formatDateTimeLocale } from "@/lib/utils/date"

export default function FieldsPage() {
  const { language, setLanguage } = useTranslation()
  const [fields, setFields] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [lang, setLang] = useState<"ar" | "en">(language === "en" ? "en" : "ar")
  const [filterCritical, setFilterCritical] = useState(false)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  useEffect(() => {
    if (language === "ar" || language === "en") {
      setLang(language)
    }
  }, [language])

  useEffect(() => {
    fetchFields()
  }, [])

  async function fetchFields() {
    try {
      setLoading(true)
      const response = await fetch('/api/fields', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.ok) {
        if (response.status === 401) {
          console.warn('[Fields] Not authenticated')
          setFields([])
          return
        }
        throw new Error(`Failed to fetch fields: ${response.status}`)
      }

      const data = await response.json()
      setFields(data.fields || [])
    } catch (error) {
      console.error("[Fields] Error fetching fields:", error)
      setFields([])
    } finally {
      setLoading(false)
    }
  }

  const t = {
    ar: {
      title: "الحقول",
      addField: "إضافة حقل جديد",
      noFields: "لا توجد حقول",
      noFieldsDesc: "ابدأ بإضافة حقل جديد",
      area: "المساحة",
      farm: "المزرعة",
      cropType: "نوع المحصول",
      ndvi: "مؤشر NDVI",
      moisture: "رطوبة المحصول",
      lastReading: "آخر قراءة",
      criticalOnly: "الحالات الحرجة",
    },
    en: {
      title: "Fields",
      addField: "Add New Field",
      noFields: "No Fields",
      noFieldsDesc: "Start by adding a new field",
      area: "Area",
      farm: "Farm",
      cropType: "Crop Type",
      ndvi: "NDVI",
      moisture: "Crop moisture",
      lastReading: "Last reading",
      criticalOnly: "Critical only",
    },
  } as const

  const parseMaybeNumber = (value: unknown) =>
    typeof value === "string"
      ? Number.parseFloat(value)
      : typeof value === "number"
        ? value
        : null

  const decoratedFields = fields.map((field) => {
    const ndvi = parseMaybeNumber((field as any).last_ndvi ?? (field as any).ndvi_score)
    const moisture = parseMaybeNumber((field as any).last_moisture ?? (field as any).moisture_index)
    const heat = parseMaybeNumber((field as any).last_temperature ?? (field as any).temperature_c)
    const critical =
      (ndvi != null && ndvi < 0.3) || (moisture != null && moisture < 25) || (heat != null && heat > 36)
    const badgeColor =
      ndvi == null
        ? "bg-slate-600"
        : ndvi < 0.3
          ? "bg-red-600"
          : ndvi < 0.4
            ? "bg-amber-500"
            : "bg-emerald-600"
    return { ...field, ndvi, moisture, heat, critical, badgeColor }
  })

  const visibleFields = filterCritical ? decoratedFields.filter((f) => f.critical) : decoratedFields

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">{t[lang].title}</h1>
        <div className="flex items-center gap-2">
          <Button
            variant={filterCritical ? "default" : "outline"}
            size="sm"
            onClick={() => setFilterCritical((v) => !v)}
          >
            {t[lang].criticalOnly}
          </Button>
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
          <Link href="/dashboard/fields/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              {t[lang].addField}
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : visibleFields.length === 0 ? (
        <Card className="p-12 text-center">
          <div className="mx-auto max-w-md space-y-4">
            <h3 className="text-xl font-semibold">{t[lang].noFields}</h3>
            <p className="text-muted-foreground">{t[lang].noFieldsDesc}</p>
            <Link href="/dashboard/fields/new">
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                {t[lang].addField}
              </Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleFields.map((field) => {
            const displayArea = (() => {
              const feddan = parseMaybeNumber(field.area)
              return feddan != null ? feddan.toFixed(2) : "--"
            })()

            const displayNdvi = (() => {
              const ndvi = field.ndvi
              return ndvi != null ? ndvi.toFixed(2) : "--"
            })()

            const displayMoisture = (() => {
              const moisture = field.moisture
              return moisture != null ? `${moisture.toFixed(1)}%` : "--"
            })()

            const displayLastReading = (() => {
              const ts = (field as any).last_reading_at
              if (!ts) return "--"
              const formatted = formatDateTimeLocale(
                ts,
                lang === "ar" ? "ar-EG" : "en-US",
                { dateStyle: "short", timeStyle: "short" },
                "--",
              )
              return formatted || "--"
            })()

            return (
              <Link key={field.id} href={`/dashboard/fields/${field.id}`}>
                <Card className="relative p-6 hover:border-primary transition-colors cursor-pointer">
                  <span
                    className={`absolute right-4 top-4 h-2 w-2 rounded-full ${field.badgeColor}`}
                    title={field.ndvi != null ? `NDVI ${field.ndvi.toFixed(2)}` : "NDVI --"}
                  />
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-xl font-semibold mb-1">{field.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t[lang].farm}: {field.farms?.name}
                      </p>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t[lang].area}:</span>
                        <span className="font-semibold">
                          {displayArea} {lang === "ar" ? "فدان" : "feddans"}
                        </span>
                      </div>
                      {field.crop_type && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">{t[lang].cropType}:</span>
                          <span>{field.crop_type}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t[lang].ndvi}:</span>
                        <span className="font-semibold">{displayNdvi}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t[lang].moisture}:</span>
                        <span className="font-semibold">{displayMoisture}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">{t[lang].lastReading}:</span>
                        <span className="font-normal text-xs">{displayLastReading}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
