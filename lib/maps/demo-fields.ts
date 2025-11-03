export interface FieldAnalytics {
  id: string
  name: string
  crop: string
  area: number
  ndvi: number
  moisture: number
  yieldPotential: number
  health: number
  lastUpdated: string
  center: [number, number]
  polygon: [number, number][]
}

const now = new Date()
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * 60 * 60 * 1000).toISOString()

export const demoFields: FieldAnalytics[] = [
  {
    id: "field-alpha",
    name: "Field Alpha",
    crop: "Wheat",
    area: 2.6,
    ndvi: 0.84,
    moisture: 62,
    yieldPotential: 92,
    health: 0.88,
    lastUpdated: hoursAgo(2),
    center: [31.2365, 30.0472],
    polygon: [
      [31.2325, 30.045],
      [31.2405, 30.045],
      [31.2405, 30.0495],
      [31.2325, 30.0495],
      [31.2325, 30.045],
    ],
  },
  {
    id: "field-beta",
    name: "Field Beta",
    crop: "Corn",
    area: 3.4,
    ndvi: 0.76,
    moisture: 55,
    yieldPotential: 86,
    health: 0.73,
    lastUpdated: hoursAgo(5),
    center: [31.2502, 30.0604],
    polygon: [
      [31.246, 30.0585],
      [31.2545, 30.0585],
      [31.2545, 30.0625],
      [31.246, 30.0625],
      [31.246, 30.0585],
    ],
  },
  {
    id: "field-gamma",
    name: "Field Gamma",
    crop: "Rice",
    area: 1.9,
    ndvi: 0.91,
    moisture: 74,
    yieldPotential: 95,
    health: 0.93,
    lastUpdated: hoursAgo(12),
    center: [31.2201, 30.0321],
    polygon: [
      [31.2165, 30.0305],
      [31.2235, 30.0305],
      [31.2235, 30.0337],
      [31.2165, 30.0337],
      [31.2165, 30.0305],
    ],
  },
  {
    id: "field-delta",
    name: "Field Delta",
    crop: "Citrus",
    area: 2.1,
    ndvi: 0.68,
    moisture: 48,
    yieldPotential: 78,
    health: 0.65,
    lastUpdated: hoursAgo(18),
    center: [31.205, 30.015],
    polygon: [
      [31.2015, 30.0135],
      [31.2085, 30.0135],
      [31.2085, 30.0165],
      [31.2015, 30.0165],
      [31.2015, 30.0135],
    ],
  },
]

