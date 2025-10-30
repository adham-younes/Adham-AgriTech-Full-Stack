import { getSatelliteData } from "@/lib/services/copernicus"
import { getWeatherSummary, type WeatherSummary } from "@/lib/services/weather"
import { createClient } from "@/lib/supabase/server"
import type { SupabaseClient } from "@supabase/supabase-js"

export interface FieldDataHubSummary {
  generatedAt: string
  fields: FieldSummary[]
}

export interface FieldSummary {
  id: string
  name: string
  cropType?: string | null
  area?: number | null
  status?: string | null
  farm: {
    id: string | null
    name: string | null
  }
  location: GeoPoint | null
  weather: WeatherSummary | null
  satellite: SatelliteSnapshot | null
  irrigation: IrrigationSystemSummary[]
  sensors: SensorSnapshot[]
  historical: FieldHistoricalSummary
  collaborations: CollaborationSummary
  ingestion: IngestionSummary
}

export interface GeoPoint {
  latitude: number
  longitude: number
}

export interface SatelliteSnapshot {
  ndvi: number
  evi: number
  ndwi: number
  savi: number
  timestamp: string
  source: "copernicus"
}

export interface IrrigationSystemSummary {
  id: string
  name: string | null
  type: string | null
  status: string | null
  flowRate: number | null
  pressure?: number | null
  schedule?: string | null
  updatedAt: string | null
  sensors: SensorSnapshot[]
}

export interface SensorSnapshot {
  id: string
  type: string
  label: string
  lastReading: number | string | null
  unit?: string | null
  status?: string | null
  recordedAt?: string | null
  sourceSystemId?: string | null
}

export interface CropMonitoringRecord {
  id: string
  fieldId: string
  monitoringDate: string
  ndvi: number | null
  evi: number | null
  healthStatus: string | null
  notes?: string | null
  createdAt: string
  satelliteData?: Record<string, unknown> | null
}

export interface WeatherHistoryRecord {
  id: string
  date: string
  temperature: number | null
  humidity: number | null
  precipitation: number | null
  windSpeed: number | null
  weatherCondition?: string | null
}

export interface FieldHistoricalSummary {
  cropMonitoring: CropMonitoringRecord[]
  weather: WeatherHistoryRecord[]
}

export interface CollaborationEntry {
  id: string
  fieldId: string
  type: "note" | "image" | "alert"
  authorId: string
  authorName: string
  authorRole: string | null
  note?: string | null
  imageData?: string | null
  sharedWith: string[]
  metadata: Record<string, unknown>
  createdAt: string
  updatedAt: string
}

export interface HubAlert {
  id: string
  fieldId: string
  fieldName: string | null
  title: string
  message: string
  severity: "low" | "medium" | "high" | "critical"
  status: "open" | "acknowledged" | "resolved"
  createdAt: string
  source: "collaboration" | "notification"
  relatedCollaborationId?: string
  notificationId?: string
  participants: string[]
}

export interface CollaborationSummary {
  entries: CollaborationEntry[]
  sharedAlerts: HubAlert[]
  lastUpdated: string | null
}

export interface IngestionSource {
  id: string
  label: string
  status: "fresh" | "stale" | "missing"
  lastSyncedAt: string | null
  description: string
}

export interface IngestionSummary {
  sources: IngestionSource[]
  lastUpdated: string | null
  feedbackLoop: string[]
}

interface FieldDataHubOptions {
  fieldId?: string
  limitHistorical?: number
  includeCollaborations?: boolean
  supabase?: SupabaseClient<any, "public", any>
  userId?: string | null
}

const DEFAULT_HISTORY_LIMIT = 12

