"use client"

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

      <section className="rounded-3xl border border-white/10 bg-background/40 p-6 space-y-4">
        <h2 className="text-2xl font-bold text-white">
          {isArabic ? "فريق Adham AgriTech" : "Adham AgriTech Team"}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {isArabic
            ? "نقود المنصة كفريق متعدد التخصصات يجمع مهندسي البرمجيات، مختصي الزراعة الدقيقة، وخبراء تصميم التجربة. يركز الفريق على بناء بنية تحتية رقمية متوازنة تجمع بين الذكاء الاصطناعي، صور الأقمار الصناعية، وإنترنت الأشياء مع هوية جمالية متناسقة." 
            : "The platform is led by a multidisciplinary team of software engineers, precision-agronomy specialists, and experience designers. We focus on a balanced, geometric system that fuses AI, satellite imagery, and IoT with a cohesive visual identity."}
        </p>
        <div className="grid gap-4 md:grid-cols-3 text-sm text-muted-foreground">
          {[
            isArabic ? "تحليلات زمنية للأقمار الصناعية" : "Temporal satellite analytics",
            isArabic ? "واجهات ثنائية اللغة" : "Bilingual experience design",
            isArabic ? "تكامل الحساسات وإنترنت الأشياء" : "Sensor & IoT orchestration",
          ].map((item) => (
            <div key={item} className="rounded-2xl border border-white/10 bg-background/60 p-4 text-center">
              {item}
            </div>
          ))}
        </div>
        <div className="text-xs text-muted-foreground">
          {isArabic
            ? "يمكن التواصل مع فريق الدعم عبر القنوات الرسمية المبيّنة في لوحة التحكم ودليل المنصة."
            : "Reach the support team through the official channels listed inside the dashboard and platform guide."}
        </div>
      </section>

      <section id="project-lead" className="rounded-3xl border border-white/10 bg-background/40 p-6 space-y-4">
        <h2 className="text-2xl font-bold text-white">
          {isArabic ? "منفّذ المشروع" : "Project Lead"}
        </h2>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {isArabic
            ? "أدهم يونس محمد أحمد مهندس برمجيات أول ومتخصص في البلوكتشين وتكامل الذكاء الاصطناعي، ويقيم في الأقصر – مصر. يمتلك خبرة متخصصة في تطوير العقود الذكية، إنترنت الأشياء، والزراعة الرقمية الذكية، ويقود منصة Adham-AgriTech برؤية ثورية لتحويل الزراعة إلى اقتصاد بيانات ذكي ومستدام."
            : "Adham Younes Mohamed Ahmed is a Senior Software Engineer and Blockchain & AI Integration Specialist based in Luxor, Egypt. He brings deep experience in smart-contract development, IoT, and digital agriculture, leading Adham-AgriTech with a bold vision to turn farming into a sustainable smart data-economy."}
        </p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {isArabic
            ? "يركّز على الدمج بين الأقمار الصناعية، الذكاء الاصطناعي، وإنترنت الأشياء لتمكين كل مزارع من اتخاذ قرارات مبنية على التحليل العلمي في الزمن الحقيقي."
            : "His current focus is bridging satellite sensing, AI-driven insights, and IoT systems so that every farmer can make science-based, real-time decisions."}
        </p>
        <div className="grid gap-4 text-sm text-primary sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-background/60 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-primary/70">Email</p>
            <a href="mailto:adham@adham-agritech.com" className="font-medium text-white hover:underline">
              adham@adham-agritech.com
            </a>
          </div>
          <div className="rounded-2xl border border-white/10 bg-background/60 p-4">
            <p className="text-xs uppercase tracking-[0.3em] text-primary/70">Phone</p>
            <a href="tel:+201110093730" className="font-medium text-white hover:underline">
              +20 111 009 3730
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
