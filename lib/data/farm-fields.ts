export type FieldStatus = "excellent" | "good" | "attention"

export interface FieldSensor {
  id: string
  name: { ar: string; en: string }
  position: [number, number] // [lat, lng]
  status: "online" | "offline"
  metric: number
  unit: string
}

export interface FieldInsight {
  id: string
  severity: "low" | "medium" | "high"
  description: { ar: string; en: string }
}

export interface FarmField {
  id: string
  name: { ar: string; en: string }
  crop: { ar: string; en: string }
  areaHectares: number
  centroid: [number, number]
  boundary: [number, number][]
  ndvi: number
  moisture: number
  soilPh: number
  yieldPotential: number
  organicMatter: number
  vegetationTrend: number
  status: FieldStatus
  lastUpdate: string
  sensors: FieldSensor[]
  insights: FieldInsight[]
}

export const farmFields: FarmField[] = [
  {
    id: "field-alpha",
    name: { ar: "الحقل ألف", en: "Field Alpha" },
    crop: { ar: "قمح", en: "Wheat" },
    areaHectares: 2.6,
    centroid: [30.0465, 31.2378],
    boundary: [
      [30.0482, 31.2336],
      [30.0486, 31.2403],
      [30.0446, 31.2412],
      [30.0442, 31.2344],
    ],
    ndvi: 0.85,
    moisture: 0.62,
    soilPh: 6.7,
    yieldPotential: 7.2,
    organicMatter: 3.1,
    vegetationTrend: 0.12,
    status: "excellent",
    lastUpdate: "2025-01-21T08:15:00Z",
    sensors: [
      {
        id: "sensor-alpha-1",
        name: { ar: "مستشعر الرطوبة", en: "Moisture Sensor" },
        position: [30.0474, 31.2374],
        status: "online",
        metric: 62,
        unit: "%",
      },
      {
        id: "sensor-alpha-2",
        name: { ar: "حساس درجة الحرارة", en: "Temperature Sensor" },
        position: [30.0458, 31.2359],
        status: "online",
        metric: 26,
        unit: "°C",
      },
    ],
    insights: [
      {
        id: "alpha-irrigation",
        severity: "low",
        description: {
          ar: "توجد زيادة طفيفة في الرطوبة في الجزء الجنوبي، يفضل تقليل الري بنسبة 10%",
          en: "Slight moisture surplus detected on the southern edge. Reduce irrigation by 10%.",
        },
      },
    ],
  },
  {
    id: "field-beta",
    name: { ar: "الحقل باء", en: "Field Beta" },
    crop: { ar: "ذرة", en: "Corn" },
    areaHectares: 3.8,
    centroid: [30.0548, 31.2448],
    boundary: [
      [30.0572, 31.2412],
      [30.0578, 31.2484],
      [30.0523, 31.2495],
      [30.0516, 31.2423],
    ],
    ndvi: 0.72,
    moisture: 0.48,
    soilPh: 6.2,
    yieldPotential: 6.1,
    organicMatter: 2.6,
    vegetationTrend: -0.05,
    status: "good",
    lastUpdate: "2025-01-21T07:45:00Z",
    sensors: [
      {
        id: "sensor-beta-1",
        name: { ar: "مستشعر الرطوبة", en: "Moisture Sensor" },
        position: [30.0558, 31.2459],
        status: "online",
        metric: 48,
        unit: "%",
      },
      {
        id: "sensor-beta-2",
        name: { ar: "محطة الطقس", en: "Weather Station" },
        position: [30.0536, 31.2435],
        status: "offline",
        metric: 0,
        unit: "",
      },
    ],
    insights: [
      {
        id: "beta-nutrients",
        severity: "medium",
        description: {
          ar: "انخفاض في مستوى النيتروجين، يوصى بجرعة تسميد عضوي خفيف الأسبوع القادم",
          en: "Nitrogen levels trending low. Apply a light organic fertiliser dose next week.",
        },
      },
      {
        id: "beta-sensors",
        severity: "medium",
        description: {
          ar: "توقف مستشعر الطقس عن الإرسال منذ ساعتين، يرجى الفحص الميداني",
          en: "Weather station stopped reporting two hours ago. Schedule a quick field inspection.",
        },
      },
    ],
  },
  {
    id: "field-gamma",
    name: { ar: "الحقل جيم", en: "Field Gamma" },
    crop: { ar: "أرز", en: "Rice" },
    areaHectares: 1.9,
    centroid: [30.0341, 31.2248],
    boundary: [
      [30.0359, 31.2212],
      [30.0365, 31.2276],
      [30.0318, 31.2284],
      [30.0311, 31.2220],
    ],
    ndvi: 0.91,
    moisture: 0.78,
    soilPh: 6.5,
    yieldPotential: 8.4,
    organicMatter: 3.4,
    vegetationTrend: 0.21,
    status: "excellent",
    lastUpdate: "2025-01-21T09:05:00Z",
    sensors: [
      {
        id: "sensor-gamma-1",
        name: { ar: "مستشعر الرطوبة", en: "Moisture Sensor" },
        position: [30.0335, 31.2253],
        status: "online",
        metric: 78,
        unit: "%",
      },
      {
        id: "sensor-gamma-2",
        name: { ar: "مستشعر ملوحة", en: "Salinity Sensor" },
        position: [30.0347, 31.2234],
        status: "online",
        metric: 1.2,
        unit: "dS/m",
      },
    ],
    insights: [
      {
        id: "gamma-disease",
        severity: "low",
        description: {
          ar: "تم رصد نشاط فطري بسيط على حواف الحقل، ينصح برش وقائي خفيف",
          en: "Minor fungal activity along the field border. Apply a light preventive spray.",
        },
      },
    ],
  },
]
