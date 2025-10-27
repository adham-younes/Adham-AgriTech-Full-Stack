"use client"

import { useState, useEffect, useRef } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Loader2, Send, Sparkles, User, Bot } from "lucide-react"

export default function AIAssistantPage() {
  const [lang, setLang] = useState<"ar" | "en">("ar")
  const [chatHistory, setChatHistory] = useState<any[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const handleInputChange = (e: any) => {
    setInput(e.target.value)
  }

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    if (!input.trim()) return

    const userMessage = { role: "user", content: input }
    setChatHistory(prev => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      // Demo response since OpenAI is not configured
      setTimeout(() => {
        const botResponse = {
          role: "assistant",
          content: lang === "ar" 
            ? "أنا مساعدك الزراعي الذكي. كيف يمكنني مساعدتك في زراعتك اليوم؟"
            : "I am your intelligent agricultural assistant. How can I help you with your farming today?"
        }
        setChatHistory(prev => [...prev, botResponse])
        setIsLoading(false)
      }, 1000)
    } catch (error) {
      console.error("Error sending message:", error)
      setIsLoading(false)
    }
  }

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chatHistory])

  const t = {
    ar: {
      title: "المساعد الذكي الزراعي",
      subtitle: "اسأل أي سؤال عن الزراعة والمحاصيل",
      placeholder: "اكتب سؤالك هنا...",
      send: "إرسال",
    },
    en: {
      title: "Smart Agricultural Assistant",
      subtitle: "Ask any question about farming and crops",
      placeholder: "Type your question here...",
      send: "Send",
    },
  }

  return (
    <div className="min-h-screen bg-black p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Sparkles className="h-8 w-8 text-green-400" />
            <h1 className="text-3xl font-bold text-white">
              {t[lang].title}
            </h1>
          </div>
          <p className="text-gray-400 mb-4">{t[lang].subtitle}</p>
          
          {/* Language Toggle */}
          <div className="flex justify-center gap-2">
            <Button
              variant={lang === "ar" ? "default" : "outline"}
              size="sm"
              onClick={() => setLang("ar")}
            >
              عربي
            </Button>
            <Button
              variant={lang === "en" ? "default" : "outline"}
              size="sm"
              onClick={() => setLang("en")}
            >
              English
            </Button>
          </div>
        </div>

        {/* Chat Container */}
        <Card className="bg-gray-900 border-gray-800 p-6">
          <div className="h-96 overflow-y-auto mb-4 space-y-4">
            {chatHistory.length === 0 ? (
              <div className="text-center text-gray-400 py-8">
                <Bot className="h-12 w-12 mx-auto mb-4 text-gray-600" />
                <p>{lang === "ar" ? "مرحباً! كيف يمكنني مساعدتك؟" : "Hello! How can I help you?"}</p>
              </div>
            ) : (
              chatHistory.map((message, index) => (
                <div
                  key={index}
                  className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`flex items-start gap-2 max-w-[80%] ${
                      message.role === "user" ? "flex-row-reverse" : ""
                    }`}
                  >
                    <div
                      className={`p-2 rounded-full ${
                        message.role === "user" ? "bg-green-600" : "bg-gray-700"
                      }`}
                    >
                      {message.role === "user" ? (
                        <User className="h-4 w-4 text-white" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>
                    <div
                      className={`p-3 rounded-lg ${
                        message.role === "user"
                          ? "bg-green-600 text-white"
                          : "bg-gray-800 text-gray-200"
                      }`}
                    >
                      {message.content}
                    </div>
                  </div>
                </div>
              ))
            )}
            {isLoading && (
              <div className="flex justify-start">
                <div className="flex items-start gap-2">
                  <div className="p-2 rounded-full bg-gray-700">
                    <Bot className="h-4 w-4 text-white" />
                  </div>
                  <div className="p-3 rounded-lg bg-gray-800">
                    <Loader2 className="h-4 w-4 text-gray-400 animate-spin" />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form onSubmit={handleSubmit} className="flex gap-2">
            <Input
              value={input}
              onChange={handleInputChange}
              placeholder={t[lang].placeholder}
              className="flex-1 bg-gray-800 border-gray-700 text-white"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-green-600 hover:bg-green-700"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </Card>

        {/* Demo Notice */}
        <div className="mt-4 text-center text-gray-500 text-sm">
          {lang === "ar" 
            ? "ملاحظة: هذا نسخة تجريبية. الردود الحقيقية تتطلب تكوين OpenAI."
            : "Note: This is a demo version. Real responses require OpenAI configuration."
          }
        </div>
      </div>
    </div>
  )
}
