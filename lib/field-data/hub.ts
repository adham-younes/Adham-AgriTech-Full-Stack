import { randomUUID } from "crypto"

export type DataSource = "weather" | "sensors" | "satellite" | "analytics"

export type SourceStatus = {
  id: DataSource
  name: string
  status: "online" | "degraded" | "offline"
  latencyMs: number
  lastIngestedAt: string
  coverage: number
  message: string
}

export type FieldMetric = {
  fieldId: string
  fieldName: string
  ndvi: number
  ndwi: number
  irrigationUrgency: number
  anomalyScore: number
  updatedAt: string
  coordinates: [number, number]
  crop: string
}

export type CollaborationNote = {
  id: string
  fieldId: string
  author: string
  role: "agronomist" | "farmer" | "advisor"
  content: string
  createdAt: string
  attachments?: string[]
}

export type CollaborationTask = {
  id: string
  fieldId: string
  assignee: string
  role: "agronomist" | "farmer" | "technician"
  title: string
  dueDate: string
  status: "open" | "in-progress" | "complete"
  createdAt: string
}

export type ImageUpload = {
  id: string
  fieldId: string
  url: string
  uploadedBy: string
  uploadedAt: string
  notes?: string
  spectralBands: string[]
}

export type FarmerAlert = {
  id: string
  fieldId: string
  priority: "low" | "medium" | "high"
  title: string
  message: string
  issuedAt: string
  acknowledged: boolean
}

export type HubSnapshot = {
  ingestion: SourceStatus[]
  metrics: FieldMetric[]
  collaboration: {
    notes: CollaborationNote[]
    tasks: CollaborationTask[]
    images: ImageUpload[]
  }
  alerts: FarmerAlert[]
  insightSummary: {
    ndviAverage: number
    ndwiAverage: number
    irrigationHotspots: number
    anomalyAlerts: number
  }
}

class FieldDataHub {
  private notes: CollaborationNote[] = [
    {
      id: randomUUID(),
      fieldId: "field-1",
      author: "Dr. Lina",
      role: "agronomist",
      content:
        "Observed moderate stress along western boundary. Recommend foliar feed after irrigation cycle.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      attachments: ["https://images.example.com/field-1/drone-scout-2025-03-18.jpg"],
    },
    {
      id: randomUUID(),
      fieldId: "field-2",
      author: "Ahmed",
      role: "farmer",
      content: "Irrigation valve 3 reported low pressure overnight. Need technician visit.",
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
    },
  ]

  private tasks: CollaborationTask[] = [
    {
      id: randomUUID(),
      fieldId: "field-2",
      assignee: "Maya",
      role: "technician",
      title: "Inspect valve 3 and recalibrate flow sensor",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString(),
      status: "in-progress",
      createdAt: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    },
    {
      id: randomUUID(),
      fieldId: "field-3",
      assignee: "Dr. Lina",
      role: "agronomist",
      title: "Review anomaly cluster detected on NDVI",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
      status: "open",
      createdAt: new Date().toISOString(),
    },
  ]

  private images: ImageUpload[] = [
    {
      id: randomUUID(),
      fieldId: "field-1",
      url: "https://images.example.com/field-1/multispectral-2025-03-18.tif",
      uploadedBy: "Field-Data Hub",
      uploadedAt: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
      notes: "Copernicus Sentinel-2 capture converted to NDVI",
      spectralBands: ["Red", "NIR"],
    },
  ]

  private alerts: FarmerAlert[] = [
    {
      id: randomUUID(),
      fieldId: "field-3",
      priority: "high",
      title: "Irrigation Urgency",
      message: "Soil moisture dropped below threshold for maize – irrigate within 12 hours.",
      issuedAt: new Date(Date.now() - 1000 * 60 * 20).toISOString(),
      acknowledged: false,
    },
    {
      id: randomUUID(),
      fieldId: "field-1",
      priority: "medium",
      title: "Pest Pressure Rising",
      message: "Anomaly detection indicates potential pest pressure on northern quadrant.",
      issuedAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      acknowledged: false,
    },
  ]

  private metrics: FieldMetric[] = [
    {
      fieldId: "field-1",
      fieldName: "North Orchard",
      ndvi: 0.72,
      ndwi: 0.18,
      irrigationUrgency: 0.35,
      anomalyScore: 0.42,
      updatedAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
      coordinates: [24.774265, 46.738586],
      crop: "Citrus",
    },
    {
      fieldId: "field-2",
      fieldName: "Pivot West",
      ndvi: 0.63,
      ndwi: -0.05,
      irrigationUrgency: 0.78,
      anomalyScore: 0.31,
      updatedAt: new Date(Date.now() - 1000 * 60 * 10).toISOString(),
      coordinates: [24.7753, 46.7412],
      crop: "Alfalfa",
    },
    {
      fieldId: "field-3",
      fieldName: "Maize Trial",
      ndvi: 0.51,
      ndwi: -0.22,
      irrigationUrgency: 0.91,
      anomalyScore: 0.68,
      updatedAt: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
      coordinates: [24.7729, 46.7351],
      crop: "Maize",
    },
  ]

