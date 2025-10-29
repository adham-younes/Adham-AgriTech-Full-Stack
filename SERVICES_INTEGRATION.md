# خدمات التكامل الخارجية - External Services Integration

## نظرة عامة - Overview

يحتوي مشروع Adham AgriTech على تكاملات شاملة مع عدة خدمات خارجية لتوفير ميزات متقدمة للمزارعين.

## الخدمات المتكاملة - Integrated Services

### 1. Supabase (قاعدة البيانات)
- **الحالة**: ✅ يعمل بنجاح
- **الاستخدام**: قاعدة البيانات والمصادقة والتخزين
- **الملفات**:
  - `lib/supabase/client.ts` - عميل المتصفح
  - `lib/supabase/server.ts` - عميل الخادم
  - `lib/supabase/middleware.ts` - معالج المصادقة

### 2. OpenWeather API (بيانات الطقس)
- **الحالة**: ✅ يعمل (يحتاج مفتاح API)
- **الاستخدام**: الطقس الحالي والتنبؤات
- **الملفات**:
  - `app/api/weather/route.ts` - نقطة نهاية الطقس
  - `app/dashboard/weather/page.tsx` - صفحة الطقس

### 3. Copernicus (الأقمار الصناعية)
- **الحالة**: ✅ يعمل بنجاح
- **الاستخدام**: صور الأقمار الصناعية وتحليل NDVI
- **الملفات**:
  - `lib/services/copernicus.ts` - خدمة Copernicus
  - `lib/satellite/earth-engine.ts` - معالجة بيانات الأقمار
  - `components/satellite-map.tsx` - خريطة الأقمار الصناعية

### 4. Groq AI (الذكاء الاصطناعي)
- **الحالة**: ✅ يعمل بنجاح
- **الاستخدام**: المساعد الذكي والتوصيات
- **الملفات**:
  - `app/api/ai-assistant/route.ts` - نقطة نهاية المساعد الذكي
  - `app/dashboard/ai-assistant/page.tsx` - صفحة المساعد الذكي

### 5. Plant Doctor AI (تشخيص الأمراض)
- **الحالة**: ⚙️ يتطلب مفتاح OpenAI
- **الاستخدام**: تشخيص أمراض المحاصيل وتوليد التوصيات الثنائية اللغة
- **الملفات**:
  - `lib/services/crop-diagnosis.ts` - فحوصات الاتصال بنموذج التشخيص
  - `app/dashboard/plant-doctor/page.tsx` - تجربة طبيب المحاصيل

### 6. Pest Intelligence (ذكاء الآفات)
- **الحالة**: ⚙️ يتطلب مفاتيح OpenWeather وAGRI_PEST_MODEL_API_KEY
- **الاستخدام**: التنبؤ بدورة حياة الآفات وإطلاق التنبيهات الوقائية
- **الملفات**:
  - `lib/services/pest-monitoring.ts` - فحوصات تكامل نماذج الآفات
  - `app/dashboard/pest-monitoring/page.tsx` - لوحة مراقبة المخاطر

### 7. Stripe (المدفوعات)
- **الحالة**: ✅ مُكوّن
- **الاستخدام**: معالجة الدفع والاشتراكات
- **الملفات**:
  - `app/api/stripe/route.ts` - نقطة نهاية Stripe

## اختبار الخدمات - Testing Services

### نقطة نهاية فحص الصحة
\`\`\`bash
curl http://localhost:3003/api/services/health
\`\`\`

**الاستجابة**:
\`\`\`json
{
  "status": "healthy",
  "timestamp": "2025-10-21T04:30:00Z",
  "services": {
    "weather": {
      "status": "success",
      "message": "OpenWeather connection successful"
    },
    "copernicus": {
      "status": "success",
      "message": "Copernicus connection successful"
    },
    "remoteSensing": {
      "status": "success",
      "message": "Google Earth Engine credentials configured"
    },
    "cropDiagnosis": {
      "status": "success",
      "message": "Crop diagnosis AI credentials configured"
    },
    "pestModels": {
      "status": "success",
      "message": "Pest risk modeling credentials configured"
    },
    "supabase": {
      "status": "success",
      "message": "Supabase configured"
    }
  }
}
\`\`\`

## متغيرات البيئة - Environment Variables

### مطلوبة - Required
\`\`\`env
NEXT_PUBLIC_SUPABASE_URL=https://mxnkwudqxtgduhenrgvm.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
\`\`\`

### اختيارية - Optional
\`\`\`env
OPENWEATHER_API_KEY=your-key-here
OPENAI_API_KEY=your-key-here
AGRI_PEST_MODEL_API_KEY=your-key-here
GOOGLE_EARTHENGINE_SERVICE_ACCOUNT=your-service-account
GOOGLE_EARTHENGINE_PRIVATE_KEY=your-private-key
\`\`\`

## الصفحات المتاحة - Available Pages

| الصفحة | الرابط | الخدمات المستخدمة |
|--------|--------|------------------|
| لوحة التحكم | `/dashboard` | Supabase |
| الطقس | `/dashboard/weather` | OpenWeather |
| المساعد الذكي | `/dashboard/ai-assistant` | Groq |
| مراقبة المحاصيل | `/dashboard/crop-monitoring` | Copernicus, Supabase |
| طبيب المحاصيل | `/dashboard/plant-doctor` | OpenAI |
| ذكاء الآفات | `/dashboard/pest-monitoring` | OpenWeather, Pest Models |
| حالة الخدمات | `/dashboard/services` | جميع الخدمات |
| الشركاء | `/partners` | - |

## استكشاف الأخطاء - Troubleshooting

### الطقس لا يعمل
\`\`\`bash
# تحقق من المفتاح
echo $OPENWEATHER_API_KEY

# اختبر الاتصال
curl "https://api.openweathermap.org/data/2.5/weather?q=Cairo,EG&appid=YOUR_KEY&units=metric"
\`\`\`

### تنبيهات الآفات لا تصل
\`\`\`bash
# تأكد من توفر المفاتيح
echo $OPENWEATHER_API_KEY
echo $AGRI_PEST_MODEL_API_KEY

# اختبر استجابة خدمة الحالة
curl http://localhost:3003/api/services/health | jq '.services.pestModels'
\`\`\`

### الأقمار الصناعية لا تعمل
\`\`\`bash
# تحقق من بيانات Copernicus
# راجع lib/services/copernicus.ts
\`\`\`

## الأمان - Security

### قائمة التحقق - Checklist
- [ ] جميع المفاتيح السرية في `.env.local`
- [ ] `.env.local` في `.gitignore`
- [ ] لا توجد مفاتيح في الكود
- [ ] تم تجديد المفاتيح المكشوفة
- [ ] تم ضبط حدود الاستخدام

### أفضل الممارسات - Best Practices
1. استخدم متغيرات بيئة مختلفة للتطوير والإنتاج
2. جدّد المفاتيح بانتظام
3. راقب استخدام الخدمات
4. فعّل الإشعارات عند تجاوز الحدود

## الدعم - Support

للمزيد من المعلومات، راجع:
- [Supabase Docs](https://supabase.com/docs)
- [OpenWeather API](https://openweathermap.org/api)
- [Copernicus Dataspace](https://dataspace.copernicus.eu)
- [Groq API](https://console.groq.com)
- [FAO Plant Health](https://www.fao.org/plant-health)
