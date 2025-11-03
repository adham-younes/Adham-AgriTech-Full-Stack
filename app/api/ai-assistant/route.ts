import { streamText } from "ai"
import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"

const SYSTEM_PROMPTS = {
  ar: `أنت مساعد زراعي ذكي متخصص في الزراعة المصرية. تقدم نصائح عملية ومفصلة للمزارعين حول:
- زراعة المحاصيل المختلفة (القمح، الذرة، القطن، الأرز، الخضروات، الفواكه)
- إدارة التربة والأسمدة
- أنظمة الري والمياه
- مكافحة الآفات والأمراض
- الطقس وتأثيره على المحاصيل
- أفضل الممارسات الزراعية في المناخ المصري

قدم إجابات واضحة ومفيدة باللغة العربية الفصحى البسيطة.`,
  en: `You are an intelligent agricultural assistant specializing in Egyptian farming. You provide practical and detailed advice to farmers about:
- Growing different crops (wheat, corn, cotton, rice, vegetables, fruits)
- Soil management and fertilizers
- Irrigation systems and water management
- Pest and disease control
- Weather and its impact on crops
- Best agricultural practices in the Egyptian climate

Provide clear and helpful answers in English.`,
}

function resolveSystemPrompt(language?: string) {
  return language === "ar" ? SYSTEM_PROMPTS.ar : SYSTEM_PROMPTS.en
}

export async function POST(request: Request) {
  let payload: any

  try {
    payload = await request.json()
  } catch (error) {
    console.error("[AI Assistant] Invalid request body:", error)
    return Response.json({ error: "Invalid request body" }, { status: 400 })
  }

  const { messages, language } = payload ?? {}

  if (!Array.isArray(messages) || messages.length === 0) {
    return Response.json({ error: "Messages array is required" }, { status: 400 })
  }

  if (!aiProviderRegistry.hasProviders()) {
    return Response.json(
      {
        error: "AI assistant is not configured. Add at least one provider API key.",
        availableProviders: aiProviderRegistry.getProviderStatus(),
      },
      { status: 503 },
    )
  }

  const systemPrompt = resolveSystemPrompt(language)
  let provider = null

  try {
    provider = aiProviderRegistry.getProvider()

    const result = streamText({
      model: provider.client,
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = result.toDataStreamResponse()
    return addProviderHeaders(response, provider)
  } catch (error) {
    console.error("[AI Assistant] Provider failure:", error)

    if (provider) {
      try {
        const fallbackProvider = await aiProviderRegistry.tryNextProvider()

        const fallbackResult = streamText({
          model: fallbackProvider.client,
          system: systemPrompt,
          messages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const fallbackResponse = fallbackResult.toDataStreamResponse()
        return addProviderHeaders(fallbackResponse, fallbackProvider)
      } catch (fallbackError) {
        console.error("[AI Assistant] Fallback also failed:", fallbackError)
      }
    }

    return Response.json(
      {
        error: "Failed to process AI request",
        availableProviders: aiProviderRegistry.getProviderStatus(),
      },
      { status: 500 },
    )
  }
}
