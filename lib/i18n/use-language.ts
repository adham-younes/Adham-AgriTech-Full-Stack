"use client"

import { useEffect, useState } from "react"

export type Language = "ar" | "en"

const updateHtmlAttributes = (lang: Language) => {
  document.documentElement.lang = lang
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
}

const persistLanguage = (lang: Language) => {
  try {
    localStorage.setItem("language", lang)
  } catch (error) {
    console.warn("Failed to persist language preference", error)
  }

  document.cookie = `language=${lang}; path=/; max-age=31536000`
}

export function useLanguage(initialLanguage: Language = "ar") {
  const [language, setLanguage] = useState<Language>(initialLanguage)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    // Get language from localStorage or browser preference
    const stored = localStorage.getItem("language") as Language | null
    const browserLang = navigator.language.startsWith("en") ? "en" : "ar"
    const lang = stored || initialLanguage || browserLang

    setLanguage(lang)
    setMounted(true)

    // Update HTML attributes
    updateHtmlAttributes(lang)
    persistLanguage(lang)
  }, [initialLanguage])

  const setLanguageAndPersist = (lang: Language) => {
    setLanguage(lang)
    updateHtmlAttributes(lang)
    persistLanguage(lang)
  }

  const toggleLanguage = () => {
    const newLang: Language = language === "ar" ? "en" : "ar"
    setLanguageAndPersist(newLang)
  }

  return { language, toggleLanguage, setLanguage: setLanguageAndPersist, mounted }
}
