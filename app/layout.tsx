import type React from "react"
import type { Metadata } from "next"
import { GeistSans } from "geist/font/sans"
import { GeistMono } from "geist/font/mono"
import { Analytics } from "@vercel/analytics/next"
import { Suspense } from "react"
import { LanguageProvider } from "@/components/language-provider"
import { getServerLanguage } from "@/lib/i18n/server-language"
import "./globals.css"

export const metadata: Metadata = {
  title: "Adham AgriTech - Smart Agriculture Platform",
  description: "Smart Agriculture Platform for Farmers - AI agronomy, satellite intelligence, and sensor-driven automation",
  generator: "v0.app",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const language = getServerLanguage()

  return (
    <html lang={language} dir={language === "ar" ? "rtl" : "ltr"} className="dark scroll-smooth">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
      </head>
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable} antialiased`}>
        <LanguageProvider initialLanguage={language}>
          <Suspense fallback={null}>{children}</Suspense>
        </LanguageProvider>
        <Analytics />
      </body>
    </html>
  )
}
