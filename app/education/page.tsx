export default function EducationPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">التعليم الزراعي الذكي والدقيق</h1>
        <p className="text-gray-400 mt-2">دليل مبسّط للمزارع المصري لاستخدام التقنيات الحديثة لزيادة الإنتاجية وتقليل التكاليف.</p>
      </div>

      <section className="glass-card p-6 rounded-xl space-y-4">
        <h2 className="text-xl font-semibold">ما هو الزراعة الذكية؟</h2>
        <p className="text-sm text-gray-300">
          الزراعة الذكية تعتمد على البيانات (الطقس، التربة، الاستشعار، وصور الأقمار الصناعية) لاتخاذ قرارات أفضل حول الري، التسميد، وحماية المحاصيل.
        </p>
        <ul className="list-disc pl-6 text-sm text-gray-300 space-y-1">
          <li>إدارة دقيقة للري لتقليل الهدر</li>
          <li>تتبع حالة المحاصيل بالخرائط والذكاء الاصطناعي</li>
          <li>تنبيهات مبكرة للآفات والأمراض</li>
        </ul>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-card p-5 rounded-xl">
          <h3 className="font-semibold mb-2">إدارة المياه</h3>
          <p className="text-sm text-gray-300">استخدم قراءات رطوبة التربة والطقس لجدولة الري بدقة، وابدأ بالرّي بالتنقيط حيثما أمكن.</p>
        </div>
        <div className="glass-card p-5 rounded-xl">
          <h3 className="font-semibold mb-2">تحليل التربة</h3>
          <p className="text-sm text-gray-300">حلل التربة دوريًا وحدّد التسميد بناءً على النتائج لتفادي الزيادة غير الضرورية.</p>
        </div>
        <div className="glass-card p-5 rounded-xl">
          <h3 className="font-semibold mb-2">مراقبة المحاصيل</h3>
          <p className="text-sm text-gray-300">استخدم صور الأقمار الصناعية ومؤشرات الغطاء النباتي لمتابعة صحة المزروعات أسبوعيًا.</p>
        </div>
      </section>

      <section className="glass-card p-6 rounded-xl space-y-3">
        <h2 className="text-xl font-semibold">نصائح سريعة</h2>
        <ul className="list-disc pl-6 text-sm text-gray-300 space-y-1">
          <li>اختيار مواعيد الزراعة بناءً على توقعات الطقس</li>
          <li>تقسيم الحقل إلى مناطق وإدارة كل منطقة وفق بياناتها</li>
          <li>التوثيق المستمر للممارسات ونتائجها لقياس العائد</li>
        </ul>
      </section>
    </div>
  )
}


