"use client"

import type React from "react"
import { useEffect, useMemo, useRef, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Loader2, Send, Sparkles, User, Bot, TriangleAlert } from "lucide-react"
import { useChat, type Message } from "ai"
import { useAppLanguage } from "@/components/language-provider"

export default function AIAssistantPage() {
  const { t, language, toggleLanguage } = useAppLanguage()
  const [chatHistory, setChatHistory] = useState<any[]>([])
  const [assistantError, setAssistantError] = useState<string | null>(null)
  const [historyUnavailable, setHistoryUnavailable] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  const supabase = useMemo(() => {
    if (!supabaseUrl || !supabaseAnonKey) {
      return null
    }
    return createBrowserClient(supabaseUrl, supabaseAnonKey)
  }, [supabaseAnonKey, supabaseUrl])

  const { messages, input, handleInputChange, handleSubmit, isLoading } = useChat({
    api: "/api/ai-assistant",
    body: { language },
    onFinish: async (message: Message) => {
      setAssistantError(null)

      if (!supabase) return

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
          void loadChatHistory()
        }
      } catch (error) {
        console.error("[ai-assistant] Error saving chat history:", error)
      }
    },
    onError: (error) => {
      console.error("[ai-assistant] Chat error:", error)
      const fallback = error instanceof Error && /Missing AI credentials/i.test(error.message)
        ? t("assistantMissingConfig")
        : t("assistantServiceUnavailable")
      setAssistantError(fallback)
    },
  })

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    void loadChatHistory()
  }, [supabase, language])

  const exampleQuestions = useMemo(
    () => [t("assistantExample1"), t("assistantExample2"), t("assistantExample3")],
    [t, language],
  )

  const submitMessage: React.FormEventHandler<HTMLFormElement> = (event) => {
    setAssistantError(null)
    handleSubmit(event)
  }

  async function loadChatHistory() {
    if (!supabase) {
      setHistoryUnavailable(true)
      return
    }

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from("ai_chat_history")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10)

      if (error) throw error
      setChatHistory(data || [])
    } catch (error) {
      console.error("[ai-assistant] Error loading chat history:", error)
      setHistoryUnavailable(true)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            {t("assistantTitle")}
          </h1>
          <p className="text-muted-foreground mt-1">{t("assistantSubtitle")}</p>
        </div>
        <Button variant="outline" size="sm" onClick={toggleLanguage}>
          {language === "ar" ? "EN" : "ع"}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="flex flex-col h-[600px]">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {assistantError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
                  <TriangleAlert className="h-4 w-4" />
                  <span>{assistantError}</span>
                </div>
              )}
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold">{t("assistantTitle")}</h3>
                    <p className="text-muted-foreground max-w-md">{t("assistantSubtitle")}</p>
                  </div>
                  <div className="space-y-3 w-full max-w-md">
                    <p className="text-sm font-medium text-muted-foreground">{t("assistantExamplesTitle")}</p>
                    {exampleQuestions.map((question, index) => (
                      <Button
                        key={index}
                        variant="outline"
                        className="w-full justify-start text-start h-auto py-3 px-4 bg-transparent"
                        onClick={() => {
                          handleInputChange({ target: { value: question } } as any)
                        }}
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

            <form onSubmit={submitMessage} className="p-4 border-t">
              <div className="flex gap-2">
                <Input
                  value={input}
                  onChange={handleInputChange}
                  placeholder={t("assistantPlaceholder")}
                  disabled={isLoading}
                  className="flex-1"
                  dir={language === "ar" ? "rtl" : "ltr"}
                />
                <Button type="submit" disabled={isLoading || !input.trim()} className="gap-2">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t("assistantSend")}
                </Button>
              </div>
            </form>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-4">{t("assistantRecentChats")}</h3>
            {historyUnavailable ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                {t("assistantHistoryUnavailable")}
              </p>
            ) : chatHistory.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">{t("assistantNoHistory")}</p>
            ) : (
              <div className="space-y-3">
                {chatHistory.slice(0, 5).map((chat) => (
                  <div key={chat.id} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                    <p className="text-sm font-medium line-clamp-2 mb-1">{chat.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {t("assistantHistoryTimestamp", {
                        date: new Date(chat.created_at).toLocaleDateString(language === "ar" ? "ar-EG" : "en-US"),
                      })}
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
