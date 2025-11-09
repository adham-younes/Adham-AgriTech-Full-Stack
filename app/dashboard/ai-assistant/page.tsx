'use client'

import { useState, useEffect, useRef, useMemo, type ChangeEvent, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Loader2, Send, Sparkles, User, Bot, Upload, X, ChevronDown, ChevronUp, Clock } from 'lucide-react'
import { useTranslation } from '@/lib/i18n/use-language'

type Message = { id: string; role: 'user' | 'assistant'; content: string }
interface ImageAttachment {
  name: string
  data: string
  type: string
  size: number
}

export default function AIAssistantPage() {
  const { t, language, direction, toggleLanguage } = useTranslation()
  const isArabic = language === 'ar'
  const searchParams = useSearchParams()
  const [messages, setMessages] = useState<Message[]>([])
  const [chatHistory, setChatHistory] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [attachments, setAttachments] = useState<ImageAttachment[]>([])
  const [aiReady, setAiReady] = useState<boolean | null>(null)
  const [activeFieldId, setActiveFieldId] = useState(() => searchParams.get('field') ?? '')
  const [isMobileHistoryOpen, setIsMobileHistoryOpen] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const historyPanelId = 'ai-assistant-mobile-history'

  const supabase = useMemo(() => {
    try {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL
      const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      if (!url || !anonKey) {
        return null
      }
      return createBrowserClient(url, anonKey)
    } catch (error) {
      console.warn('[AI Assistant] Supabase client unavailable:', error)
      return null
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (supabase) {
      void loadChatHistory()
    }
  }, [supabase])

  useEffect(() => {
    async function checkProviders() {
      try {
        const res = await fetch('/api/ai-assistant/providers', { cache: 'no-store' })
        if (!res.ok) {
          setAiReady(null)
          return
        }
        const payload = await res.json()
        if (typeof payload?.availableCount === 'number') {
          setAiReady(payload.availableCount > 0)
        } else {
          setAiReady(null)
        }
      } catch {
        setAiReady(null)
      }
    }
    void checkProviders()
  }, [])

  const exampleQuestions = useMemo(
    () => [t('ai_assistant.example1'), t('ai_assistant.example2'), t('ai_assistant.example3')],
    [language, t],
  )
  const historyToggleLabel = isMobileHistoryOpen ? t('ai_assistant.history_toggle.hide') : t('ai_assistant.history_toggle.show')

  async function loadChatHistory() {
    try {
      if (!supabase) return
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data, error } = await supabase
        .from('ai_chat_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10)

      if (error) throw error
      setChatHistory(data || [])
    } catch (error) {
      console.error('[AI Assistant] Error loading chat history:', error)
    }
  }

  const helperText = isArabic
    ? 'ارفع صور النباتات أو التربة أو الآفات (حتى 4 ملفات) لتحليلها بالذكاء الاصطناعي.'
    : 'Upload up to four images of crops, soil, or pests for AI analysis.'

  const addImageLabel = isArabic ? 'إضافة صورة' : 'Add image'

  const handleFileSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? [])
    if (files.length === 0) return

    const remainingSlots = Math.max(0, 4 - attachments.length)
    const selectedFiles = files.slice(0, remainingSlots)

    selectedFiles.forEach((file) => {
      const reader = new FileReader()
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setAttachments((prev) => [...prev, { name: file.name, data: reader.result, type: file.type, size: file.size }])
        }
      }
      reader.readAsDataURL(file)
    })

    event.target.value = ''
  }

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, idx) => idx !== index))
  }

  const appendMessage = (message: Message) => {
    setMessages((prev) => [...prev, message])
  }

  const saveHistory = async (prompt: string, reply: string) => {
    if (!supabase) return
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return
      await supabase.from('ai_chat_history').insert({ user_id: user.id, message: prompt, response: reply, language })
    } catch (error) {
      console.error('[AI Assistant] Error saving history:', error)
    }
  }

  const sendChat = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault()

    const trimmed = input.trim()
    const shouldUseDefaultPrompt = trimmed.length === 0 && attachments.length > 0
    if (!trimmed && attachments.length === 0) return

    const userContent = shouldUseDefaultPrompt
      ? isArabic
        ? 'حلل الصور المرفوعة وحدد حالة المحصول والتربة مع الحلول المقترحة.'
        : 'Analyse the attached imagery, diagnose crop and soil status, and recommend precise actions.'
      : trimmed

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: userContent,
    }

    appendMessage(userMessage)
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage].map(({ role, content }) => ({ role, content })),
          language,
          fieldId: activeFieldId || undefined,
          images: attachments,
        }),
      })

      const data = await response.json()
      const replyContent = data?.reply
        ? String(data.reply)
        : isArabic
          ? 'تعذر تشغيل المساعد حالياً. الرجاء التحقق من إعدادات مزود الذكاء الاصطناعي.'
          : 'Assistant is currently unavailable. Please verify the AI provider settings.'

      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        content: replyContent,
      }
      appendMessage(assistantMessage)
      await saveHistory(userContent, replyContent)
    } catch (error) {
      console.error('[AI Assistant] Request failed:', error)
      const fallback = isArabic
        ? 'تعذر إرسال الطلب، يرجى المحاولة مرة أخرى بعد قليل.'
        : 'Unable to reach the assistant. Please try again shortly.'
      appendMessage({ id: `assistant-${Date.now()}`, role: 'assistant', content: fallback })
    } finally {
      setAttachments([])
      setIsLoading(false)
    }
  }

  const renderHistoryCard = (extraClasses?: string) => (
    <Card className={`p-4 ${extraClasses ?? ''}`}>
      <h3 className="font-semibold mb-4 text-base sm:text-lg">{t('ai_assistant.recent_chats')}</h3>
      {chatHistory.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">{t('ai_assistant.no_history')}</p>
      ) : (
        <div className="space-y-3">
          {chatHistory.slice(0, 5).map((chat) => (
            <div key={chat.id} className="p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
              <p className="text-sm font-medium line-clamp-2 mb-1">{chat.message}</p>
              <p className="text-xs text-muted-foreground">
                {new Date(chat.created_at).toLocaleDateString(isArabic ? 'ar-EG' : 'en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </Card>
  )

  return (
    <div className="space-y-6 lg:space-y-8 w-full max-w-6xl mx-auto" dir={direction}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            {t('ai_assistant.title')}
          </h1>
          <p className="text-muted-foreground mt-1 text-sm sm:text-base">{t('ai_assistant.subtitle')}</p>
        </div>
        <Button variant="outline" size="sm" onClick={toggleLanguage} className="w-full sm:w-auto">
          {language === 'ar' ? t('ai_assistant.language_toggle.label_en') : t('ai_assistant.language_toggle.label_ar')}
        </Button>
      </div>

      <div className="rounded-2xl border border-white/10 bg-background/40 p-4 sm:p-5 text-sm text-white/80 flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 max-w-2xl">
          <p className="font-semibold">
            {isArabic
              ? 'اربط المحادثة بحقل محدد للحصول على صور وإحصائيات الأقمار الصناعية الحية.'
              : 'Link the chat to a specific field to inject live EOSDA imagery and stats.'}
          </p>
          <span className="text-xs text-muted-foreground block">
            {isArabic ? 'استخدم الروابط من لوحة الأقمار الصناعية أو أدخل المعرف يدوياً.' : 'Use the links from the satellite dashboard or paste an ID manually.'}
          </span>
        </div>
        <div className="w-full sm:max-w-sm">
          <Input
            placeholder={isArabic ? 'مثال: field-alpha' : 'e.g. field-alpha'}
            value={activeFieldId}
            onChange={(event) => setActiveFieldId(event.target.value.trim())}
            className="w-full"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card className="flex flex-col min-h-[72dvh] sm:min-h-[420px] lg:min-h-0 lg:h-[640px]">
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
              {aiReady === false && (
                <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  {isArabic
                    ? 'المساعد غير مهيّأ. أضف مفتاح OpenAI أو Groq أو Google AI في متغيرات البيئة.'
                    : 'Assistant is not configured. Add an OpenAI, Groq, or Google AI key to environment variables.'}
                </div>
              )}
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                  <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
                    <Sparkles className="h-8 w-8 text-primary" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-semibold">{t('ai_assistant.title')}</h3>
                    <p className="text-muted-foreground max-w-md mx-auto">{t('ai_assistant.subtitle')}</p>
                  </div>
                  <div className="space-y-3 w-full max-w-md">
                    <p className="text-sm font-medium text-muted-foreground">{t('ai_assistant.examples_title')}</p>
                    {exampleQuestions.map((question, index) => (
                      <Button
                        key={index}
                        type="button"
                        variant="outline"
                        className="w-full justify-start text-start h-auto py-3 px-4 bg-transparent"
                        onClick={() => setInput(question)}
                      >
                        {question}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {messages.map((message) => (
                    <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {message.role === 'assistant' && (
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Bot className="h-5 w-5 text-primary" />
                        </div>
                      )}
                      <div className={`rounded-lg px-4 py-3 max-w-[92%] sm:max-w-[80%] ${message.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                        <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
                      </div>
                      {message.role === 'user' && (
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

            <form onSubmit={sendChat} className="p-4 border-t space-y-3">
              <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFileSelection} className="hidden" />

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
                <span>{helperText}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-2 w-full sm:w-auto justify-center"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={attachments.length >= 4 || isLoading}
                >
                  <Upload className="h-4 w-4" />
                  {addImageLabel}
                </Button>
              </div>

              {attachments.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {attachments.map((attachment, index) => (
                    <div key={`${attachment.name}-${index}`} className="relative rounded-lg border border-primary/20 bg-muted/40 p-3 pr-9">
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(index)}
                        className="absolute right-2 top-2 rounded-full bg-background/80 p-1 text-muted-foreground hover:text-destructive"
                        aria-label={isArabic ? 'إزالة الصورة' : 'Remove image'}
                      >
                        <X className="h-4 w-4" />
                      </button>
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 overflow-hidden rounded-md border border-primary/10 bg-background/60">
                          <img src={attachment.data} alt={attachment.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{attachment.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {(attachment.size / 1024).toFixed(1)} KB • {attachment.type || 'image'}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Input
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={attachments.length > 0 ? (isArabic ? 'اشرح الصور أو اترك الحقل فارغاً للتحليل التلقائي' : 'Add notes about the imagery or leave blank for automatic analysis') : t('ai_assistant.placeholder')}
                  disabled={isLoading}
                  className="flex-1"
                  dir={direction}
                />
                <Button type="submit" disabled={isLoading || (!input.trim() && attachments.length === 0)} className="gap-2">
                  {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {t('ai_assistant.send')}
                </Button>
              </div>
            </form>
          </Card>
          <div className="lg:hidden">
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between"
              onClick={() => setIsMobileHistoryOpen((prev) => !prev)}
              aria-expanded={isMobileHistoryOpen}
              aria-controls={historyPanelId}
            >
              <span className="flex items-center gap-2 text-sm font-medium">
                <Clock className="h-4 w-4" />
                {historyToggleLabel}
              </span>
              {isMobileHistoryOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
            {isMobileHistoryOpen && (
              <div id={historyPanelId} className="mt-3">
                {renderHistoryCard()}
              </div>
            )}
          </div>
        </div>

        <div className="hidden lg:block lg:pl-2">
          {renderHistoryCard('lg:sticky lg:top-4')}
        </div>
      </div>
    </div>
  )
}
