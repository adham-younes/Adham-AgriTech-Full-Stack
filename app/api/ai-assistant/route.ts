import { streamText } from "ai"

type Language = "ar" | "en"

interface ChatMessage {
  role: "user" | "assistant"
  content: string
}

export async function POST(request: Request) {
  try {
    const payload = await request.json()
    const messages: ChatMessage[] = Array.isArray(payload?.messages) ? payload.messages : []
    const language: Language = payload?.language === "en" ? "en" : "ar"

    if (messages.length === 0) {
      return Response.json({
        reply:
          language === "ar"
            ? "مرحباً! أخبرني كيف يمكنني مساعدتك في مزرعتك وسأعطيك خطة عملية فورية."
            : "Hello! Let me know how I can help on your farm and I'll share an actionable plan.",
      })
    }

    const systemPrompt =
      language === "ar"
        ? `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية ومفصلة للمزارعين حول:
- زراعة المحاصيل المختلفة (القمح، الذرة، القطن، الأرز، الخضروات، الفواكه)
- إدارة التربة والأسمدة
- أنظمة الري والمياه
- مكافحة الآفات والأمراض
- الطقس وتأثيره على المحاصيل
- أفضل الممارسات الزراعية في المناخ المصري

قدم إجابات واضحة ومفيدة باللغة العربية الفصحى البسيطة.`
        : `You are an intelligent agricultural assistant specializing in Egyptian farming. You provide practical and detailed advice to farmers about:
- Growing different crops (wheat, corn, cotton, rice, vegetables, fruits)
- Soil management and fertilizers
- Irrigation systems and water management
- Pest and disease control
- Weather and its impact on crops
- Best agricultural practices in the Egyptian climate

Provide clear and helpful answers in English.`

    const hasGroqKey = Boolean(process.env.GROQ_API_KEY)

    if (!hasGroqKey) {
      const reply = generateFallbackResponse(messages, language)
      return Response.json({ reply, fallback: true })
    }

    const result = await streamText({
      model: "groq/llama-3.3-70b-versatile",
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxTokens: 1000,
    })

    const text = await result.text
    return Response.json({ reply: text })
  } catch (error) {
    console.error("[v0] Error in AI assistant:", error)
    return Response.json({ error: "Failed to process request" }, { status: 500 })
  }
}

function generateFallbackResponse(messages: ChatMessage[], language: Language) {
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user")?.content ?? ""
  const normalized = lastUserMessage.toLowerCase()

  const topic = detectTopic(normalized)
  const responseMap = fallbackTemplates[language]

  const base = responseMap.intro.replace("{{topic}}", responseMap.topics[topic])
  const actions = responseMap.actions[topic]
  const sensors = responseMap.sensors.join("\n")
  const reminders = responseMap.reminders.join("\n")

  return `${base}\n\n${responseMap.headings.plan}\n${actions.map((step, index) => `${index + 1}. ${step}`).join("\n")}\n\n${responseMap.headings.monitoring}\n${sensors}\n\n${responseMap.headings.reminder}\n${reminders}`
}

type Topic = "irrigation" | "soil" | "pests" | "weather" | "harvest" | "general"

function detectTopic(message: string): Topic {
  const matches = (keywords: string[]) => keywords.some((keyword) => message.includes(keyword))

  if (matches(["ري", "irrig", "drip", "watering", "moisture"])) return "irrigation"
  if (matches(["تربة", "soil", "fert", "سماد", "ph", "salinity"])) return "soil"
  if (matches(["آفة", "pest", "disease", "worm", "حشرة", "مرض"])) return "pests"
  if (matches(["طقس", "weather", "rain", "heat", "wave", "حرارة", "رياح"])) return "weather"
  if (matches(["حصاد", "harvest", "yield", "تسويق", "market"])) return "harvest"
  return "general"
}

