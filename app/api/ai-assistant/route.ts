import { streamText } from "ai"
import { aiProviderRegistry, getAIModelWithFallback, addProviderHeaders } from "@/lib/ai/provider-registry"

export async function POST(request: Request) {
  let provider = null
  
  try {
    const { messages, language } = await request.json()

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

    // Get AI model with fallback handling
    const model = await getAIModelWithFallback()
    provider = aiProviderRegistry.getProvider()

    const result = streamText({
      model,
      system: systemPrompt,
      messages,
      temperature: 0.7,
      maxOutputTokens: 1000,
    })

    const response = result.toDataStreamResponse()
    
    // Add provider information to response headers
    if (provider) {
      return addProviderHeaders(response, provider)
    }
    
    return response
  } catch (error) {
    console.error("[AI Assistant] Error:", error)
    
    // Try fallback provider if initial attempt failed
    if (provider) {
      try {
        console.log("[AI Assistant] Attempting fallback provider...")
        const fallbackProvider = await aiProviderRegistry.tryNextProvider()
        const fallbackModel = fallbackProvider.client
        
        const { messages, language } = await request.json()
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

        const result = streamText({
          model: fallbackModel,
          system: systemPrompt,
          messages,
          temperature: 0.7,
          maxOutputTokens: 1000,
        })

        const response = result.toDataStreamResponse()
        return addProviderHeaders(response, fallbackProvider)
      } catch (fallbackError) {
        console.error("[AI Assistant] Fallback also failed:", fallbackError)
      }
    }
    
    return Response.json({ 
      error: "Failed to process AI request",
      availableProviders: aiProviderRegistry.getProviderStatus()
    }, { status: 500 })
  }
}