export async function getFieldDataSummary(options: FieldDataHubOptions = {}): Promise<FieldDataHubSummary> {
  const {
    fieldId,
    limitHistorical = DEFAULT_HISTORY_LIMIT,
    includeCollaborations = true,
    supabase: providedSupabase,
    userId = null,
  } = options

  const supabase = providedSupabase ?? (await createClient())

  const fieldsQuery = supabase
    .from("fields")
    .select("id, name, crop_type, area, status, farm_id, boundaries, irrigation_type, farms(id, name)")
    .order("name", { ascending: true })

  if (fieldId) {
    fieldsQuery.eq("id", fieldId)
  }

  const { data: fieldsData, error: fieldsError } = await fieldsQuery

  if (fieldsError) {
    throw new Error(`Failed to load fields: ${fieldsError.message}`)
  }

  const summaries: FieldSummary[] = []

  for (const field of fieldsData ?? []) {
    const location = extractLocation(field.boundaries)

    const weatherPromise = location
      ? getWeatherSummary({ latitude: location.latitude, longitude: location.longitude }).catch((error) => {
          console.error("[hub] Weather summary failed", error)
          return null
        })
      : Promise.resolve(null)

    const satellitePromise = location
      ? getSatelliteData(location.latitude, location.longitude)
          .then((data) => ({ ...data, source: "copernicus" as const }))
          .catch((error) => {
            console.error("[hub] Satellite snapshot failed", error)
            return null
          })
      : Promise.resolve(null)

    const cropMonitoringPromise = supabase
      .from("crop_monitoring")
      .select("id, field_id, monitoring_date, ndvi_value, evi_value, health_status, notes, created_at, satellite_data")
      .eq("field_id", field.id)
      .order("monitoring_date", { ascending: false })
      .limit(limitHistorical)

    const irrigationPromise = supabase
      .from("irrigation_systems")
      .select(
        "id, system_name, irrigation_type, status, flow_rate_lpm, pressure, schedule, sensor_data, updated_at",
      )
      .eq("field_id", field.id)

    const weatherHistoryPromise = field.farm_id
      ? supabase
          .from("weather_data")
          .select("id, date, temperature, humidity, precipitation, wind_speed, weather_condition")
          .eq("farm_id", field.farm_id)
          .order("date", { ascending: false })
          .limit(limitHistorical)
      : Promise.resolve({ data: [], error: null })

    const collaborationPromise = includeCollaborations
      ? supabase
          .from("field_collaborations")
          .select(
            "id, field_id, author_id, author_name, author_role, note, image_data, type, shared_with, metadata, created_at, updated_at",
          )
          .eq("field_id", field.id)
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [], error: null })

    const notificationPromise = userId
      ? supabase
          .from("notifications")
          .select("id, title, message, type, category, is_read, created_at, user_id, priority")
          .eq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(50)
      : Promise.resolve({ data: [], error: null })

    const [
      weather,
      satellite,
      { data: cropMonitoringData, error: cropMonitoringError },
      { data: irrigationData, error: irrigationError },
      { data: weatherHistoryData, error: weatherHistoryError },
      { data: collaborationData, error: collaborationError },
      { data: notificationData, error: notificationError },
    ] = await Promise.all([
      weatherPromise,
      satellitePromise,
      cropMonitoringPromise,
      irrigationPromise,
      weatherHistoryPromise,
      collaborationPromise,
      notificationPromise,
    ])

    if (cropMonitoringError) {
      console.error("[hub] Crop monitoring query failed", cropMonitoringError)
    }

    if (irrigationError) {
      console.error("[hub] Irrigation query failed", irrigationError)
    }

    if (weatherHistoryError) {
      console.error("[hub] Weather history query failed", weatherHistoryError)
    }

    if (collaborationError) {
      console.error("[hub] Collaboration query failed", collaborationError)
    }

    if (notificationError) {
      console.error("[hub] Notification query failed", notificationError)
    }

    const irrigationSystems = (irrigationData ?? []).map<IrrigationSystemSummary>((system) => ({
      id: system.id,
      name: system.system_name ?? null,
      type: system.irrigation_type ?? field.irrigation_type ?? null,
      status: system.status ?? null,
      flowRate: toNumberOrNull(system.flow_rate_lpm),
      pressure: toNumberOrNull(system.pressure),
      schedule: system.schedule ?? null,
      updatedAt: system.updated_at ?? null,
      sensors: parseSensorData(system.sensor_data, system.id),
    }))

    const sensorSnapshots = irrigationSystems.flatMap((system) => system.sensors)

    const cropMonitoring = (cropMonitoringData ?? []).map<CropMonitoringRecord>((record) => ({
      id: record.id,
      fieldId: record.field_id,
      monitoringDate: record.monitoring_date,
      ndvi: toNumberOrNull(record.ndvi_value),
      evi: toNumberOrNull(record.evi_value),
      healthStatus: record.health_status ?? null,
      notes: record.notes ?? null,
      createdAt: record.created_at,
      satelliteData: (record as Record<string, unknown>).satellite_data as Record<string, unknown> | null,
    }))

    const weatherHistory = (weatherHistoryData ?? []).map<WeatherHistoryRecord>((entry) => ({
      id: entry.id,
      date: entry.date,
      temperature: toNumberOrNull(entry.temperature),
      humidity: toNumberOrNull(entry.humidity),
      precipitation: toNumberOrNull(entry.precipitation),
      windSpeed: toNumberOrNull(entry.wind_speed),
      weatherCondition: entry.weather_condition ?? null,
    }))

    const collaborationEntries = (collaborationData ?? []).map<CollaborationEntry>((entry) => ({
      id: entry.id,
      fieldId: entry.field_id,
      type: (entry.type as CollaborationEntry["type"]) ?? "note",
      authorId: entry.author_id,
      authorName: entry.author_name ?? "Unknown",
      authorRole: entry.author_role ?? null,
      note: entry.note ?? null,
      imageData: entry.image_data ?? null,
      sharedWith: (entry.shared_with as string[]) ?? [],
      metadata: (entry.metadata as Record<string, unknown>) ?? {},
      createdAt: entry.created_at,
      updatedAt: entry.updated_at,
    }))

    const sharedAlerts = buildSharedAlerts(collaborationEntries, field, notificationData ?? [])

    const lastUpdatedCandidates = [
      weather?.fetchedAt,
      satellite?.timestamp,
      cropMonitoring[0]?.monitoringDate,
      weatherHistory[0]?.date,
      irrigationSystems[0]?.updatedAt,
      collaborationEntries[0]?.updatedAt,
    ].filter(Boolean) as string[]

    const ingestionSources: IngestionSource[] = [
      {
        id: "weather",
        label: "Weather",
        status: weather ? "fresh" : weatherHistory.length > 0 ? "stale" : "missing",
        lastSyncedAt: weather?.fetchedAt ?? weatherHistory[0]?.date ?? null,
        description: "Live meteorological context merged with historical climatology",
      },
      {
        id: "satellite",
        label: "Satellite",
        status: satellite ? "fresh" : cropMonitoring.length > 0 ? "stale" : "missing",
        lastSyncedAt: satellite?.timestamp ?? cropMonitoring[0]?.monitoringDate ?? null,
        description: "Copernicus vegetation indices reinforcing crop health tracking",
      },
      {
        id: "sensors",
        label: "IoT Sensors",
        status: sensorSnapshots.length > 0 ? "fresh" : "missing",
        lastSyncedAt: sensorSnapshots[0]?.recordedAt ?? irrigationSystems[0]?.updatedAt ?? null,
        description: "Soil and irrigation telemetry feeding adaptive recommendations",
      },
      {
        id: "collaboration",
        label: "Collaboration",
        status: collaborationEntries.length > 0 ? "fresh" : "stale",
        lastSyncedAt: collaborationEntries[0]?.updatedAt ?? null,
        description: "Human insights closing the loop between analytics and action",
      },
    ]

    const ingestion: IngestionSummary = {
      sources: ingestionSources,
      lastUpdated: lastUpdatedCandidates.length > 0 ? lastUpdatedCandidates.sort().reverse()[0] : null,
      feedbackLoop: [
        "Ingestion: Weather, satellite, and sensor feeds captured in the hub",
        "Intelligence: Historical datasets enrich predictive agronomic models",
        "Services: Hub APIs normalize data for downstream automations",
        "UX: Dashboards visualize insights and capture collaborative actions",
      ],
    }

    summaries.push({
      id: field.id,
      name: field.name,
      cropType: field.crop_type ?? null,
      area: toNumberOrNull(field.area),
      status: field.status ?? null,
      farm: {
        id: field.farms?.id ?? null,
        name: field.farms?.name ?? null,
      },
      location,
      weather,
      satellite,
      irrigation: irrigationSystems,
      sensors: sensorSnapshots,
      historical: {
        cropMonitoring,
        weather: weatherHistory,
      },
      collaborations: {
        entries: collaborationEntries,
        sharedAlerts,
        lastUpdated: collaborationEntries[0]?.updatedAt ?? null,
      },
      ingestion,
    })
  }

  return {
    generatedAt: new Date().toISOString(),
    fields: summaries,
  }
}

