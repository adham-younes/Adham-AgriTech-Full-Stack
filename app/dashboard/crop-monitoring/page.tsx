"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { ChangeEvent, FormEvent } from "react"
import type {
  CollaborationEntry,
  FieldDataHubSummary,
  FieldSummary,
  HubAlert,
  IngestionSource,
} from "@/lib/hub/field-data-hub"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Loader2, TrendingUp, UploadCloud, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { SatelliteMap } from "@/components/satellite-map"

interface CollaborationFormState {
  note: string
  imageData: string | null
  imageName: string | null
  isAlert: boolean
  alertSeverity: "low" | "medium" | "high" | "critical"
  alertTitle: string
}

export default function CropMonitoringPage() {
  const [summary, setSummary] = useState<FieldDataHubSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null)
  const [collaborationState, setCollaborationState] = useState<CollaborationFormState>({
    note: "",
    imageData: null,
    imageName: null,
    isAlert: false,
    alertSeverity: "medium",
    alertTitle: "",
  })
  const [savingCollaboration, setSavingCollaboration] = useState(false)

  const fetchSummary = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const response = await fetch("/api/field-data/summary?includeCollaborations=true")
      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("auth")
        }
        throw new Error("request")
      }
      const data: FieldDataHubSummary = await response.json()
      setSummary(data)
      if (!selectedFieldId && data.fields.length > 0) {
        setSelectedFieldId(data.fields[0].id)
      }
    } catch (err) {
      console.error("[hub] Failed to load summary", err)
      setError("auth" === (err as Error).message ? "auth" : "generic")
    } finally {
      setLoading(false)
    }
  }, [selectedFieldId])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary])

  const monitoringEntries = useMemo(() => {
    if (!summary) return []
    return summary.fields.flatMap((field) =>
      field.historical.cropMonitoring.map((record) => ({
        field,
        record,
        satellite: field.satellite,
      })),
    )
  }, [summary])

  const currentField: FieldSummary | undefined = useMemo(() => {
    if (!summary) return undefined
    return summary.fields.find((field) => field.id === selectedFieldId) ?? summary.fields[0]
  }, [summary, selectedFieldId])

  const collaborations: CollaborationEntry[] = currentField?.collaborations.entries ?? []
  const sharedAlerts: HubAlert[] = currentField?.collaborations.sharedAlerts ?? []
  const ingestionSources: IngestionSource[] = currentField?.ingestion.sources ?? []
  const feedbackLoop: string[] = currentField?.ingestion.feedbackLoop ?? []

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      setCollaborationState((prev) => ({ ...prev, imageData: null, imageName: null }))
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      setCollaborationState((prev) => ({
        ...prev,
        imageData: typeof reader.result === "string" ? reader.result : null,
        imageName: file.name,
      }))
    }
    reader.readAsDataURL(file)
  }

  const resetCollaborationForm = () => {
    setCollaborationState({
      note: "",
      imageData: null,
      imageName: null,
      isAlert: false,
      alertSeverity: "medium",
      alertTitle: "",
    })
  }

  const submitCollaboration = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!currentField) return

    const { note, imageData, isAlert, alertSeverity, alertTitle } = collaborationState
    if (!note && !imageData) return

    setSavingCollaboration(true)
    try {
      const response = await fetch("/api/field-data/collaboration", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fieldId: currentField.id,
          note: note || alertTitle,
          imageData,
          type: isAlert ? "alert" : imageData ? "image" : "note",
          metadata: isAlert
            ? {
                title: alertTitle || note,
                severity: alertSeverity,
                status: "open",
              }
            : {},
        }),
      })

      if (!response.ok) {
        throw new Error("failed")
      }

      resetCollaborationForm()
      await fetchSummary()
    } catch (err) {
      console.error("[hub] Collaboration submit failed", err)
    } finally {
      setSavingCollaboration(false)
    }
  }

  const getHealthColor = (health: string | null | undefined) => {
    switch (health) {
      case "excellent":
        return "bg-green-500"
      case "good":
        return "bg-green-400"
      case "fair":
        return "bg-yellow-500"
      case "poor":
        return "bg-orange-500"
      case "critical":
        return "bg-red-500"
      default:
        return "bg-gray-500"
    }
  }

  const t = {
    ar: {
      title: "مراقبة المحاصيل",
      addMonitoring: "إضافة مراقبة جديدة",
      noMonitoring: "لا توجد بيانات مراقبة",
      noMonitoringDesc: "ابدأ بإضافة بيانات مراقبة المحاصيل",
      field: "الحقل",
      farm: "المزرعة",
      date: "التاريخ",
      health: "الحالة الصحية",
      ndvi: "مؤشر NDVI",
      evi: "مؤشر EVI",
      viewDetails: "عرض التفاصيل",
      collaborationTitle: "التعاون الميداني",
      newNote: "ملاحظة جديدة أو تحديث",
      notePlaceholder: "شارك ملاحظاتك أو قراراتك...",
      attachImage: "إرفاق صورة",
      sharedAlerts: "تنبيهات مشتركة",
      submit: "حفظ",
      markAsAlert: "تحويل إلى تنبيه مشترك",
      alertSeverity: "مستوى التنبيه",
      alertTitle: "عنوان التنبيه",
      ingestion: "تدفق البيانات",
      ingestionLoop: "حلقة التغذية الراجعة",
      retry: "إعادة المحاولة",
      noFields: "لا توجد حقول متاحة",
      feedbackLoopLabel: "هندسة الحلقة",
    },
    en: {
      title: "Crop Monitoring",
      addMonitoring: "Add New Monitoring",
      noMonitoring: "No Monitoring Data",
      noMonitoringDesc: "Start by adding crop monitoring data",
      field: "Field",
      farm: "Farm",
      date: "Date",
      health: "Health Status",
      ndvi: "NDVI Index",
      evi: "EVI Index",
      viewDetails: "View Details",
      collaborationTitle: "Field Collaboration",
      newNote: "New Note or Update",
      notePlaceholder: "Share observations or actions...",
      attachImage: "Attach image",
      sharedAlerts: "Shared Alerts",
      submit: "Submit",
      markAsAlert: "Elevate as shared alert",
      alertSeverity: "Alert Severity",
      alertTitle: "Alert Title",
      ingestion: "Data Pipeline",
      ingestionLoop: "Feedback Loop",
      retry: "Retry",
      noFields: "No fields available",
      feedbackLoopLabel: "Loop Blueprint",
    },
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-green-500" />
      </div>
    )
  }

  if (error === "auth") {
    return (
      <Card className="glass-card p-12 text-center border-white/10 shadow-depth">
        <h3 className="text-2xl font-bold text-white mb-4">Authentication required</h3>
        <p className="text-gray-400">Please sign in to view the Field Data Hub.</p>
      </Card>
    )
  }

  if (!summary || summary.fields.length === 0 || !currentField) {
    return (
      <Card className="glass-card p-12 text-center border-white/10 shadow-depth">
        <div className="mx-auto max-w-md space-y-4">
          <h3 className="text-2xl font-bold text-white">{t[lang].noFields}</h3>
          <p className="text-gray-400">{t[lang].noMonitoringDesc}</p>
          <Link href="/dashboard/crop-monitoring/new">
            <Button className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-glow hover:shadow-glow-lg transition-all">
              <Plus className="h-4 w-4" />
              {t[lang].addMonitoring}
            </Button>
          </Link>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-400 to-emerald-500 bg-clip-text text-transparent">
            {t[lang].title}
          </h1>
          <p className="text-sm text-gray-400">
            {currentField.farm.name} · {currentField.cropType || ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="glass-card border-white/10 hover:border-green-500/50 hover:shadow-glow transition-all"
          >
            {lang === "ar" ? "EN" : "ع"}
          </Button>
          <Link href="/dashboard/crop-monitoring/new">
            <Button className="gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-glow hover:shadow-glow-lg transition-all">
              <Plus className="h-4 w-4" />
              {t[lang].addMonitoring}
            </Button>
          </Link>
        </div>
      </div>

      {currentField.location && (
        <SatelliteMap
          latitude={currentField.location.latitude}
          longitude={currentField.location.longitude}
          fieldName={currentField.name}
          ndviValue={currentField.satellite?.ndvi ?? currentField.historical.cropMonitoring[0]?.ndvi ?? 0.5}
          healthStatus={currentField.historical.cropMonitoring[0]?.healthStatus ?? "good"}
          lang={lang}
        />
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {monitoringEntries.map(({ field, record }) => (
          <Card
            key={`${record.id}-${field.id}`}
            className="glass-card p-6 border-white/10 hover:border-green-500/50 hover:shadow-glow transition-all group"
          >
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1 group-hover:text-green-400 transition-colors">
                      {field.name}
                    </h3>
                    <p className="text-sm text-gray-400">
                      {t[lang].farm}: {field.farm.name}
                    </p>
                  </div>
                  <Badge className={`${getHealthColor(record.healthStatus)} border-0 shadow-glow`}>
                    {t[lang][(record.healthStatus ?? "good") as keyof typeof t.ar] || record.healthStatus || "-"}
                  </Badge>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {t[lang].date}:{" "}
                  {new Date(record.monitoringDate).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-US")}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/10">
                <div className="space-y-1">
                  <p className="text-xs text-gray-400">{t[lang].ndvi}</p>
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-400" />
                    <p className="text-lg font-bold text-green-400">{record.ndvi?.toFixed(2) ?? "N/A"}</p>
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-gray-400">{t[lang].evi}</p>
                  <div className="flex items-center gap-1">
                    <TrendingUp className="h-3 w-3 text-green-400" />
                    <p className="text-lg font-bold text-green-400">{record.evi?.toFixed(2) ?? "N/A"}</p>
                  </div>
                </div>
              </div>

              <Link href={`/dashboard/crop-monitoring/${record.id}`}>
                <Button variant="outline" size="sm" className="w-full bg-transparent">
                  {t[lang].viewDetails}
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="glass-card border-white/10 p-6 shadow-depth space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-white">{t[lang].collaborationTitle}</h2>
            <Select value={currentField.id} onValueChange={setSelectedFieldId}>
              <SelectTrigger className="w-48 bg-black/40 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 text-white border-white/10">
                {summary.fields.map((field) => (
                  <SelectItem key={field.id} value={field.id}>
                    {field.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <form onSubmit={submitCollaboration} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="collaboration-note" className="text-gray-300">
                {t[lang].newNote}
              </Label>
              <Textarea
                id="collaboration-note"
                value={collaborationState.note}
                onChange={(event) =>
                  setCollaborationState((prev) => ({ ...prev, note: event.target.value }))
                }
                placeholder={t[lang].notePlaceholder}
                className="bg-black/40 border-white/10 text-white"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label className="text-gray-300">{t[lang].attachImage}</Label>
                <Input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="cursor-pointer"
                />
                {collaborationState.imageData && (
                  <img
                    src={collaborationState.imageData}
                    alt="Collaboration preview"
                    className="mt-2 h-24 w-full rounded-md object-cover"
                  />
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-gray-300 flex items-center gap-2">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={collaborationState.isAlert}
                    onChange={(event) =>
                      setCollaborationState((prev) => ({ ...prev, isAlert: event.target.checked }))
                    }
                  />
                  {t[lang].markAsAlert}
                </Label>
                {collaborationState.isAlert && (
                  <div className="space-y-3 rounded-lg border border-white/10 bg-black/30 p-3">
                    <div className="space-y-1">
                      <Label className="text-gray-300" htmlFor="alert-title">
                        {t[lang].alertTitle}
                      </Label>
                      <Input
                        id="alert-title"
                        value={collaborationState.alertTitle}
                        onChange={(event) =>
                          setCollaborationState((prev) => ({ ...prev, alertTitle: event.target.value }))
                        }
                        className="bg-black/40 border-white/10 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-gray-300" htmlFor="alert-severity">
                        {t[lang].alertSeverity}
                      </Label>
                      <Select
                        value={collaborationState.alertSeverity}
                        onValueChange={(value: CollaborationFormState["alertSeverity"]) =>
                          setCollaborationState((prev) => ({ ...prev, alertSeverity: value }))
                        }
                      >
                        <SelectTrigger id="alert-severity" className="bg-black/40 border-white/10 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-900 text-white border-white/10">
                          <SelectItem value="low">{lang === "ar" ? "منخفض" : "Low"}</SelectItem>
                          <SelectItem value="medium">{lang === "ar" ? "متوسط" : "Medium"}</SelectItem>
                          <SelectItem value="high">{lang === "ar" ? "مرتفع" : "High"}</SelectItem>
                          <SelectItem value="critical">{lang === "ar" ? "حرج" : "Critical"}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={savingCollaboration}
              className="w-full gap-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 shadow-glow hover:shadow-glow-lg transition-all"
            >
              {savingCollaboration ? <Loader2 className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {t[lang].submit}
            </Button>
          </form>

          <div className="space-y-4">
            {collaborations.length === 0 ? (
              <p className="text-sm text-gray-400">No collaboration entries yet.</p>
            ) : (
              collaborations.map((entry) => (
                <div key={entry.id} className="rounded-lg border border-white/10 bg-black/30 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-white">{entry.authorName}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(entry.updatedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
                      </p>
                    </div>
                    <Badge variant="outline" className="border-green-400 text-green-300">
                      {entry.type}
                    </Badge>
                  </div>
                  {entry.note && <p className="text-sm text-gray-200 whitespace-pre-wrap">{entry.note}</p>}
                  {entry.imageData && (
                    <img src={entry.imageData} alt="Collaboration asset" className="h-40 w-full rounded-md object-cover" />
                  )}
                </div>
              ))
            )}
          </div>
        </Card>

        <div className="space-y-6">
          <Card className="glass-card border-white/10 p-6 shadow-depth space-y-4">
            <h2 className="text-xl font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-yellow-400" />
              {t[lang].sharedAlerts}
            </h2>
            {sharedAlerts.length === 0 ? (
              <p className="text-sm text-gray-400">No shared alerts.</p>
            ) : (
              <div className="space-y-3">
                {sharedAlerts.map((alert) => (
                  <Card
                    key={alert.id}
                    className="border border-yellow-500/40 bg-yellow-500/5 p-4 text-yellow-100"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-yellow-200">{alert.title}</h3>
                        <p className="text-sm text-yellow-100/80">{alert.message}</p>
                      </div>
                      <Badge className="bg-yellow-500 text-black capitalize">{alert.severity}</Badge>
                    </div>
                    <p className="text-xs text-yellow-200/80 mt-2">
                      {new Date(alert.createdAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
                    </p>
                  </Card>
                ))}
              </div>
            )}
          </Card>

          <Card className="glass-card border-white/10 p-6 shadow-depth space-y-4">
            <h2 className="text-xl font-semibold text-white">{t[lang].ingestion}</h2>
            <div className="space-y-3">
              {ingestionSources.map((source) => (
                <div
                  key={source.id}
                  className="rounded-lg border border-white/10 bg-black/30 p-4 flex flex-col gap-1"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-white">{source.label}</p>
                    <Badge
                      className={
                        source.status === "fresh"
                          ? "bg-green-500"
                          : source.status === "stale"
                          ? "bg-yellow-500"
                          : "bg-red-500"
                      }
                    >
                      {source.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-gray-400">{source.description}</p>
                  {source.lastSyncedAt && (
                    <p className="text-xs text-gray-500">
                      Last synced {new Date(source.lastSyncedAt).toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
                    </p>
                  )}
                </div>
              ))}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-gray-300 mb-2">{t[lang].feedbackLoopLabel}</h3>
              <ol className="list-decimal list-inside space-y-1 text-xs text-gray-400">
                {feedbackLoop.map((step, index) => (
                  <li key={index}>{step}</li>
                ))}
              </ol>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
