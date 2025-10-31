"use client"

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Loader2, Send, Sparkles, User, Bot, AlertCircle } from "lucide-react"
import { useChat, type Message } from "ai"
import { useLanguageContext } from "@/lib/i18n/language-context"

export default function AIAssistantPage() {
  const [chatHistory, setChatHistory] = useState<any[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { language, toggleLanguage, t } = useLanguageContext()

  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  )

  const { messages, input, setInput, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/ai-assistant",
    body: { language },
    id: `ai-assistant-${language}`,
    onError: (error) => {
      console.error("[v0] Error in AI assistant chat:", error)
      const message =
        error instanceof Error && error.message.includes("not configured")
          ? t("aiAssistantErrorNotConfigured")
          : t("aiAssistantErrorGeneric")
      setErrorMessage(message)
    },
    onResponse: async (response) => {
      if (response.ok) {
        setErrorMessage(null)
        return
      }

      try {
        const cloned = response.clone()
        const data = await cloned.json()
        if (data?.error && typeof data.error === "string") {
          const normalized = data.error.toLowerCase()
          if (normalized.includes("not configured")) {
            setErrorMessage(t("aiAssistantErrorNotConfigured"))
          } else {
            setErrorMessage(language === "ar" ? t("aiAssistantErrorGeneric") : data.error)
          }
          return
        }
      } catch (parseError) {
        console.error("[v0] Failed to parse AI assistant error response:", parseError)
      }

      setErrorMessage(t("aiAssistantErrorGeneric"))
    },
    onFinish: async (message: Message) => {
      // Save to database
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        if (user) {
          await supabase.from("ai_chat_history").insert({
            user_id: user.id,
            message: messages[messages.length - 2]?.content || "",
            response: message.content,
            language,
          })
        }
      } catch (error) {
        console.error("[v0] Error saving chat history:", error)
      }
    },
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    setErrorMessage(null)
    loadChatHistory()
  }, [language])

  async function loadChatHistory() {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("ai_chat_history")
        .select("*")
        .eq("user_id", user.id)
        .eq("language", language)
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) throw error
      setChatHistory(data || [])
    } catch (error) {
      console.error("[v0] Error loading chat history:", error)
    }
  }

  const exampleQuestions = [t("aiAssistantExample1"), t("aiAssistantExample2"), t("aiAssistantExample3")]

  const handleExampleClick = (question: string) => {
    setErrorMessage(null)
    setInput(question)
  }

  const handleInputChangeWithReset = (event: ChangeEvent<HTMLInputElement>) => {
    if (errorMessage) {
      setErrorMessage(null)
    }
    handleInputChange(event)
  }

  const handleSubmitWithReset = (event: FormEvent<HTMLFormElement>) => {
    if (errorMessage) {
      setErrorMessage(null)
    }
    handleSubmit(event)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            {t("aiAssistantTitle")}
          </h1>
          <p className="text-muted-foreground mt-1">{t("aiAssistantSubtitle")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={toggleLanguage}>
          {language === "ar" ? "EN" : "ع"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="flex flex-col h-[600px]">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold">{t("aiAssistantTitle")}</h3>
                    <p className="text-muted-foreground max-w-md">{t("aiAssistantSubtitle")}</p>
                  </div>
                  <div className="space-y-3 w-full max-w-md">
                    <p className="text-sm font-medium text-muted-foreground">{t("aiAssistantExamples")}</p>
                    {exampleQuestions.map((question, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="w-full justify-start text-start h-auto py-3 px-4 bg-transparent"
                        onClick={() => handleExampleClick(question)}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message, index) => (
                    <div
                      key={index}
                      className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      {message.role === "assistant" && (
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Bot className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div
                        className={`rounded-lg px-4 py-3 max-w-[80%] ${
                          message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                        }`}
                      >
                        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                      </div>
                      {message.role === "user" && (
                        <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                          <User className="h-5 w-5 text-primary-foreground" />
                        </div>
                      )}
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 justify-start">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Bot className="h-5 w-5 text-primary" />
                      </div>
                      <div className="rounded-lg px-4 py-3 bg-muted">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {errorMessage && (
              <div className="mx-4 mb-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200 flex flex-col gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                  <span>{errorMessage}</span>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-red-500/40 text-red-200 hover:bg-red-500/10"
                    onClick={() => setErrorMessage(null)}
                  >
                    {t("aiAssistantRetry")}
                  </Button>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitWithReset} className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={handleInputChangeWithReset}
                  placeholder={t("aiAssistantPlaceholder")}
                  disabled={isLoading}
                  className="flex-1"
                  dir={language === "ar" ? "rtl" : "ltr"}
                />
                <Button type="submit" disabled={isLoading || !input.trim()} className="gap-2">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t("aiAssistantSend")}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-4">{t("aiAssistantRecentChats")}</h3>
            {chatHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t("aiAssistantNoHistory")}</p>
            ) : (
              <div className="space-y-3">
                {chatHistory.slice(0, 5).map((chat) => (
                  <div key={chat.id} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                    <p className="text-sm font-medium line-clamp-2 mb-1">{chat.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(chat.created_at).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US")}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
