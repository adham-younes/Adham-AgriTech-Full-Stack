"use client"

import { Button } from "@/components/ui/button"
import { Globe } from "lucide-react"
import { useAppLanguage } from "@/components/language-provider"

export default function LanguageToggle() {
  const { language, toggleLanguage, mounted, t } = useAppLanguage()

  if (!mounted) {
    return null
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
        {language === "ar" ? t("switchToEnglish") : t("switchToArabic")}
      </span>
    </Button>
  )
}
