import { streamText } from "ai"
import { aiProviderRegistry, addProviderHeaders } from "@/lib/ai/provider-registry"

export async function POST(request: Request) {
  let payload: { messages: any; language?: string }

  try {
    payload = await request.json()
  } catch (error) {
    console.error("[AI Assistant] Invalid JSON payload:", error)
    return Response.json({ error: "Invalid request payload" }, { status: 400 })
  }

  const { messages, language } = payload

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

  let activeModel: ReturnType<typeof aiProviderRegistry.getActiveModel> | null = null

  try {
    activeModel = aiProviderRegistry.getActiveModel()

    const result = streamText({
      model: activeModel.model,
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = result.toDataStreamResponse()
    return addProviderHeaders(response, activeModel.provider)
  } catch (error) {
    console.error("[AI Assistant] Error:", error)

    if (activeModel) {
      aiProviderRegistry.markCurrentProviderUnavailable()
      try {
        console.log("[AI Assistant] Attempting fallback provider...")
        const fallback = aiProviderRegistry.tryNextModel()
        const fallbackResult = streamText({
          model: fallback.model,
          system: systemPrompt,
          messages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const fallbackResponse = fallbackResult.toDataStreamResponse()
        return addProviderHeaders(fallbackResponse, fallback.provider)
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
