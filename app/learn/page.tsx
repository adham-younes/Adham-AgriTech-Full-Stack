export default function LearnPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <section className="px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">المركز التعليمي</h1>
          <p className="text-muted-foreground mb-8">
            محتوى مبسّط وعملي حول الزراعة الذكية، الدفيئات، إضاءة النمو، وكيف تساعد صور الأقمار الصناعية في متابعة الحقول ورفع الإنتاجية.
          </p>

          <div className="space-y-10">
            <article className="glass-card rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-2">ما هي الزراعة الدقيقة؟</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                الزراعة الدقيقة هي استخدام البيانات (صور أقمار صناعية، مجسات، طقس) لاتخاذ قرارات دقيقة على مستوى الحقل أو حتى القطاع داخل الحقل. الفائدة: تقليل الهدر في المياه والأسمدة، وتحسين الإنتاجية وجودة المحصول.
              </p>
              <ul className="mt-3 list-disc pr-5 text-sm text-muted-foreground leading-relaxed">
                <li>خرائط مؤشرات نباتية (NDVI/EVI) لتحديد مناطق الإجهاد النباتي.</li>
                <li>جدولة الري بناءً على رطوبة التربة والتبخر والنتح.</li>
                <li>تسميد متغير الجرعة حسب الحاجة الفعلية لكل قطاع.</li>
              </ul>
            </article>

            <article className="glass-card rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-2">الدفيئة (البيوت المحمية) وإضاءة النمو</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                تُستخدم البيوت المحمية للتحكم الدقيق في الحرارة والرطوبة والضوء. تساعد مصابيح <em>Grow Light</em> على إطالة فترة الإضاءة وتحسين التمثيل الضوئي، خصوصاً في الشتاء أو البيئات منخفضة الإشعاع الشمسي.
              </p>
              <ul className="mt-3 list-disc pr-5 text-sm text-muted-foreground leading-relaxed">
                <li>اختيار طيف ضوئي مناسب (أحمر/أزرق) حسب مرحلة النمو.</li>
                <li>استخدام حساسات لتتبع شدة الإضاءة وفترات التشغيل المثلى.</li>
                <li>تحسين استهلاك الطاقة بمؤقتات ذكية وخوارزميات تحكم.</li>
              </ul>
            </article>

            <article className="glass-card rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-2">كيف تعمل صور الأقمار الصناعية لخدمة المزارع؟</h2>
              <p className="text-sm text-muted-foreground leading-relaxed">
                تعتمد المؤشرات النباتية مثل NDVI على انعكاس الضوء المرئي وتحت الأحمر القريب من الغطاء النباتي. ارتفاع NDVI يشير عادةً لصحة نباتية أفضل. تُمكّن صور Sentinel-2 وLandsat من متابعة الغطاء النباتي كل عدة أيام.
              </p>
              <ul className="mt-3 list-disc pr-5 text-sm text-muted-foreground leading-relaxed">
                <li>NDVI = (NIR - Red) / (NIR + Red).</li>
                <li>تكامل المنصة مع خدمة صور الأقمار الصناعية يوفر خرائط حديثة للحقل.</li>
                <li>دمج القراءات مع بيانات الطقس يرفع دقة التنبؤ بالمشكلات.</li>
              </ul>
            </article>

            <article className="glass-card rounded-2xl p-6">
              <h2 className="text-2xl font-semibold mb-2">نصائح سريعة لزيادة الإنتاجية</h2>
              <ul className="mt-2 list-disc pr-5 text-sm text-muted-foreground leading-relaxed">
                <li>ابدأ بتقسيم الحقل لمناطق إدارة فرعية (Zones) وفق خرائط NDVI.</li>
                <li>جدولة ري ذكية تربط التربة بالطقس لتقليل الفاقد.</li>
                <li>تحليل دوري للتربة مع توصيات تسميد متغيرة الجرعة.</li>
                <li>متابعة الآفات والأمراض بصور الهاتف لاقتراحات علاجية.</li>
              </ul>
            </article>
          </div>
        </div>
      </section>
    </main>
  )
}
