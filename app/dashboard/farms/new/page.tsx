"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
    location: "",
    crop_type: "",
  })
  const [coords, setCoords] = useState<{ latitude: string; longitude: string } | null>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const mapCenter = useMemo(() => {
    if (!coords) return undefined
    const lat = Number.parseFloat(coords.latitude)
    const lng = Number.parseFloat(coords.longitude)
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return undefined
    }
    return [lat, lng] as [number, number]
  }, [coords])

  const t = {
    ar: {
      title: "إضافة مزرعة جديدة",
      back: "رجوع",
      name: "اسم المزرعة",
      namePlaceholder: "أدخل اسم المزرعة",
      location: "الموقع",
      locationPlaceholder: "المدينة، المحافظة",
      crop: "نوع المحصول الرئيسي",
      cropPlaceholder: "ذرة، قمح، نخيل...",
      cancel: "إلغاء",
      save: "حفظ المزرعة",
      saving: "جاري الحفظ...",
    },
    en: {
      title: "Add New Farm",
      back: "Back",
      name: "Farm Name",
      namePlaceholder: "Enter farm name",
      location: "Location",
      locationPlaceholder: "City, Governorate",
      crop: "Primary Crop",
      cropPlaceholder: "Corn, Wheat, Palm...",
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
        location: formData.location,
        crop_type: formData.crop_type || null,
        latitude: coords ? Number.parseFloat(coords.latitude) : null,
        longitude: coords ? Number.parseFloat(coords.longitude) : null,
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
    if (coords) return
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude.toFixed(6)
        const lng = position.coords.longitude.toFixed(6)
        setCoords({ latitude: lat, longitude: lng })
      },
      () => {
        // fallback to Cairo if user denies
        setCoords({ latitude: "30.0444", longitude: "31.2357" })
      },
      { enableHighAccuracy: false, timeout: 5000 },
    )
  }, [coords])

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
              <Label htmlFor="crop">{t[lang].crop}</Label>
              <Input
                id="crop"
                value={formData.crop_type}
                onChange={(e) => setFormData({ ...formData, crop_type: e.target.value })}
                placeholder={t[lang].cropPlaceholder}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-dashed border-white/10 bg-muted/10 p-4 text-sm text-muted-foreground">
            <p className="font-medium text-white mb-2">{lang === 'ar' ? 'الموقع الحالي' : 'Current coordinates'}</p>
            <div className="flex flex-wrap gap-4 text-xs sm:text-sm">
              <span>
                {lang === 'ar' ? 'خط العرض:' : 'Latitude:'} {coords?.latitude ?? '—'}
              </span>
              <span>
                {lang === 'ar' ? 'خط الطول:' : 'Longitude:'} {coords?.longitude ?? '—'}
              </span>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              {lang === 'ar'
                ? 'نعتمد موقعك الحالي عند السماح بالوصول، ويمكنك تعديل النقطة عبر النقر على الخريطة.'
                : 'We use your current location when permission is granted. Click the map to reposition.'}
            </p>
          </div>

          <div className="space-y-3">
            <Label className="font-medium">
              {lang === "ar" ? "حدد موقع المزرعة من الخريطة" : "Pin the farm location on the map"}
            </Label>
            <div className="rounded-2xl border border-white/10 overflow-hidden">
              <SatelliteMap
                latitude={mapCenter?.[0]}
                longitude={mapCenter?.[1]}
                lang={lang}
                zoom={mapCenter ? 15 : 6}
                height="360px"
                showControls
                showGeolocate
                allowProviderSwitch={false}
                onLocationSelect={(lat: number, lng: number) =>
                  setCoords({ latitude: lat.toFixed(6), longitude: lng.toFixed(6) })
                }
              />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {lang === "ar"
                ? "ارسم حدود المزرعة أو انقر لتغيير الموقع. يمكنك دوماً تعديل النقطة قبل الحفظ."
                : "Draw or tap to adjust the farm location. You can always fine-tune the pin before saving."}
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
