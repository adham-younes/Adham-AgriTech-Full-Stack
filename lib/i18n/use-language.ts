"use client"

import { useLanguageContext } from "./language-context"

export function useLanguage() {
  const { language, toggleLanguage, isReady } = useLanguageContext()

  return { language, toggleLanguage, mounted: isReady }
}
