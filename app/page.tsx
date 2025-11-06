import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function HomePage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="relative overflow-hidden px-6 py-24 sm:py-32">
        <div className="mx-auto max-w-5xl text-center">
          <h1 className="text-5xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-glow">
            Adham AgriTech
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-muted-foreground max-w-3xl mx-auto">
            منصة الزراعة الذكية للمزارع المصري — ذكاء اصطناعي، صور أقمار صناعية، وحساسات لمراقبة الحقول بدقة واتخاذ قرارات مبنية على البيانات.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/auth/login">تسجيل الدخول</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="w-full sm:w-auto">
              <Link href="/dashboard/satellite">عرض الأقمار الصناعية</Link>
            </Button>
          </div>
        </div>
      </section>
    </main>
  )
}
