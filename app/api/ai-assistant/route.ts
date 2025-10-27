import { NextResponse } from "next/server"
import { streamText } from "ai"

type IncomingMessage = {
  role?: unknown
  content?: unknown
}

type ChatMessage = {
  role: "user" | "assistant"
  content: string
}

export async function POST(request: Request) {
  try {
    const { messages, language } = await request.json()

    const normalizedLanguage: "ar" | "en" = language === "en" ? "en" : "ar"
    const rawMessages: IncomingMessage[] = Array.isArray(messages) ? messages : []
    const chatMessages: ChatMessage[] = rawMessages
      .map((message) => {
        if (!message || typeof message !== "object") {
          return null
        }

        const role = message.role === "assistant" ? "assistant" : "user"
        const content = typeof message.content === "string" ? message.content.trim() : ""

        if (!content) {
          return null
        }

        return { role, content }
      })
      .filter((message): message is ChatMessage => Boolean(message))

    if (chatMessages.length === 0) {
      return NextResponse.json({ error: "Invalid request payload" }, { status: 400 })
    }

    const systemPrompt =
      normalizedLanguage === "ar"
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

    const { text } = await streamText({
      model: "groq/llama-3.3-70b-versatile",
      system: systemPrompt,
      messages: chatMessages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const responseText = (await text)?.trim()

    if (!responseText) {
      return NextResponse.json({ error: "Empty response from AI model" }, { status: 502 })
    }

    return NextResponse.json({ response: responseText })
  } catch (error) {
    console.error("[v0] Error in AI assistant:", error)
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 })
  }
}
