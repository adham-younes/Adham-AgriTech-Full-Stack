"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls, Html, Float } from "@react-three/drei"
import { Suspense, useMemo, useState, useEffect } from "react"
import { useLanguage, type DashboardLanguage } from "@/components/dashboard/language-context"
import { Card } from "@/components/ui/card"

export interface FieldAnalytics {
  id: string
  name: { ar: string; en: string }
  crop: { ar: string; en: string }
  health: number
  moisture: number
  areaHectares: number
  ndvi: number
  irrigationStatus: { ar: string; en: string }
  alerts: { id: string; ar: string; en: string; severity: "low" | "medium" | "high" }[]
  position: [number, number, number]
  dimensions: [number, number]
}

const demoFieldAnalytics: FieldAnalytics[] = [
  {
    id: "alpha",
    name: { ar: "حقل ألفا", en: "Field Alpha" },
    crop: { ar: "قمح", en: "Wheat" },
    health: 0.86,
    moisture: 0.62,
    areaHectares: 12.4,
    ndvi: 0.78,
    irrigationStatus: { ar: "ري بالتنقيط - مكتمل", en: "Drip irrigation - optimal" },
    alerts: [
      {
        id: "alpha-alert",
        ar: "ارتفاع طفيف في ملوحة التربة عند الحافة الشرقية",
        en: "Slight soil salinity increase on the eastern edge",
        severity: "medium",
      },
    ],
    position: [-4, 0, 1.5],
    dimensions: [5.5, 3],
  },
  {
    id: "beta",
    name: { ar: "حقل بيتا", en: "Field Beta" },
    crop: { ar: "ذرة", en: "Corn" },
    health: 0.73,
    moisture: 0.48,
    areaHectares: 8.9,
    ndvi: 0.69,
    irrigationStatus: { ar: "ري محوري - يحتاج ضبط", en: "Pivot irrigation - needs adjustment" },
    alerts: [
      {
        id: "beta-alert",
        ar: "رصد مناطق جفاف بالقرب من المركز",
        en: "Dry zones detected near field center",
        severity: "high",
      },
    ],
    position: [0, 0, -1.2],
    dimensions: [4.5, 2.4],
  },
  {
    id: "gamma",
    name: { ar: "حقل جاما", en: "Field Gamma" },
    crop: { ar: "أرز", en: "Rice" },
    health: 0.92,
    moisture: 0.81,
    areaHectares: 10.1,
    ndvi: 0.84,
    irrigationStatus: { ar: "ري بالغمر - جيد", en: "Flood irrigation - stable" },
    alerts: [
      {
        id: "gamma-alert",
        ar: "نشاط منخفض لآفة المن",
        en: "Low aphid activity detected",
        severity: "low",
      },
    ],
    position: [4.2, 0, 2.2],
    dimensions: [4.8, 2.8],
  },
]

interface Field3DMapProps {
  selectedFieldId?: string
  onFieldSelect?: (field: FieldAnalytics) => void
}

export function Field3DMap({ selectedFieldId, onFieldSelect }: Field3DMapProps) {
  const { language } = useLanguage()
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [webglSupported, setWebglSupported] = useState(true)

  const fields = useMemo(() => demoFieldAnalytics, [])

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas")
      const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
      if (!gl) {
        setWebglSupported(false)
      }
    } catch (error) {
      setWebglSupported(false)
    }
  }, [])

  const fallbackCopy: Record<DashboardLanguage, { title: string; description: string }> = {
    ar: {
      title: "العرض الثلاثي الأبعاد غير متاح",
      description: "متصفحك لا يدعم WebGL المطلوب لعرض الخريطة ثلاثية الأبعاد. جرّب متصفحاً أحدث أو جهازاً يدعم WebGL.",
    },
    en: {
      title: "3D view unavailable",
      description: "Your browser doesn't support the WebGL features required for the interactive map. Try a newer browser or device.",
    },
  }

  if (!webglSupported) {
    return (
      <div className="flex h-[260px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-primary/40 bg-black/60 p-6 text-center">
        <p className="text-lg font-semibold text-white">{fallbackCopy[language].title}</p>
        <p className="mt-2 text-sm text-white/70">{fallbackCopy[language].description}</p>
      </div>
    )
  }

  return (
    <div className="relative h-[320px] w-full overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-br from-black/40 to-black/80 md:h-[420px]">
      <Canvas camera={{ position: [10, 8, 10], fov: 38 }} shadows>
        <ambientLight intensity={0.75} />
        <directionalLight position={[8, 12, 8]} intensity={1.2} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} />
        <pointLight position={[-6, 8, -6]} intensity={0.6} color="#6ee7b7" />

        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[24, 18]} />
          <meshStandardMaterial color="#0b3320" roughness={0.85} metalness={0.1} />
        </mesh>

        <Suspense fallback={null}>
          {fields.map((field) => {
            const height = 0.4 + field.health * 0.8
            const isSelected = selectedFieldId ? selectedFieldId === field.id : hoveredId === field.id
            const [width, depth] = field.dimensions
            const color = getFieldColor(field.health)

            return (
              <group key={field.id} position={field.position}>
                <mesh
                  castShadow
                  receiveShadow
                  onClick={() => onFieldSelect?.(field)}
                  onPointerOver={(event) => {
                    event.stopPropagation()
                    setHoveredId(field.id)
                    document.body.style.cursor = "pointer"
                  }}
                  onPointerOut={(event) => {
                    event.stopPropagation()
                    setHoveredId((prev) => (prev === field.id ? null : prev))
                    document.body.style.cursor = ""
                  }}
                >
                  <boxGeometry args={[width, height, depth]} />
                  <meshStandardMaterial
                    color={color}
                    emissive={isSelected ? "#22c55e" : "#14532d"}
                    emissiveIntensity={isSelected ? 0.45 : 0.1}
                    roughness={0.3}
                    metalness={0.15}
                  />
                </mesh>

                <Float speed={2} rotationIntensity={0.2} floatIntensity={0.6} position={[0, height / 2 + 0.4, 0]}>
                  <Html center>
                    <Card className="px-3 py-2 text-xs backdrop-blur bg-black/70 border border-primary/30 text-white shadow-xl">
                      <p className="font-semibold">{field.name[language]}</p>
                      <p className="text-[11px] text-emerald-300">{field.crop[language]}</p>
                      <div className="mt-1 flex gap-2 text-[10px]">
                        <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-emerald-300">
                          {Math.round(field.health * 100)}% NDVI
                        </span>
                        <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-sky-300">
                          {Math.round(field.moisture * 100)}% RH
                        </span>
                      </div>
                    </Card>
                  </Html>
                </Float>
              </group>
            )
          })}
        </Suspense>

        <OrbitControls enableDamping dampingFactor={0.12} maxPolarAngle={Math.PI / 2.2} minDistance={6} maxDistance={18} />
      </Canvas>
    </div>
  )
}

export const FIELD_ANALYTICS_DEMO = demoFieldAnalytics

function getFieldColor(health: number) {
  if (health >= 0.85) return "#15803d"
  if (health >= 0.7) return "#4ade80"
  if (health >= 0.55) return "#fbbf24"
  return "#f87171"
}