export async function getFieldAlerts(options: FieldDataHubOptions = {}): Promise<{ alerts: HubAlert[]; generatedAt: string }> {
  const summary = await getFieldDataSummary({ ...options, includeCollaborations: true })

  const alerts = summary.fields.flatMap((field) =>
    field.collaborations.sharedAlerts.map((alert) => ({
      ...alert,
      fieldName: field.name,
    })),
  )

  const alertMap = new Map<string, HubAlert>()
  for (const alert of alerts) {
    const existing = alertMap.get(alert.id)
    if (!existing || existing.createdAt < alert.createdAt) {
      alertMap.set(alert.id, alert)
    }
  }

  return {
    alerts: Array.from(alertMap.values()).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    generatedAt: summary.generatedAt,
  }
}

function extractLocation(boundaries: unknown): GeoPoint | null {
  if (!boundaries) return null

  if (Array.isArray(boundaries) && boundaries.length > 0) {
    const first = boundaries[0] as Record<string, unknown>
    const latitude = toNumberOrNull(first?.latitude)
    const longitude = toNumberOrNull(first?.longitude)
    if (latitude !== null && longitude !== null) {
      return { latitude, longitude }
    }
  }

  if (typeof boundaries === "object" && boundaries !== null) {
    const boundary = boundaries as Record<string, unknown>
    const latitude = toNumberOrNull(boundary.latitude)
    const longitude = toNumberOrNull(boundary.longitude)
    if (latitude !== null && longitude !== null) {
      return { latitude, longitude }
    }
  }

  return null
}

