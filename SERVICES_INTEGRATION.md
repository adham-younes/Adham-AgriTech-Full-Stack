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

### 5. Field-Data Hub (محور بيانات الحقول)
- **الحالة**: ✅ يعمل بنجاح
- **الاستخدام**: تجميع بيانات الطقس والمستشعرات والأقمار الصناعية وتحويلها إلى مؤشرات NDVI/NDWI وتنبيهات الري
- **الملفات**:
  - `lib/field-data/hub.ts` - منطق المحور ومخزن التعاون
  - `app/dashboard/page.tsx` - لوحة محاور البيانات
  - `app/dashboard/collaboration/page.tsx` - استوديو التعاون الميداني

### 6. Stripe (المدفوعات)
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
    "sensors": {
      "status": "success",
      "message": "Telemetry streaming from IoT mesh"
    },
    "weather": {
      "status": "success",
      "message": "OpenWeather blend refreshed"
    },
    "satellite": {
      "status": "warning",
      "message": "Optical capture delayed by cloud cover"
    },
    "analytics": {
      "status": "success",
      "message": "NDVI/NDWI and anomaly models refreshed"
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
COPERNICUS_CLIENT_ID=your-id-here
COPERNICUS_CLIENT_SECRET=your-secret-here
\`\`\`

### تكاملات الاستشعار والذكاء - Sensor & Analytics Integrations
\`\`\`env
SENSOR_BROKER_URL=mqtt://broker.example.com:1883
SATELLITE_FALLBACK_API=https://synthetic-imagery.example.com
FIELD_DATA_HUB_WEBHOOK=https://api.example.com/hub/webhook
\`\`\`

## الصفحات المتاحة - Available Pages

| الصفحة | الرابط | الخدمات المستخدمة |
|--------|--------|------------------|
| لوحة التحكم | `/dashboard` | Supabase |
| الطقس | `/dashboard/weather` | OpenWeather |
| المساعد الذكي | `/dashboard/ai-assistant` | Groq |
| مراقبة المحاصيل | `/dashboard/crop-monitoring` | Copernicus, Supabase |
| استوديو التعاون | `/dashboard/collaboration` | Field-Data Hub |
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

### بيانات المستشعرات لا تصل للمحور
\`\`\`bash
# تحقق من اتصال MQTT أو بروكر الرسائل
nc -vz broker.example.com 1883

# راقب آخر رسالة مستلمة
curl http://localhost:3003/api/hub/overview | jq '.ingestion | map(select(.id == "sensors"))'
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
- [Ethereum Docs](https://ethereum.org/developers)