const fallbackTemplates: Record<Language, {
  intro: string
  topics: Record<Topic, string>
  actions: Record<Topic, string[]>
  sensors: string[]
  reminders: string[]
  headings: { plan: string; monitoring: string; reminder: string }
}> = {
  ar: {
    intro: "خطة سريعة استناداً إلى سؤالك حول {{topic}}:",
    topics: {
      irrigation: "إدارة الري",
      soil: "تحسين خصوبة التربة",
      pests: "مكافحة الآفات",
      weather: "التعامل مع حالة الطقس",
      harvest: "رفع جودة الحصاد",
      general: "تحسين أداء المزرعة",
    },
    headings: {
      plan: "خطوات عملية مقترحة:",
      monitoring: "مراقبة ذكية موصى بها:",
      reminder: "تذكيرات مهمة:",
    },
    actions: {
      irrigation: [
        "قم بقياس رطوبة التربة عند عمق 20-30 سم قبل كل دورة ري",
        "استخدم ري بالتنقيط صباحاً لتقليل الفاقد بالتبخر",
        "أعد جدولة فترات الري بناءً على توقعات الأمطار القادمة",
      ],
      soil: [
        "حلل عينات التربة كل 6 أشهر لضبط نسب النيتروجين والفوسفور",
        "أضف مادة عضوية (كمبوست) بمعدل 2 طن لكل فدان",
        "ثبّت محاصيل بقولية في الدورة الزراعية لتحسين تثبيت النيتروجين",
      ],
      pests: [
        "راقب الحقول صباحاً لرصد علامات الإصابة المبكرة",
        "استخدم مصائد فرمونية لتقليل استخدام المبيدات الكيميائية",
        "تأكد من تنظيف بقايا المحاصيل بعد الحصاد لمنع إعادة الإصابة",
      ],
      weather: [
        "قم بتثبيت أغطية لحماية الشتلات من الرياح القوية",
        "حدد جداول الري بناء على توقعات درجة الحرارة خلال الأيام القادمة",
        "استخدم شبكات تظليل بنسبة 30% أثناء موجات الحر",
      ],
      harvest: [
        "ابدأ القياس الدوري لنسبة الرطوبة في الحبوب أو الثمار قبل الحصاد",
        "جهز أماكن التهوية والتجفيف لتقليل الفاقد بعد الحصاد",
        "نسّق مسبقاً مع المشترين المحليين لضمان تسويق سريع",
      ],
      general: [
        "حدث سجل الحقل بالملاحظات اليومية (الري، التسميد، المعاينات)",
        "قارن بيانات النمو مع المواسم السابقة لاكتشاف مبكر لأي تراجع",
        "استخدم فرق استطلاع سريعة كل أسبوع لمتابعة حالة المحاصيل",
      ],
    },
    sensors: [
      "• حساس رطوبة تربة عند كل حقل حرج",
      "• محطة طقس مصغرة تقيس الحرارة والرياح",
      "• مصائد ذكية لمراقبة كثافة الحشرات",
    ],
    reminders: [
      "حدّث حالة الحقول داخل لوحة التحكم بعد تنفيذ كل خطوة",
      "شارك الملاحظات الحرجة مع فريقك عبر الإشعارات",
      "احفظ نتائج التحاليل في التقارير لسهولة الرجوع",
    ],
  },
  en: {
    intro: "Here is an actionable playbook for your question about {{topic}}:",
    topics: {
      irrigation: "irrigation management",
      soil: "soil fertility improvement",
      pests: "pest mitigation",
      weather: "weather preparation",
      harvest: "harvest optimization",
      general: "overall farm performance",
    },
    headings: {
      plan: "Recommended next steps:",
      monitoring: "Suggested smart monitoring:",
      reminder: "Remember to:",
    },
    actions: {
      irrigation: [
        "Measure soil moisture at 20-30 cm depth before each irrigation cycle",
        "Prefer early-morning drip irrigation to reduce evaporation losses",
        "Reschedule irrigation windows using the upcoming rainfall forecast",
      ],
      soil: [
        "Send soil samples every 6 months to balance NPK ratios",
        "Incorporate compost at 2 tons per feddan to boost organic matter",
        "Rotate with legumes to naturally fix nitrogen in the root zone",
      ],
      pests: [
        "Inspect the crop canopy at sunrise for early pest symptoms",
        "Deploy pheromone traps to lower pesticide dependence",
        "Remove crop residues after harvest to break the pest life cycle",
      ],
      weather: [
        "Install windbreaks or low tunnels before strong gusts arrive",
        "Adjust irrigation frequency according to the 5-day temperature outlook",
        "Use 30% shade nets during heat waves to protect tender crops",
      ],
      harvest: [
        "Start measuring grain or fruit moisture weekly ahead of harvest",
        "Prepare aerated drying/storage spaces to cut post-harvest losses",
        "Line up local buyers early so produce moves quickly to market",
      ],
      general: [
        "Log daily operations (irrigation, feeding, scouting) in your dashboard",
        "Benchmark growth data with previous seasons to flag anomalies early",
        "Schedule quick weekly scouting walks across each field block",
      ],
    },
    sensors: [
      "• Soil moisture probes in critical blocks",
      "• Compact weather station tracking temp & wind",
      "• Smart insect traps for population alerts",
    ],
    reminders: [
      "Update the dashboard status after you complete each step",
      "Share urgent notes with your team through notifications",
      "Archive lab results inside the reports module for quick access",
    ],
  },
}
