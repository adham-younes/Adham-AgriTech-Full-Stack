"use client"

import { createContext, useContext, useMemo } from "react"
import { translations, type Language, type TranslationKey } from "@/lib/i18n/translations"
import { useLanguage as useLanguageState } from "@/lib/i18n/use-language"

interface LanguageContextValue {
  language: Language
  toggleLanguage: () => void
  setLanguage: (lang: Language) => void
  mounted: boolean
  t: (key: TranslationKey, params?: Record<string, string | number>) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

interface LanguageProviderProps {
  initialLanguage: Language
  children: React.ReactNode
}

const interpolate = (template: string, params?: Record<string, string | number>) => {
  if (!params) return template

  return Object.entries(params).reduce((result, [key, value]) => {
    return result.replace(new RegExp(`\\{${key}\\}`, "g"), String(value))
  }, template)
}

export function LanguageProvider({ initialLanguage, children }: LanguageProviderProps) {
  const { language, toggleLanguage, setLanguage, mounted } = useLanguageState(initialLanguage)

  const value = useMemo<LanguageContextValue>(() => {
    const translate = (key: TranslationKey, params?: Record<string, string | number>) => {
      const fallback = translations.en[key] ?? key
      const template = translations[language]?.[key] ?? fallback
      return interpolate(template, params)
    }

    return {
      language,
      toggleLanguage,
      setLanguage,
      mounted,
      t: translate,
    }
  }, [language, toggleLanguage, setLanguage, mounted])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useAppLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error("useAppLanguage must be used within a LanguageProvider")
  }

  return context
}
