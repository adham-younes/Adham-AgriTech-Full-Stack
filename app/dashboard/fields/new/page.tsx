"use client"

import type React from "react"

import { useState, useEffect, useMemo } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import dynamic from "next/dynamic"

const FieldBoundaryEditor = dynamic(
  () => import("@/components/maps/field-boundary-editor").then((mod) => mod.FieldBoundaryEditor),
  { ssr: false },
)

type Polygon = GeoJSON.Polygon | null

const SQUARE_METERS_PER_FEDDAN = 4200
const SQUARE_METERS_PER_HECTARE = 10_000

export default function NewFieldPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const farmIdParam = searchParams.get("farm_id")

  const [loading, setLoading] = useState(false)
  const [farms, setFarms] = useState<any[]>([])
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [boundary, setBoundary] = useState<Polygon>(null)
  const [autoAreaMeters, setAutoAreaMeters] = useState<number | null>(null)
  const [useManualArea, setUseManualArea] = useState(false)
  const [manualArea, setManualArea] = useState("")
  const [formData, setFormData] = useState({
    name: "",
    farm_id: farmIdParam || "",
    crop_type: "",
    soil_type: "",
  })

  const supabase = useMemo(
    () =>
      createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      ),
    [],
  )

  useEffect(() => {
    fetchFarms()
  }, [])

  async function fetchFarms() {
    try {
      const { data, error } = await supabase.from("farms").select("id, name").order("name")

      if (error) throw error
      setFarms(data || [])
    } catch (error) {
      console.error("[v0] Error fetching farms:", error)
    }
  }

  const t = {
    ar: {
      title: "إضافة حقل جديد",
      back: "رجوع",
      name: "اسم الحقل",
      namePlaceholder: "أدخل اسم الحقل",
      farm: "المزرعة",
      selectFarm: "اختر المزرعة",
      areaCardTitle: "المساحة المحسوبة تلقائياً",
      areaCardSubtitle: "ارسم حدود الحقل وسيتم احتساب المساحة تلقائياً.",
      areaReady: "تم الحساب",
      areaWaiting: "ارسم الحدود لحساب المساحة",
      areaFeddan: "المساحة بالفدان",
      areaHectare: "المساحة بالهكتار",
      areaAutoHint: "سنستخدم القيمة المحسوبة تلقائياً بعد إنهاء الرسم.",
      manualEnable: "تعديل المساحة يدوياً",
      manualDisable: "اعتمد على القياس التلقائي",
      manualLabel: "أدخل المساحة (فدان)",
      manualPlaceholder: "مثال: 12.5",
      manualUnit: "سيتم استخدام هذه القيمة أثناء الحفظ.",
      manualHelp: "اكتب القيمة المؤكدة لديك بالفدان عند الحاجة.",
      areaSaveLabel: "سيتم حفظ {value} فدان لهذا الحقل.",
      cropType: "نوع المحصول",
      cropPlaceholder: "قمح، ذرة، قطن، إلخ",
      soilType: "نوع التربة",
      soilPlaceholder: "طينية، رملية، إلخ",
      boundary: "حدد حدود الحقل على الخريطة",
      areaAuto: "يتم احتساب المساحة تلقائياً من الخريطة ويمكن تعديلها من البطاقة أعلاه.",
      cancel: "إلغاء",
      save: "حفظ الحقل",
      saving: "جاري الحفظ...",
      boundaryRequired: "يرجى رسم حدود الحقل قبل الحفظ.",
      successRedirect: "/dashboard/fields",
      areaMissing: "يرجى رسم الحدود لحساب المساحة أو إدخالها يدوياً.",
      manualMissing: "يرجى إدخال قيمة المساحة بالفدان قبل الحفظ.",
    },
    en: {
      title: "Add New Field",
      back: "Back",
      name: "Field Name",
      namePlaceholder: "Enter field name",
      farm: "Farm",
      selectFarm: "Select farm",
      areaCardTitle: "Auto-calculated area",
      areaCardSubtitle: "Draw the boundary and we will measure the field automatically.",
      areaReady: "Ready",
      areaWaiting: "Draw boundary to calculate",
      areaFeddan: "Area (feddan)",
      areaHectare: "Area (hectare)",
      areaAutoHint: "We will rely on the calculated value once you finish drawing.",
      manualEnable: "Override manually",
      manualDisable: "Use calculated area",
      manualLabel: "Enter area (feddan)",
      manualPlaceholder: "e.g. 12.5",
      manualUnit: "This value overrides the calculated area.",
      manualHelp: "Only override if you have an official measurement.",
      areaSaveLabel: "{value} feddan will be stored for this field.",
      cropType: "Crop Type",
      cropPlaceholder: "Wheat, Corn, Cotton, etc.",
      soilType: "Soil Type",
      soilPlaceholder: "Clay, Sandy, etc.",
      boundary: "Draw the field boundary on the map",
      areaAuto: "Area is calculated automatically from the map. Use the card above to override it.",
      cancel: "Cancel",
      save: "Save Field",
      saving: "Saving...",
      boundaryRequired: "Please draw the field boundary before saving.",
      successRedirect: "/dashboard/fields",
      areaMissing: "Please draw the boundary or enter the area manually.",
      manualMissing: "Provide the manual area value before saving.",
    },
  } as const

  const autoAreaFeddan = useMemo(() => {
    if (!autoAreaMeters) return null
    return autoAreaMeters / SQUARE_METERS_PER_FEDDAN
  }, [autoAreaMeters])

  const autoAreaHectare = useMemo(() => {
    if (!autoAreaMeters) return null
    return autoAreaMeters / SQUARE_METERS_PER_HECTARE
  }, [autoAreaMeters])

  const finalAreaPreview = useMemo(() => {
    if (useManualArea) {
      if (!manualArea.trim()) return null
      const parsed = Number.parseFloat(manualArea)
      if (Number.isNaN(parsed)) return null
      return parsed.toFixed(2)
    }
    if (!autoAreaFeddan) return null
    return autoAreaFeddan.toFixed(2)
  }, [autoAreaFeddan, manualArea, useManualArea])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      if (!boundary) {
        alert(t[lang].boundaryRequired)
        setLoading(false)
        return
      }

      let resolvedAreaFeddan = autoAreaFeddan

      if (useManualArea) {
        const manualValue = manualArea.trim()
        const parsedManual = Number.parseFloat(manualValue)
        if (!manualValue || Number.isNaN(parsedManual)) {
          alert(t[lang].manualMissing)
          setLoading(false)
          return
        }
        resolvedAreaFeddan = parsedManual
      }

      if (resolvedAreaFeddan === null || Number.isNaN(resolvedAreaFeddan)) {
        alert(t[lang].areaMissing)
        setLoading(false)
        return
      }

      // Build insert payload
      const payload: Record<string, unknown> = {
        user_id: user.id,
        farm_id: formData.farm_id,
        name: formData.name,
        area: Number(resolvedAreaFeddan.toFixed(2)),
        crop_type: formData.crop_type || null,
        soil_type: formData.soil_type || null,
      }

      // store GeoJSON if column exists (boundary_coordinates)
      payload.boundary_coordinates = boundary

      // compute centroid + lat/lng if available in schema
      try {
        const ring = (boundary.coordinates?.[0] ?? []) as [number, number][]
        if (ring.length > 0) {
          const sum = ring.reduce((acc, [lng, lat]) => ({ lng: acc.lng + lng, lat: acc.lat + lat }), { lng: 0, lat: 0 })
          const cx = sum.lng / ring.length
          const cy = sum.lat / ring.length
          payload.centroid = { type: "Point", coordinates: [cx, cy] }
          payload.latitude = cy
          payload.longitude = cx
        }
      } catch {
        // ignore centroid failure silently
      }

      const { error } = await supabase.from("fields").insert(payload)

      if (error) throw error

      router.push(t[lang].successRedirect)
    } catch (error) {
      console.error("[v0] Error creating field:", error)
      alert(lang === "ar" ? "حدث خطأ أثناء إنشاء الحقل" : "Error creating field")
    } finally {
      setLoading(false)
    }
  }

  const boundaryInstructions = useMemo(
    () =>
      lang === "ar"
        ? "وضع أربع نقاط يدوياً (زوايا الحقل) على الخريطة بالترتيب. سيتم إغلاق المضلع تلقائياً عند النقطة الرابعة."
        : "Place four corner points manually on the map in order. The polygon closes automatically on the 4th point.",
    [lang],
  )

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/fields">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-3xl font-bold">{t[lang].title}</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => setLang(lang === "ar" ? "en" : "ar")}>
          {lang === "ar" ? "EN" : "ع"}
        </Button>
      </div>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="name">{t[lang].name}</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={t[lang].namePlaceholder}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="farm">{t[lang].farm}</Label>
            <Select
              value={formData.farm_id}
              onValueChange={(value) => setFormData({ ...formData, farm_id: value })}
              required
            >
              <SelectTrigger>
                <SelectValue placeholder={t[lang].selectFarm} />
              </SelectTrigger>
              <SelectContent>
                {farms.map((farm) => (
                  <SelectItem key={farm.id} value={farm.id}>
                    {farm.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-6">
            <div className="space-y-4 rounded-2xl border border-primary/20 bg-muted/30 p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <p className="text-base font-semibold">{t[lang].areaCardTitle}</p>
                  <p className="text-sm text-muted-foreground">{t[lang].areaCardSubtitle}</p>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    autoAreaMeters ? "text-emerald-600" : "text-amber-600"
                  }`}
                >
                  {autoAreaMeters ? t[lang].areaReady : t[lang].areaWaiting}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-background/70 p-3 shadow-inner">
                  <p className="text-xs text-muted-foreground">{t[lang].areaFeddan}</p>
                  <p className="text-2xl font-bold">{autoAreaFeddan ? autoAreaFeddan.toFixed(2) : "—"}</p>
                </div>
                <div className="rounded-xl bg-background/70 p-3 shadow-inner">
                  <p className="text-xs text-muted-foreground">{t[lang].areaHectare}</p>
                  <p className="text-2xl font-bold">{autoAreaHectare ? autoAreaHectare.toFixed(2) : "—"}</p>
                </div>
              </div>
              {finalAreaPreview && (
                <p className="text-sm text-muted-foreground">
                  {t[lang].areaSaveLabel.replace("{value}", finalAreaPreview)}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setUseManualArea((prev) => !prev)}
                >
                  {useManualArea ? t[lang].manualDisable : t[lang].manualEnable}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {useManualArea ? t[lang].manualHelp : t[lang].areaAutoHint}
                </span>
              </div>
              {useManualArea && (
                <div className="grid gap-2 md:grid-cols-[max-content,1fr] md:items-center">
                  <Label htmlFor="manual-area" className="text-sm font-medium">
                    {t[lang].manualLabel}
                  </Label>
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      id="manual-area"
                      type="number"
                      min="0"
                      step="0.01"
                      inputMode="decimal"
                      value={manualArea}
                      onChange={(e) => setManualArea(e.target.value)}
                      placeholder={t[lang].manualPlaceholder}
                      className="sm:max-w-[200px]"
                    />
                    <span className="text-xs text-muted-foreground">{t[lang].manualUnit}</span>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="crop_type">{t[lang].cropType}</Label>
              <Input
                id="crop_type"
                value={formData.crop_type}
                onChange={(e) => setFormData({ ...formData, crop_type: e.target.value })}
                placeholder={t[lang].cropPlaceholder}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="soil_type">{t[lang].soilType}</Label>
            <Textarea
              id="soil_type"
              value={formData.soil_type}
              onChange={(e) => setFormData({ ...formData, soil_type: e.target.value })}
              placeholder={t[lang].soilPlaceholder}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label>{t[lang].boundary}</Label>
            <FieldBoundaryEditor
              lang={lang}
              value={boundary}
              onChange={setBoundary}
              onAreaChange={setAutoAreaMeters}
              initialCenter={undefined}
              height={420}
              enforceFourPoints
            />
            <p className="text-xs text-muted-foreground">{boundaryInstructions}</p>
            <p className="text-xs text-muted-foreground">{t[lang].areaAuto}</p>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <Link href="/dashboard/fields" className="flex-1">
              <Button type="button" variant="outline" className="w-full bg-transparent">
                {t[lang].cancel}
              </Button>
            </Link>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t[lang].saving}
                </>
              ) : (
                t[lang].save
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
