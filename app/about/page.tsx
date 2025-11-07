"use client"

import Image from "next/image"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useTranslation } from "@/lib/i18n/use-language"

export default function AboutPage() {
  const { language } = useTranslation()
  const isArabic = language === "ar"

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-6">
      <h1 className="text-3xl font-bold">{isArabic ? "الرؤية والرسالة" : "Vision & Mission"}</h1>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{isArabic ? "رؤيتنا" : "Our Vision"}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {isArabic
              ? "تمكين كل مزارع من اتخاذ قرارات علمية باستخدام الذكاء الاصطناعي وصور الأقمار الصناعية وبيانات الحساسات — لزيادة الإنتاجية وحماية كل فدان."
              : "Empower every farmer to make scientific decisions using AI, satellite imagery, and sensor data — to maximize yield and protect every hectare."}
          </p>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{isArabic ? "الرسالة" : "Mission"}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc ps-6 text-sm text-muted-foreground space-y-1">
            <li>{isArabic ? "دمج بيانات الأقمار الصناعية مع الطقس والحساسات لتقديم مؤشرات قابلة للتنفيذ." : "Fuse satellite data with weather and sensors to deliver actionable indicators."}</li>
            <li>{isArabic ? "تقديم توصيات دقيقة مُفسّرة وليست مجرد أرقام." : "Provide precise, interpretable recommendations rather than raw numbers."}</li>
            <li>{isArabic ? "تخفيض تكلفة الإنتاج عبر إدارة ماء وسماد أكثر ذكاءً." : "Reduce production costs via smarter water and fertilizer management."}</li>
          </ul>
        </CardContent>
      </Card>

      <Card className="glass-card">
        <CardHeader>
          <CardTitle>{isArabic ? "المخطط المعماري المبسط" : "Simplified Architecture"}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-white/10 bg-background/40 p-4 overflow-x-auto">
            {/* Simple inline SVG diagram */}
            <svg width="760" height="220" viewBox="0 0 760 220" className="min-w-[720px]">
              <rect x="10" y="20" width="180" height="60" rx="8" fill="#0b1220" stroke="#3b82f6"/>
              <text x="100" y="55" textAnchor="middle" fill="#9ca3af" fontSize="12">{isArabic ? 'واجهة المستخدم (Next.js)' : 'UI (Next.js)'}</text>

              <rect x="220" y="20" width="160" height="60" rx="8" fill="#0b1220" stroke="#10b981"/>
              <text x="300" y="55" textAnchor="middle" fill="#9ca3af" fontSize="12">Supabase</text>

              <rect x="420" y="20" width="160" height="60" rx="8" fill="#0b1220" stroke="#22d3ee"/>
              <text x="500" y="55" textAnchor="middle" fill="#9ca3af" fontSize="12">EOSDA / Satellite</text>

              <rect x="600" y="20" width="150" height="60" rx="8" fill="#0b1220" stroke="#f59e0b"/>
              <text x="675" y="55" textAnchor="middle" fill="#9ca3af" fontSize="12">AI Providers</text>

              <rect x="220" y="120" width="160" height="60" rx="8" fill="#0b1220" stroke="#8b5cf6"/>
              <text x="300" y="155" textAnchor="middle" fill="#9ca3af" fontSize="12">{isArabic ? 'حساسات/IoT' : 'Sensors/IoT'}</text>

              <line x1="190" y1="50" x2="220" y2="50" stroke="#475569"/>
              <line x1="380" y1="50" x2="420" y2="50" stroke="#475569"/>
              <line x1="580" y1="50" x2="600" y2="50" stroke="#475569"/>
              <line x1="300" y1="120" x2="300" y2="80" stroke="#475569"/>
            </svg>
          </div>
        </CardContent>
      </Card>

      <section id="project-lead" className="grid gap-6 md:grid-cols-[1fr_1.4fr] items-center rounded-3xl border border-white/10 bg-background/40 p-6">
        <div className="relative h-64 w-full overflow-hidden rounded-2xl shadow-3d">
          <Image
            src="/assets/images/real_photos/project-lead.jpg"
            alt={isArabic ? "منفّذ المشروع" : "Project lead"}
            fill
            sizes="(min-width: 1024px) 320px, 100vw"
            className="object-cover"
            priority={false}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent" />
          <div className="absolute bottom-4 left-4 text-white">
            <p className="text-sm uppercase tracking-[0.3em] text-primary/80">
              {isArabic ? "منفّذ المشروع" : "Project Lead"}
            </p>
            <h3 className="text-2xl font-semibold">Adham Younes Mohamed Ahmed</h3>
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="text-2xl font-bold text-white">
            {isArabic ? "منفّذ المشروع / Project Lead" : "Project Lead"}
          </h2>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {isArabic
              ? "أدهم يونس محمد أحمد مهندس برمجيات أول ومتخصص في تكامل البلوكتشين والذكاء الاصطناعي من الأقصر. يقود منصة Adham-AgriTech برؤية تحويل الزراعة إلى اقتصاد بيانات ذكي، من خلال دمج الأقمار الصناعية، الذكاء الاصطناعي، وإنترنت الأشياء لتمكين المزارعين من اتخاذ قرارات علمية في الزمن الحقيقي."
              : "Adham Younes Mohamed Ahmed is a senior software engineer and blockchain & AI integration specialist based in Luxor, Egypt. He leads Adham-AgriTech with a bold vision to turn agriculture into a smart data economy, fusing satellites, AI insights, and IoT to empower farmers with science-based, real-time decisions."}
          </p>
          <div className="rounded-2xl bg-[#0f241b] border border-[#2F7D4E]/40 p-4 text-sm text-white/90 space-y-2">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-primary/80">Email</p>
              <a href="mailto:adham@adham-agritech.com" className="text-[#F4EBD0] hover:underline">
                adham@adham-agritech.com
              </a>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-primary/80">Phone</p>
              <a href="tel:+201110093730" className="text-[#F4EBD0] hover:underline">
                +20 111 009 3730
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
