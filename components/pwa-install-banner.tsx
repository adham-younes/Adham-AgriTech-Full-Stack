'use client'

import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { X } from 'lucide-react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const handler = (event: Event) => {
      event.preventDefault()
      setDeferredPrompt(event as BeforeInstallPromptEvent)
    }

    window.addEventListener('beforeinstallprompt', handler as EventListener)
    return () => window.removeEventListener('beforeinstallprompt', handler as EventListener)
  }, [])

  // Detect basic iOS Safari to show hint (no real prompt API)
  const isIos = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent)
  const isInStandalone =
    typeof window !== 'undefined' &&
    // iOS Safari
    ((window as any).navigator?.standalone === true ||
      // Other browsers
      window.matchMedia?.('(display-mode: standalone)').matches)

  const shouldShowInstallButton = !!deferredPrompt && !dismissed
  const shouldShowIosHint = isIos && !isInStandalone && !dismissed

  if (!shouldShowInstallButton && !shouldShowIosHint) {
    return null
  }

  const handleInstallClick = async () => {
    if (!deferredPrompt) return
    await deferredPrompt.prompt()
    setDeferredPrompt(null)
  }

  return (
    <div
      className="fixed inset-x-0 z-40 flex justify-center px-3"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 0.5rem)" }}
    >
      <div className="flex max-w-xl flex-1 items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/90 px-3 py-2 text-xs text-emerald-50 shadow-lg backdrop-blur">
        <div className="flex-1">
          <p className="font-semibold">تثبيت تطبيق Adham AgriTech</p>
          {shouldShowInstallButton ? (
            <p className="mt-0.5 text-[11px] text-emerald-100/80">
              ثبّت المنصة كتطبيق على جهازك للوصول السريع وتحديثات تلقائية بعد كل نشر من Vercel.
            </p>
          ) : (
            <p className="mt-0.5 text-[11px] text-emerald-100/80">
              من سفاري على الآيفون: اضغط على زر المشاركة ثم اختر <strong>إضافة إلى الشاشة الرئيسية</strong> لتثبيت التطبيق
              وتلقي التحديثات تلقائيًا بعد كل نشر.
            </p>
          )}
        </div>
        {shouldShowInstallButton && (
          <Button size="sm" variant="secondary" className="whitespace-nowrap" onClick={handleInstallClick}>
            تثبيت الآن
          </Button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-900/40 text-emerald-100 hover:bg-emerald-800/80"
          aria-label="إغلاق"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}
