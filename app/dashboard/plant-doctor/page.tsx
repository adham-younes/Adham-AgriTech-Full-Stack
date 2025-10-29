"use client"

import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Stethoscope,
  UploadCloud,
  Activity,
  ShieldCheck,
  Lightbulb,
  Sparkles,
} from "lucide-react"

const SAMPLE_DIAGNOSES = [
  {
    crop: "Tomato",
    disease: "Early Blight",
    confidence: 0.92,
    management: [
      "Remove infected leaves and dispose away from the field",
      "Apply copper-based fungicide within 24 hours",
      "Improve airflow by adjusting plant spacing",
    ],
  },
  {
    crop: "Wheat",
    disease: "Stripe Rust",
    confidence: 0.88,
    management: [
      "Monitor neighboring fields for spread",
      "Apply triazole fungicide at flag leaf stage",
      "Prioritize resistant varieties for next season",
    ],
  },
]

export default function PlantDoctorPage() {
  const [activeDiagnosis, setActiveDiagnosis] = useState(0)

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-6 shadow-3d border border-emerald-500/20 bg-black/60">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1 text-sm text-emerald-200">
              <Stethoscope className="h-4 w-4" />
              Precision Crop Care
            </div>
            <h1 className="text-3xl font-bold text-white">Plant Doctor</h1>
            <p className="text-sm text-emerald-100/80 max-w-2xl leading-relaxed">
              Upload crop images and receive bilingual diagnoses powered by Adham AgriTech&apos;s vision models and agronomy knowledge base. Each insight includes recommended management actions aligned with Egyptian and global best practices.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                "Arabic & English guidance",
                "Confidence scoring",
                "Agronomist-approved playbooks",
              ].map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-3 py-1 text-xs text-emerald-200"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="relative h-48 w-full max-w-sm overflow-hidden rounded-2xl border border-emerald-500/30 bg-[radial-gradient(circle_at_top,#0f3d2c,transparent_60%),radial-gradient(circle_at_bottom,#14532d,transparent_55%)] bg-black/70 shadow-inner">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-emerald-100">
              <Sparkles className="h-8 w-8 text-emerald-300" />
              <p className="text-sm font-medium text-center px-6 leading-relaxed">
                Vision AI tuned for regional crops and bilingual agronomy guidance.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="glass-card border border-emerald-500/20">
          <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg text-white">
                <UploadCloud className="h-5 w-5 text-emerald-400" />
                Upload imagery
              </CardTitle>
              <CardDescription className="text-emerald-100/70">
                Drag and drop field photos or capture directly from the mobile app.
              </CardDescription>
            </div>
            <Button size="sm" variant="outline" className="border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/20">
              Launch capture workflow
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-dashed border-emerald-500/40 bg-emerald-500/5 p-6 text-center text-emerald-100">
              <p className="text-sm font-medium">Drop crop images</p>
              <p className="mt-2 text-xs text-emerald-100/70">
                Supports multi-angle shots and close-ups. Automatically anonymizes human faces.
              </p>
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-emerald-900/60 via-black to-emerald-700/40 p-6">
              <p className="text-xs uppercase tracking-wide text-emerald-300/80">Model stack</p>
              <ul className="mt-3 space-y-2 text-sm text-emerald-100/90">
                <li>• Vision transformer fine-tuned on regional crop datasets</li>
                <li>• Large language model summarization with agronomy prompts</li>
                <li>• Expert rules from Adham agronomists</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-card border border-emerald-500/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <ShieldCheck className="h-5 w-5 text-emerald-400" />
              Quality guarantees
            </CardTitle>
            <CardDescription className="text-emerald-100/70">
              Every diagnosis is reviewed against regional disease libraries before recommendations reach your team.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-emerald-100/80">
            <p>• Confidence threshold alerts when the AI is uncertain.</p>
            <p>• Escalation to Adham agronomists within 4 business hours for Enterprise accounts.</p>
            <p>• Traceable audit log stored in Supabase for compliance.</p>
          </CardContent>
        </Card>
      </div>

      <Card className="glass-card border border-emerald-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Activity className="h-5 w-5 text-emerald-400" />
            Recent diagnoses
          </CardTitle>
          <CardDescription className="text-emerald-100/70">
            Switch between sample cases to explore localized management playbooks.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {SAMPLE_DIAGNOSES.map((diagnosis, index) => (
                <Button
                  key={diagnosis.disease}
                  size="sm"
                  variant={activeDiagnosis === index ? "default" : "outline"}
                  onClick={() => setActiveDiagnosis(index)}
                  className={
                    activeDiagnosis === index
                      ? "bg-emerald-500 text-black hover:bg-emerald-400"
                      : "border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/10"
                  }
                >
                  {diagnosis.crop}
                </Button>
              ))}
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-black/50 p-6 shadow-inner">
              <h3 className="text-xl font-semibold text-white">
                {SAMPLE_DIAGNOSES[activeDiagnosis].disease}
              </h3>
              <p className="mt-2 text-sm text-emerald-100/80">
                Confidence {Math.round(SAMPLE_DIAGNOSES[activeDiagnosis].confidence * 100)}%
              </p>
              <h4 className="mt-4 text-sm font-semibold uppercase tracking-wide text-emerald-300/80">
                Recommended actions
              </h4>
              <ul className="mt-2 space-y-2 text-sm text-emerald-100/85">
                {SAMPLE_DIAGNOSES[activeDiagnosis].management.map((step) => (
                  <li key={step}>• {step}</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-emerald-900/60 via-black to-emerald-700/40 p-6 space-y-4 text-emerald-100/85">
            <h4 className="text-sm font-semibold uppercase tracking-wide text-emerald-300/80">
              Agronomist guidance snapshot
            </h4>
            <p className="text-sm">
              “Adham AgriTech models blend multispectral cues with climate data to ensure each diagnosis is both rapid and contextually accurate. Use the bilingual summary to coordinate field teams instantly.”
            </p>
            <p className="text-xs text-emerald-200/70">— Dr. Salma El-Shennawy, Lead Agronomist</p>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-card border border-emerald-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-white">
            <Lightbulb className="h-5 w-5 text-emerald-400" />
            Knowledge capsules
          </CardTitle>
          <CardDescription className="text-emerald-100/70">
            Continuous education modules grounded in precision agriculture best practices.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          {[
            {
              title: "Integrating satellite indices",
              description:
                "Use NDVI & EVI trends from Sentinel-2 to schedule scouting before symptoms appear.",
            },
            {
              title: "Localized pest alerts",
              description:
                "Combine OpenWeather humidity curves with Adham pest risk models to trigger preventive sprays only when needed.",
            },
            {
              title: "Sustainable spray programs",
              description:
                "Rotate modes of action and document in the reports module to maintain compliance and export readiness.",
            },
          ].map((capsule) => (
            <div
              key={capsule.title}
              className="rounded-2xl border border-emerald-500/30 bg-black/50 p-5 text-sm text-emerald-100/80 shadow-inner"
            >
              <h4 className="text-base font-semibold text-white">{capsule.title}</h4>
              <p className="mt-2 text-sm leading-relaxed">{capsule.description}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
