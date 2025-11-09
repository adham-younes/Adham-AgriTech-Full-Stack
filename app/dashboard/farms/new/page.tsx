"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ArrowLeft, Loader2 } from "lucide-react"
import Link from "next/link"
import dynamic from "next/dynamic"

const SatelliteMap = dynamic(() => import("@/components/satellite-map").then((mod) => mod.SatelliteMap), {
  ssr: false,
})

export default function NewFarmPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    location: "",
    total_area: "",
    latitude: "",
    longitude: "",
  })

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const mapCenter = useMemo(() => {
    const lat = Number.parseFloat(formData.latitude)
    const lng = Number.parseFloat(formData.longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return undefined
    }
    return [lat, lng] as [number, number]
  }, [formData.latitude, formData.longitude])

  const t = {
    ar: {
      title: "إضافة مزرعة جديدة",
      back: "رجوع",
      name: "اسم المزرعة",
      namePlaceholder: "أدخل اسم المزرعة",
      description: "الوصف",
      descriptionPlaceholder: "وصف المزرعة",
      location: "الموقع",
      locationPlaceholder: "المدينة، المحافظة",
      area: "المساحة (فدان)",
      areaPlaceholder: "0",
      latitude: "خط العرض",
      latitudePlaceholder: "30.0444",
      longitude: "خط الطول",
      longitudePlaceholder: "31.2357",
      cancel: "إلغاء",
      save: "حفظ المزرعة",
      saving: "جاري الحفظ...",
    },
    en: {
      title: "Add New Farm",
      back: "Back",
      name: "Farm Name",
      namePlaceholder: "Enter farm name",
      description: "Description",
      descriptionPlaceholder: "Farm description",
      location: "Location",
      locationPlaceholder: "City, Governorate",
      area: "Area (acres)",
      areaPlaceholder: "0",
      latitude: "Latitude",
      latitudePlaceholder: "30.0444",
      longitude: "Longitude",
      longitudePlaceholder: "31.2357",
      cancel: "Cancel",
      save: "Save Farm",
      saving: "Saving...",
    },
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { error } = await supabase.from("farms").insert({
        user_id: user.id,
        name: formData.name,
        description: formData.description,
        location: formData.location,
        total_area: Number.parseFloat(formData.total_area),
        latitude: Number.parseFloat(formData.latitude),
        longitude: Number.parseFloat(formData.longitude),
      })

      if (error) throw error

      router.push("/dashboard/farms")
    } catch (error) {
      console.error("[v0] Error creating farm:", error)
      alert(lang === "ar" ? "حدث خطأ أثناء إنشاء المزرعة" : "Error creating farm")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (formData.latitude && formData.longitude) return
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6)
        const lng = position.coords.longitude.toFixed(6)
        setFormData((prev) => ({ ...prev, latitude: lat, longitude: lng }))
      },
      () => {
        // fallback to Cairo if user denies
        setFormData((prev) => ({ ...prev, latitude: "30.0444", longitude: "31.2357" }))
      },
      { enableHighAccuracy: false, timeout: 5000 },
    )
  }, [formData.latitude, formData.longitude])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/farms">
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
            <Label htmlFor="description">{t[lang].description}</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder={t[lang].descriptionPlaceholder}
              rows={3}
            />
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="location">{t[lang].location}</Label>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                placeholder={t[lang].locationPlaceholder}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="area">{t[lang].area}</Label>
              <Input
                id="area"
                type="number"
                step="0.01"
                value={formData.total_area}
                onChange={(e) => setFormData({ ...formData, total_area: e.target.value })}
                placeholder={t[lang].areaPlaceholder}
                required
              />
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-white/10 bg-muted/10 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-white mb-2">{lang === 'ar' ? 'الموقع الحالي' : 'Current coordinates'}</p>
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
              <span>
                {lang === 'ar' ? 'خط العرض:' : 'Latitude:'} {formData.latitude || t[lang].latitudePlaceholder}
              </span>
              <span>
                {lang === 'ar' ? 'خط الطول:' : 'Longitude:'} {formData.longitude || t[lang].longitudePlaceholder}
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {lang === 'ar'
                ? 'نعتمد موقعك الحالي عند السماح بالوصول، ويمكنك تعديل النقطة عبر النقر على الخريطة أو استخدام الأزرار السريعة.'
                : 'We use your current location when permission is granted. Click the map or the quick buttons to reposition.'}
            </p>
          </div>

          <div className="space-y-3">
            <Label className="font-medium">
              {lang === "ar" ? "حدد موقع المزرعة من الخريطة" : "Pin the farm location on the map"}
            </Label>
            <SatelliteMap
              latitude={mapCenter?.[0]}
              longitude={mapCenter?.[1]}
              lang={lang}
              zoom={mapCenter ? 14 : 6}
              height="360px"
              showControls
              showGeolocate
              allowProviderSwitch={false}
              onLocationSelect={(lat: number, lng: number) =>
                setFormData((prev) => ({
                  ...prev,
                  latitude: lat.toFixed(6),
                  longitude: lng.toFixed(6),
                }))
              }
            />
            <p className="text-xs text-muted-foreground leading-relaxed">
              {lang === "ar"
                ? "انقر على الخريطة لتحديد الحقل أو استخدم زر \"استخدم موقعي الحالي\". سيتم ملء حقول خط العرض وخط الطول تلقائياً."
                : 'Tap the map to drop a pin or press "Use my current location". Latitude and longitude fields update automatically.'}
            </p>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <Link href="/dashboard/farms" className="flex-1">
              <Button type="button" variant="outline" className="w-full bg-transparent">
                {t[lang].cancel}
              </Button>
            </Link>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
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
