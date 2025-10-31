"use client"

import { useMemo } from "react"
import Link from "next/link"
import { Sprout, Crosshair, ThermometerSun, Satellite, BarChart3, Radar } from "lucide-react"
import { useLanguage } from "@/lib/i18n/use-language"
import { Button } from "@/components/ui/button"
import { TopicCard, type BilingualText, type TopicCardHighlight } from "@/components/knowledge/TopicCard"

const heroCopy: Record<"en" | "ar", { title: string; subtitle: string; description: string }> = {
  en: {
    title: "Knowledge Hub",
    subtitle: "Curated intelligence for resilient agri-food systems",
    description:
      "Explore vetted insights on smart farming, precision agriculture, and climate-smart practices drawn from global research partners.",
  },
  ar: {
    title: "مركز المعرفة",
    subtitle: "معرفة مُختارة لبناء أنظمة زراعية وغذائية مرنة",
    description:
      "اكتشف أفضل الممارسات في الزراعة الذكية والزراعة الدقيقة والإدارة المناخية المستدامة استنادًا إلى مصادر بحثية موثوقة عالميًا.",
  },
}

interface KnowledgeTopic {
  id: string
  icon: React.ReactNode
  tone: "primary" | "emerald" | "amber"
  category: BilingualText
  title: BilingualText
  description: BilingualText
  highlights: TopicCardHighlight[]
  source: { label: BilingualText; url: string }
}

