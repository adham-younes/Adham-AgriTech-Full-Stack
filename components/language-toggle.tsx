"use client"

import { Button } from "@/components/ui/button"
import { Globe } from "lucide-react"
import { useLanguageContext } from "@/lib/i18n/language-context"

export default function LanguageToggle() {
  const { language, toggleLanguage, isReady, t } = useLanguageContext()

  if (!isReady) {
    return <div className="h-9 w-[110px] animate-pulse rounded-full bg-white/10" aria-hidden="true" />
  }

  return (
    <Button
      onClick={toggleLanguage}
      variant="outline"
      size="sm"
      className="gap-2 glass-card border-primary/30 hover:border-primary/60 hover:scale-105 transition-all duration-300 bg-transparent"
    >
      <Globe className="h-4 w-4" />
      <span className="text-xs sm:text-sm">
        {language === "ar" ? t("languageEnglish") : t("languageArabic")}
      </span>
    </Button>
  )
}