function toNumberOrNull(value: unknown): number | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null
  }
  if (typeof value === "string") {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function parseSensorData(sensorData: unknown, systemId: string): SensorSnapshot[] {
  if (!sensorData) return []

  if (Array.isArray(sensorData)) {
    return sensorData
      .map((entry, index) => mapSensorEntry(entry as Record<string, unknown>, systemId, index))
      .filter((item): item is SensorSnapshot => item !== null)
  }

  if (typeof sensorData === "object" && sensorData !== null) {
    const entries = Object.entries(sensorData as Record<string, unknown>).map(([key, value], index) =>
      mapSensorEntry(
        {
          id: key,
          label: key,
          ...(typeof value === "object" && value !== null ? (value as Record<string, unknown>) : { value }),
        },
        systemId,
        index,
      ),
    )
    return entries.filter((item): item is SensorSnapshot => item !== null)
  }

  return []
}

function mapSensorEntry(
  entry: Record<string, unknown>,
  systemId: string,
  index: number,
): SensorSnapshot | null {
  const id = String(entry.id ?? `${systemId}-sensor-${index}`)
  const type = String(entry.type ?? entry.sensor_type ?? "sensor")
  const label = String(entry.label ?? entry.name ?? type)
  const lastReading = "value" in entry ? (entry.value as number | string | null) : (entry.last_reading as number | string | null)
  const unit = (entry.unit as string | undefined) ?? null
  const status = (entry.status as string | undefined) ?? null
  const recordedAt = (entry.recorded_at as string | undefined) ?? (entry.timestamp as string | undefined) ?? null

  return {
    id,
    type,
    label,
    lastReading: lastReading ?? null,
    unit,
    status,
    recordedAt,
    sourceSystemId: systemId,
  }
}

function buildSharedAlerts(
  collaborationEntries: CollaborationEntry[],
  field: Record<string, any>,
  notifications: Array<Record<string, any>>,
): HubAlert[] {
  const alerts: HubAlert[] = []

  for (const entry of collaborationEntries) {
    if (entry.type !== "alert") continue
    const metadata = entry.metadata ?? {}
    alerts.push({
      id: entry.id,
      fieldId: entry.fieldId,
      fieldName: field.name ?? null,
      title: String((metadata.title as string | undefined) ?? entry.note ?? "Field Alert"),
      message: String((metadata.message as string | undefined) ?? entry.note ?? ""),
      severity: normalizeSeverity(metadata.severity),
      status: normalizeStatus(metadata.status),
      createdAt: entry.createdAt,
      source: "collaboration",
      relatedCollaborationId: entry.id,
      participants: entry.sharedWith ?? [],
    })
  }

  for (const notification of notifications) {
    alerts.push({
      id: notification.id,
      fieldId: field.id,
      fieldName: field.name ?? null,
      title: notification.title ?? "Notification",
      message: notification.message ?? "",
      severity: normalizeNotificationSeverity(notification),
      status: notification.is_read ? "acknowledged" : "open",
      createdAt: notification.created_at,
      source: "notification",
      notificationId: notification.id,
      participants: notification.user_id ? [notification.user_id] : [],
    })
  }

  return alerts
}

function normalizeSeverity(severity: unknown): HubAlert["severity"] {
  if (severity === "critical" || severity === "high" || severity === "medium" || severity === "low") {
    return severity
  }
  return "medium"
}

function normalizeStatus(status: unknown): HubAlert["status"] {
  if (status === "resolved" || status === "acknowledged" || status === "open") {
    return status
  }
  return "open"
}

function normalizeNotificationSeverity(notification: Record<string, any>): HubAlert["severity"] {
  const priority = notification.priority ?? notification.type
  switch (priority) {
    case "alert":
    case "critical":
      return "critical"
    case "warning":
    case "high":
      return "high"
    case "success":
    case "info":
      return "low"
    default:
      return "medium"
  }
}
