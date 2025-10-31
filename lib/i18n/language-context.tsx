"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"

import { translations, type Language, type TranslationKey } from "./translations"

type Direction = "ltr" | "rtl"

interface LanguageContextValue {
  language: Language
  direction: Direction
  isReady: boolean
  setLanguage: (lang: Language) => void
  toggleLanguage: () => void
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

function formatTemplate(value: string, params?: Record<string, string | number>) {
  if (!params) return value

  return value.replace(/\{(\w+)\}/g, (match, key) => {
    if (params[key] === undefined || params[key] === null) {
      return match
    }
    return String(params[key])
  })
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("ar")
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return

    const stored = localStorage.getItem("language") as Language | null
    const browserPreference = navigator.language?.toLowerCase().startsWith("en") ? "en" : "ar"
    const initial = stored || browserPreference

    setLanguageState(initial)
    setIsReady(true)
  }, [])

  useEffect(() => {
    if (!isReady || typeof document === "undefined") return

    document.documentElement.lang = language
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
    localStorage.setItem("language", language)
  }, [language, isReady])

  const setLanguage = useCallback((lang: Language) => {
    setLanguageState(lang)
  }, [])

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === "ar" ? "en" : "ar"))
  }, [])

  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) => {
      const dictionary = translations[language]
      const fallback = translations.en
      const value = dictionary[key] ?? fallback[key] ?? key

      if (typeof value !== "string") {
        return key
      }

      return formatTemplate(value, params)
    },
    [language],
  )

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      direction: language === "ar" ? "rtl" : "ltr",
      isReady,
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, isReady, setLanguage, toggleLanguage, t],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguageContext() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error("useLanguageContext must be used within a LanguageProvider")
  }
  return context
}