  private getSources(): SourceStatus[] {
    const now = Date.now()
    return [
      {
        id: "sensors",
        name: "IoT Sensor Mesh",
        status: "online",
        latencyMs: 1800,
        lastIngestedAt: new Date(now - 1000 * 60 * 3).toISOString(),
        coverage: 94,
        message: "Telemetry streaming from 184 active devices",
      },
      {
        id: "weather",
        name: "Weather Intelligence",
        status: "online",
        latencyMs: 920,
        lastIngestedAt: new Date(now - 1000 * 60 * 5).toISOString(),
        coverage: 100,
        message: "Forecast blend updated with hyperlocal radar",
      },
      {
        id: "satellite",
        name: "Satellite Imagery",
        status: "degraded",
        latencyMs: 4200,
        lastIngestedAt: new Date(now - 1000 * 60 * 55).toISOString(),
        coverage: 78,
        message: "Cloud cover delaying optical capture; synthetic aperture fallback engaged",
      },
      {
        id: "analytics",
        name: "Analytics Pipeline",
        status: "online",
        latencyMs: 640,
        lastIngestedAt: new Date(now - 1000 * 60 * 2).toISOString(),
        coverage: 100,
        message: "NDVI/NDWI, anomaly, and irrigation models refreshed",
      },
    ]
  }

  getSnapshot(): HubSnapshot {
    const ingestion = this.getSources()
    const metrics = this.metrics
    const ndviAverage = Number(
      (
        metrics.reduce((acc, item) => acc + item.ndvi, 0) /
        (metrics.length || 1)
      ).toFixed(2),
    )
    const ndwiAverage = Number(
      (
        metrics.reduce((acc, item) => acc + item.ndwi, 0) /
        (metrics.length || 1)
      ).toFixed(2),
    )
    const irrigationHotspots = metrics.filter((item) => item.irrigationUrgency > 0.75).length
    const anomalyAlerts = metrics.filter((item) => item.anomalyScore > 0.6).length

    return {
      ingestion,
      metrics,
      collaboration: {
        notes: this.notes,
        tasks: this.tasks,
        images: this.images,
      },
      alerts: this.alerts,
      insightSummary: {
        ndviAverage,
        ndwiAverage,
        irrigationHotspots,
        anomalyAlerts,
      },
    }
  }

  getServiceHealth() {
    const sources = this.getSources()
    return sources.map((source) => ({
      id: source.id,
      name: source.name,
      status: source.status === "online" ? "success" : source.status === "degraded" ? "warning" : "error",
      latencyMs: source.latencyMs,
      lastIngestedAt: source.lastIngestedAt,
      message: source.message,
      coverage: source.coverage,
    }))
  }

  getFieldMetrics() {
    return this.metrics
  }

  listNotes() {
    return this.notes
  }

  async addNote(note: Omit<CollaborationNote, "id" | "createdAt">) {
    const created: CollaborationNote = {
      ...note,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    }
    this.notes = [created, ...this.notes]
    return created
  }

  listTasks() {
    return this.tasks
  }

  async createTask(task: Omit<CollaborationTask, "id" | "createdAt">) {
    const created: CollaborationTask = {
      ...task,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    }
    this.tasks = [created, ...this.tasks]
    return created
  }

  listImages() {
    return this.images
  }

  async registerImage(image: Omit<ImageUpload, "id" | "uploadedAt">) {
    const created: ImageUpload = {
      ...image,
      id: randomUUID(),
      uploadedAt: new Date().toISOString(),
    }
    this.images = [created, ...this.images]
    return created
  }

  listAlerts() {
    return this.alerts
  }

  async pushAlert(alert: Omit<FarmerAlert, "id" | "issuedAt" | "acknowledged"> & { acknowledged?: boolean }) {
    const created: FarmerAlert = {
      ...alert,
      id: randomUUID(),
      issuedAt: new Date().toISOString(),
      acknowledged: alert.acknowledged ?? false,
    }
    this.alerts = [created, ...this.alerts]
    return created
  }

  markAlertAcknowledged(alertId: string) {
    this.alerts = this.alerts.map((alert) =>
      alert.id === alertId
        ? {
            ...alert,
            acknowledged: true,
          }
        : alert,
    )
    return this.alerts.find((alert) => alert.id === alertId)
  }
}

export const fieldDataHub = new FieldDataHub()

export type FieldDataHubType = FieldDataHub
