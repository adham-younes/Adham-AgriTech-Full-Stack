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

export default function NewFieldPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const farmIdParam = searchParams.get("farm_id")

  const [loading, setLoading] = useState(false)
  const [farms, setFarms] = useState<any[]>([])
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [boundary, setBoundary] = useState<Polygon>(null)
  const [autoAreaMeters, setAutoAreaMeters] = useState<number | null>(null)
  const [areaEdited, setAreaEdited] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    farm_id: farmIdParam || "",
    area: "",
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
      area: "المساحة (فدان)",
      areaPlaceholder: "0",
      cropType: "نوع المحصول",
      cropPlaceholder: "قمح، ذرة، قطن، إلخ",
      soilType: "نوع التربة",
      soilPlaceholder: "طينية، رملية، إلخ",
      boundary: "حدد حدود الحقل على الخريطة",
      areaAuto: "تم احتساب المساحة تلقائياً من الخريطة (يمكن تعديلها يدوياً إذا لزم الأمر).",
      cancel: "إلغاء",
      save: "حفظ الحقل",
      saving: "جاري الحفظ...",
      boundaryRequired: "يرجى رسم حدود الحقل قبل الحفظ.",
      successRedirect: "/dashboard/fields",
    },
    en: {
      title: "Add New Field",
      back: "Back",
      name: "Field Name",
      namePlaceholder: "Enter field name",
      farm: "Farm",
      selectFarm: "Select farm",
      area: "Area (feddan)",
      areaPlaceholder: "0",
      cropType: "Crop Type",
      cropPlaceholder: "Wheat, Corn, Cotton, etc.",
      soilType: "Soil Type",
      soilPlaceholder: "Clay, Sandy, etc.",
      boundary: "Draw the field boundary on the map",
      areaAuto: "Area is calculated automatically from the polygon. Adjust manually if needed.",
      cancel: "Cancel",
      save: "Save Field",
      saving: "Saving...",
      boundaryRequired: "Please draw the field boundary before saving.",
      successRedirect: "/dashboard/fields",
    },
  } as const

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

      // Build insert payload
      const payload: Record<string, unknown> = {
        user_id: user.id,
        farm_id: formData.farm_id,
        name: formData.name,
        area: Number.parseFloat(formData.area),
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

  useEffect(() => {
    if (!areaEdited && autoAreaMeters) {
      const feddan = autoAreaMeters / 4200
      setFormData((prev) => ({
        ...prev,
        area: feddan.toFixed(2),
      }))
    }
  }, [autoAreaMeters, areaEdited])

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

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="area">{t[lang].area}</Label>
              <Input
                id="area"
                type="number"
                step="0.01"
                value={formData.area}
                onChange={(e) => {
                  setAreaEdited(true)
                  setFormData({ ...formData, area: e.target.value })
                }}
                placeholder={t[lang].areaPlaceholder}
                required
              />
              {autoAreaMeters && (
                <p className="text-xs text-muted-foreground">
                  {lang === "ar"
                    ? `المساحة المحسوبة: ${(autoAreaMeters / 10_000).toFixed(2)} هكتار`
                    : `Calculated area: ${(autoAreaMeters / 10_000).toFixed(2)} hectares`}
                </p>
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
