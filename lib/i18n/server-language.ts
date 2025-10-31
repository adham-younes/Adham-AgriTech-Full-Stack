import { cookies, headers } from "next/headers"
import { type Language } from "@/lib/i18n/translations"

const SUPPORTED_LANGUAGES: Language[] = ["ar", "en"]

const isSupportedLanguage = (value: string | undefined): value is Language => {
  return !!value && SUPPORTED_LANGUAGES.includes(value as Language)
}

const detectFromAcceptLanguage = (): Language | null => {
  try {
    const acceptLanguage = headers().get("accept-language")
    if (!acceptLanguage) return null

    const preferred = acceptLanguage
      .split(",")
      .map((item) => item.trim().split(";")[0])
      .find((item) => SUPPORTED_LANGUAGES.includes(item as Language) || item.startsWith("en") || item.startsWith("ar"))

    if (!preferred) return null

    if (preferred.startsWith("en")) return "en"
    if (preferred.startsWith("ar")) return "ar"
  } catch (error) {
    console.warn("Failed to parse Accept-Language header", error)
  }

  return null
}

export function getServerLanguage(): Language {
  const stored = cookies().get("language")?.value
  if (isSupportedLanguage(stored)) {
    return stored
  }

  const acceptLanguage = detectFromAcceptLanguage()
  if (acceptLanguage) {
    return acceptLanguage
  }

  return "ar"
}
