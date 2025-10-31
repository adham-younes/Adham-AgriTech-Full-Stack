"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

export type DashboardLanguage = "ar" | "en"

interface LanguageContextValue {
  language: DashboardLanguage
  direction: "rtl" | "ltr"
  toggleLanguage: () => void
  setLanguage: (value: DashboardLanguage) => void
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined)

const STORAGE_KEY = "adham-agritech-dashboard-language"
const COOKIE_KEY = "dashboardLanguage"

function resolveInitialLanguage(): DashboardLanguage {
  if (typeof window === "undefined") {
    return "ar"
  }

  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === "ar" || stored === "en") {
    return stored
  }

  const cookieMatch = document.cookie.match(new RegExp(`${COOKIE_KEY}=([^;]+)`))
  if (cookieMatch && (cookieMatch[1] === "ar" || cookieMatch[1] === "en")) {
    return cookieMatch[1]
  }

  const browserLang = navigator.language?.toLowerCase() ?? "ar"
  return browserLang.startsWith("ar") ? "ar" : "en"
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<DashboardLanguage>(() => {
    if (typeof window === "undefined") {
      return "ar"
    }
    return resolveInitialLanguage()
  })

  useEffect(() => {
    if (typeof window === "undefined") return

    const initial = resolveInitialLanguage()
    if (initial !== language) {
      setLanguage(initial)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (typeof window === "undefined") return
    window.localStorage.setItem(STORAGE_KEY, language)
    const oneYear = 60 * 60 * 24 * 365
    document.cookie = `${COOKIE_KEY}=${language}; path=/; max-age=${oneYear}; SameSite=Lax`
    document.documentElement.lang = language === "ar" ? "ar" : "en"
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr"
    document.body.dataset.direction = language === "ar" ? "rtl" : "ltr"
  }, [language])

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    direction: language === "ar" ? "rtl" : "ltr",
    toggleLanguage: () => setLanguage(prev => (prev === "ar" ? "en" : "ar")),
    setLanguage,
  }), [language])

  return (
    <LanguageContext.Provider value={value}>
      <div dir={value.direction} data-lang={language} className="min-h-screen">
        {children}
      </div>
    </LanguageContext.Provider>
  )
}

export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider")
  }
  return context
}