const topics: KnowledgeTopic[] = [
  {
    id: "smart-farming",
    icon: <Sprout className="size-6" />,
    tone: "primary",
    category: { en: "Smart Farming", ar: "الزراعة الذكية" },
    title: {
      en: "IoT-enabled farm operations",
      ar: "عمليات زراعية مدعومة بإنترنت الأشياء",
    },
    description: {
      en: "FAO's digital agriculture transformation guidance recommends combining field sensors, connected machinery, and decision support systems to automate irrigation, fertilisation, and crop scouting across mixed farms.",
      ar: "توصي منظمة الأغذية والزراعة (الفاو) ضمن إرشادات التحول الرقمي الزراعي بدمج الحساسات الحقلية والآلات المتصلة وأنظمة دعم القرار لأتمتة الري والتسميد والكشف عن حالة المحاصيل في الحقول المتنوعة.",
    },
    highlights: [
      {
        id: "smart-1",
        text: {
          en: "Deploy soil-moisture telemetry to close the data loop between fields and irrigation controllers.",
          ar: "استخدم القياسات عن بُعد لرطوبة التربة لإغلاق حلقة البيانات بين الحقول وأجهزة التحكم في الري.",
        },
      },
      {
        id: "smart-2",
        text: {
          en: "Automate input scheduling to reduce labour overheads and minimise water losses by up to 30%.",
          ar: "أتمتة جداول المدخلات لتقليل تكاليف العمالة والحد من فاقد المياه بنسبة تصل إلى 30٪.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: FAO (2023) Digital agriculture transformation and smart farming",
        ar: "المصدر: الفاو (2023) التحول الرقمي الزراعي والزراعة الذكية",
      },
      url: "https://www.fao.org/3/cb9479en.pdf",
    },
  },
  {
    id: "precision-agriculture",
    icon: <Crosshair className="size-6" />,
    tone: "emerald",
    category: { en: "Precision Agriculture", ar: "الزراعة الدقيقة" },
    title: {
      en: "Variable-rate optimisation",
      ar: "التحسين بالمعدلات المتغيرة",
    },
    description: {
      en: "The European Commission's precision agriculture knowledge base shows that multispectral mapping and prescription maps cut fertiliser costs while maintaining yields in cereal and horticulture systems.",
      ar: "يوضح دليل المعرفة للزراعة الدقيقة لدى المفوضية الأوروبية أن استخدام الخرائط متعددة الأطياف وخرائط التوزيع يخفّض تكاليف الأسمدة مع الحفاظ على الإنتاج في نظم الحبوب والبستنة.",
    },
    highlights: [
      {
        id: "precision-1",
        text: {
          en: "Use georeferenced yield layers to prioritise high-variability zones for soil sampling.",
          ar: "استخدم طبقات الإنتاجية المكانية لتحديد المناطق عالية التباين عند أخذ عينات التربة.",
        },
      },
      {
        id: "precision-2",
        text: {
          en: "Feed prescription zones directly into sprayers and planters equipped with ISOBUS controls.",
          ar: "اربط مناطق التوزيع مباشرة بآلات الرش والبذار المجهزة بأنظمة تحكم ISOBUS.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: European Commission Knowledge4Policy (2024) Precision Agriculture",
        ar: "المصدر: المفوضية الأوروبية - منصة المعرفة للسياسات (2024) الزراعة الدقيقة",
      },
      url: "https://knowledge4policy.ec.europa.eu/precision-agriculture_en",
    },
  },
  {
    id: "greenhouse-management",
    icon: <ThermometerSun className="size-6" />,
    tone: "amber",
    category: { en: "Greenhouse Management", ar: "إدارة البيوت المحمية" },
    title: {
      en: "Climate-responsive protected cultivation",
      ar: "زراعة محمية تستجيب للمناخ",
    },
    description: {
      en: "Wageningen University & Research highlights integrating energy screens, CO₂ dosing, and dynamic ventilation to stabilise greenhouse microclimates while cutting heating loads in temperate and arid contexts.",
      ar: "تشير جامعة فاخنغن للأبحاث إلى أن دمج ستائر الطاقة وحقن ثاني أكسيد الكربون والتهوية الديناميكية يثبت المناخ الدقيق داخل البيوت المحمية ويخفض استهلاك التدفئة في البيئات المعتدلة والجافة.",
    },
    highlights: [
      {
        id: "greenhouse-1",
        text: {
          en: "Track vapour pressure deficit (VPD) to balance transpiration with disease suppression.",
          ar: "راقب عجز ضغط البخار للحفاظ على توازن النتح مع الحد من الأمراض الفطرية.",
        },
      },
      {
        id: "greenhouse-2",
        text: {
          en: "Pair LED spectra tuning with fertigation analytics to steer vegetative or generative growth phases.",
          ar: "نسّق أطياف الإضاءة LED مع تحليلات التسميد بالري لتوجيه المراحل الخضرية أو الثمرية.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: Wageningen University & Research (2024) Greenhouse Horticulture",
        ar: "المصدر: جامعة فاخنغن للأبحاث (2024) بستنة البيوت المحمية",
      },
      url: "https://www.wur.nl/en/research-results/research-institutes/greenhouse-horticulture.htm",
    },
  },
  {
    id: "satellite-monitoring",
    icon: <Satellite className="size-6" />,
    tone: "primary",
    category: { en: "Satellite Monitoring", ar: "المراقبة بالأقمار الصناعية" },
    title: {
      en: "Sentinel-driven crop intelligence",
      ar: "ذكاء المحاصيل المعتمد على Sentinel",
    },
    description: {
      en: "Copernicus Sentinel constellations deliver cloud-penetrating radar and multispectral imagery that agricultural ministries leverage to estimate crop conditions and drought exposure at national scale.",
      ar: "توفر كوكبة Sentinel التابعة لبرنامج كوبرنيكوس صورًا رادارية ومتعددة الأطياف تخترق الغيوم وتستخدمها وزارات الزراعة لتقدير حالة المحاصيل والتعرض للجفاف على المستوى الوطني.",
    },
    highlights: [
      {
        id: "satellite-1",
        text: {
          en: "Monitor NDVI and moisture indices every 5 days to flag stress before field scouting.",
          ar: "راقب مؤشرات NDVI والرطوبة كل خمسة أيام لرصد الإجهاد قبل الجولات الحقلية.",
        },
      },
      {
        id: "satellite-2",
        text: {
          en: "Fuse SAR backscatter with ground weather stations to improve flood intelligence.",
          ar: "ادمج بيانات الرادار ذي الفتحة الاصطناعية مع محطات الطقس الأرضية لتحسين معلومات الفيضانات.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: Copernicus Programme (2024) Agriculture applications",
        ar: "المصدر: برنامج كوبرنيكوس (2024) تطبيقات الزراعة",
      },
      url: "https://www.copernicus.eu/en/applications/agriculture",
    },
  },
  {
    id: "data-analytics",
    icon: <BarChart3 className="size-6" />,
    tone: "emerald",
    category: { en: "Data Analytics", ar: "تحليلات البيانات" },
    title: {
      en: "Agri-intelligence and decision dashboards",
      ar: "ذكاء زراعي ولوحات اتخاذ القرار",
    },
    description: {
      en: "World Bank digital agriculture profiles emphasise combining farm management records with satellite and market feeds to benchmark productivity and monitor climate risk scenarios.",
      ar: "تشدد ملفات الزراعة الرقمية للبنك الدولي على دمج سجلات إدارة المزارع مع بيانات الأقمار الصناعية والأسواق لقياس الإنتاجية ومراقبة سيناريوهات مخاطر المناخ.",
    },
    highlights: [
      {
        id: "analytics-1",
        text: {
          en: "Build enterprise data lakes that ingest IoT telemetry, remote sensing, and ERP inputs.",
          ar: "أنشئ مخازن بيانات مؤسسية تستوعب قراءات إنترنت الأشياء، والاستشعار عن بُعد، وبيانات الأنظمة الإدارية.",
        },
      },
      {
        id: "analytics-2",
        text: {
          en: "Operationalise climate-risk KPIs for seasonal planning and financial disclosures.",
          ar: "فعّل مؤشرات أداء مخاطر المناخ للتخطيط الموسمي والإفصاحات المالية.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: World Bank (2023) Digital Agriculture Country Profiles",
        ar: "المصدر: البنك الدولي (2023) ملفات الزراعة الرقمية للدول",
      },
      url: "https://documents.worldbank.org/en/publication/documents-reports/documentdetail/099530123032520449/p1740690bf05690b08e2cf1874a7cf4bf7",
    },
  },
  {
    id: "remote-sensing",
    icon: <Radar className="size-6" />,
    tone: "amber",
    category: { en: "Remote Sensing", ar: "الاستشعار عن بُعد" },
    title: {
      en: "Operational remote sensing playbooks",
      ar: "أدلة تشغيلية للاستشعار عن بُعد",
    },
    description: {
      en: "NASA Harvest demonstrates how harmonising Landsat, Sentinel, and PlanetScope imagery improves crop classification accuracy for staple crops across Africa and MENA.",
      ar: "يوضح برنامج ناسا هارفست كيف يحسّن توحيد بيانات Landsat وSentinel وPlanetScope دقة تصنيف المحاصيل الأساسية في إفريقيا ومنطقة الشرق الأوسط وشمال أفريقيا.",
    },
    highlights: [
      {
        id: "remote-1",
        text: {
          en: "Automate atmospheric correction workflows before feeding imagery into ML classifiers.",
          ar: "أتمت إجراءات تصحيح الغلاف الجوي قبل إدخال الصور في مصنفات التعلم الآلي.",
        },
      },
      {
        id: "remote-2",
        text: {
          en: "Blend medium- and high-resolution scenes to resolve smallholder field boundaries.",
          ar: "ادمج اللقطات متوسطة وعالية الدقة لتحديد حدود حقول صغار المزارعين.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: NASA Harvest (2024) Remote sensing for agriculture",
        ar: "المصدر: ناسا هارفست (2024) الاستشعار عن بُعد للزراعة",
      },
      url: "https://nasaharvest.org/",
    },
  },
]

const featuredReports = [
  {
    id: "precision-irrigation-2025",
    tone: "emerald" as const,
    category: { en: "Whitepaper", ar: "ورقة بيضاء" },
    title: {
      en: "Precision Irrigation Benchmark 2025",
      ar: "المعيار المرجعي للري الدقيق 2025",
    },
    description: {
      en: "Comparative trials from ICBA and CGIAR quantifying water savings achieved with sensor-guided drip systems across date palm and greenhouse tomato production.",
      ar: "تجارب مقارنة من المركز الدولي للزراعة الملحية ومجموعة CGIAR تقيس وفورات المياه الناتجة عن أنظمة التنقيط الموجهة بالحساسات في نخيل التمر وطماطم البيوت المحمية.",
    },
    highlights: [
      {
        id: "report-irrigation-1",
        text: {
          en: "Average 27% water-use reduction while sustaining yields in arid coastal farms.",
          ar: "خفض متوسط استهلاك المياه بنسبة 27٪ مع الحفاظ على الإنتاج في المزارع الساحلية الجافة.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: ICBA & CGIAR (2024) Precision irrigation trials",
        ar: "المصدر: المركز الدولي للزراعة الملحية ومجموعة CGIAR (2024) تجارب الري الدقيق",
      },
      url: "https://www.biosaline.org/sites/default/files/2024-02/precision-irrigation-trials.pdf",
    },
    action: {
      href: "https://www.biosaline.org/sites/default/files/2024-02/precision-irrigation-trials.pdf",
      label: { en: "Download PDF", ar: "تحميل الملف" },
      download: true,
    },
  },
  {
    id: "controlled-environment-brief",
    tone: "amber" as const,
    category: { en: "Technical Brief", ar: "موجز تقني" },
    title: {
      en: "Controlled Environment Operations Checklist",
      ar: "قائمة مراجعة تشغيل البيوت المحمية",
    },
    description: {
      en: "Global G.A.P. greenhouse compliance guidance detailing HVAC, nutrient recirculation, and biosecurity checkpoints for export-ready horticulture.",
      ar: "إرشادات اعتماد Global G.A.P. للبيوت المحمية التي توضح نقاط التفتيش الخاصة بأنظمة التهوية والتبريد وإعادة تدوير المغذيات والأمن الحيوي لإنتاج بستنة جاهز للتصدير.",
    },
    highlights: [
      {
        id: "report-greenhouse-1",
        text: {
          en: "Document 42 critical control points mapped to Global G.A.P. version 6 requirements.",
          ar: "توثيق 42 نقطة تحكم حرجة متوافقة مع متطلبات الإصدار السادس من Global G.A.P.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: Global G.A.P. (2024) Greenhouse compliance checklist",
        ar: "المصدر: Global G.A.P. (2024) قائمة التحقق للبيوت المحمية",
      },
      url: "https://www.globalgap.org/.content/.galleries/Documents/230831_greenhouse_checklist_en.pdf",
    },
    action: {
      href: "https://www.globalgap.org/.content/.galleries/Documents/230831_greenhouse_checklist_en.pdf",
      label: { en: "Download Checklist", ar: "تحميل القائمة" },
      download: true,
    },
  },
  {
    id: "satellite-seasonal-monitor",
    tone: "primary" as const,
    category: { en: "Insight Report", ar: "تقرير تحليلي" },
    title: {
      en: "Sentinel Seasonal Crop Monitor Q1 2025",
      ar: "مراقب محاصيل Sentinel الموسمي - الربع الأول 2025",
    },
    description: {
      en: "Joint JRC and GEOGLAM outlook consolidating NDVI anomalies, soil moisture deficits, and rainfall deviation maps for key cereal baskets.",
      ar: "تقرير مشترك من مركز البحوث المشترك وGEOGLAM يجمع بيانات انحراف NDVI وعجز رطوبة التربة وخرائط انحراف الأمطار لسلال الحبوب الرئيسية.",
    },
    highlights: [
      {
        id: "report-satellite-1",
        text: {
          en: "Early warnings issued for Maghreb wheat belts following consecutive negative NDVI departures.",
          ar: "إطلاق إنذارات مبكرة لأحزمة القمح في المغرب العربي بعد انحرافات NDVI السلبية المتتالية.",
        },
      },
    ],
    source: {
      label: {
        en: "Source: JRC & GEOGLAM (2025) Global Crop Monitor",
        ar: "المصدر: مركز البحوث المشترك وGEOGLAM (2025) مراقب المحاصيل العالمي",
      },
      url: "https://mars.jrc.ec.europa.eu/asap/documents/CropMonitor_Global_2025_01.pdf",
    },
    action: {
      href: "https://mars.jrc.ec.europa.eu/asap/documents/CropMonitor_Global_2025_01.pdf",
      label: { en: "Read Seasonal Outlook", ar: "قراءة التوقع الموسمي" },
      download: true,
    },
  },
]

export default function KnowledgeHubPage() {
  const { language, toggleLanguage, mounted } = useLanguage()

  const activeLang = mounted ? language : "en"

  const hero = useMemo(() => heroCopy[activeLang], [activeLang])

  return (
    <div className="flex min-h-screen flex-col bg-background text-white">
      <header className="sticky top-0 z-40 border-b border-primary/20 bg-background/80 px-4 py-4 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="text-sm uppercase tracking-[0.4em] text-primary/80">Adham AgriTech</span>
            <span className="text-2xl font-semibold text-white">{hero.title}</span>
          </div>
          <Button
            onClick={toggleLanguage}
            variant="outline"
            size="sm"
            className="glass-card border-primary/30 bg-transparent"
          >
            {activeLang === "ar" ? "English" : "العربية"}
          </Button>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden px-4 py-16">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#1a2e19,transparent_70%)]" />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center gap-6 text-center">
            <p className="text-sm uppercase tracking-[0.35em] text-primary/70">{hero.subtitle}</p>
            <h1 className="text-4xl font-bold sm:text-5xl">{hero.title}</h1>
            <p className="max-w-3xl text-base text-gray-300">{hero.description}</p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-gray-400">
              <span className="rounded-full border border-primary/30 px-4 py-1">Smart Farming • الزراعة الذكية</span>
              <span className="rounded-full border border-primary/30 px-4 py-1">Precision • الدقة</span>
              <span className="rounded-full border border-primary/30 px-4 py-1">Remote Sensing • الاستشعار</span>
            </div>
            <Button asChild size="lg" className="glass-card border-primary/40 bg-primary/80 text-black">
              <Link href="#topics">{activeLang === "ar" ? "استكشف الموضوعات" : "Explore topics"}</Link>
            </Button>
          </div>
        </section>

        <section id="topics" className="relative px-4 py-16">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-primary/10 to-background" />
          <div className="relative mx-auto flex max-w-6xl flex-col gap-10">
            <div className="flex flex-col gap-3 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                {activeLang === "ar" ? "محاور أساسية للمعرفة الزراعية" : "Essential agri-knowledge pillars"}
              </h2>
              <p className="mx-auto max-w-3xl text-sm text-gray-300">
                {activeLang === "ar"
                  ? "بطاقات تعليمية ثنائية اللغة تترجم الأبحاث الرائدة إلى إجراءات عملية للمزارع والمهندسين."
                  : "Bilingual learning cards translate leading research into actionable next steps for agronomists and farm managers."}
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {topics.map((topic) => (
                <TopicCard key={topic.id} lang={activeLang} {...topic} />
              ))}
            </div>
          </div>
        </section>

        <section id="downloads" className="relative px-4 py-16">
          <div className="absolute inset-0 bg-gradient-to-r from-emerald-500/10 via-background to-primary/10" />
          <div className="relative mx-auto flex max-w-6xl flex-col gap-10">
            <div className="flex flex-col gap-3 text-center">
              <h2 className="text-3xl font-bold sm:text-4xl">
                {activeLang === "ar" ? "تقارير ومرشدات قابلة للتنزيل" : "Downloadable reports & playbooks"}
              </h2>
              <p className="mx-auto max-w-3xl text-sm text-gray-300">
                {activeLang === "ar"
                  ? "اخترنا أحدث الأوراق البيضاء والتقارير الموسمية لدعم التخطيط الزراعي المستند إلى البيانات."
                  : "We curated the latest whitepapers and seasonal monitors to anchor data-driven planning across your operations."}
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredReports.map((report) => (
                <TopicCard key={report.id} lang={activeLang} {...report} />
              ))}
            </div>
          </div>
        </section>

        <section className="relative px-4 py-16">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-black/40 to-background" />
          <div className="relative mx-auto flex max-w-5xl flex-col items-center gap-6 text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">
              {activeLang === "ar"
                ? "اربط التحليلات التشغيلية بمركز المعرفة"
                : "Connect operational analytics with the Knowledge Hub"}
            </h2>
            <p className="max-w-3xl text-sm text-gray-300">
              {activeLang === "ar"
                ? "تظهر التقارير المميزة أيضًا في لوحة تقارير المنصة لتجميع مؤشرات الأداء مع الأدلة الإرشادية والتحاليل الموسمية."
                : "Featured intelligence also populates the platform’s reports area so teams can align KPIs with how-to guides and seasonal risk briefs."}
            </p>
            <Button asChild variant="outline" size="lg" className="glass-card border-primary/30 bg-transparent">
              <Link href="/dashboard/reports">
                {activeLang === "ar" ? "عرض التقارير في لوحة التحكم" : "View reports in the dashboard"}
              </Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  )
}
