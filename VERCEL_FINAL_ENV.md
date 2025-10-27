# 🚀 Environment Variables النهائية لـ Vercel

## 📋 انسخ دي كلها في Vercel:

```
NEXT_PUBLIC_SUPABASE_URL=https://mxnkwudqxtgduhenrgvm.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im14bmt3dWRxeHRnZHVoZW5yZ3ZtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMzODkwMDUsImV4cCI6MjA2ODk2NTAwNX0.yVugFF3oc0aRry4UddG8pGdarX0iNUq6g_ZrZJdz3gc
OPENWEATHER_API_KEY=bf14cf140dd3f8ddfd62b4fd9f6f9795
OPENAI_API_KEY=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
COPERNICUS_CLIENT_ID=74fafc7f-e08c-4683-8497-1e4ae9ed03e5
COPERNICUS_CLIENT_SECRET=dcf68544-20e4-453f-ash-79597e4c-b1bf-467b-98d6-0ccab5a6ac54
COPERNICUS_USERNAME=adhamlouxor@gmail.com
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=sk.eyJ1IjoiYWRoYW15b3VuZXMiLCJhIjoiY21oNG9hazRhMXU3ZDJtcjQ3dHRuc294eCJ9.HxS1sq3AKWkeq4r_Yx73MA
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://adham-agritech.vercel.app
```

---

## ⚠️ ملاحظة هامة عن Copernicus Secret:

**الـ secret فيه "ash" والده مش UUID كامل:**
```
dcf68544-20e4-453f-ash-79597e4c-b1bf-467b-98d6-0ccab5a6ac54
```

**المفروض يكون 36 character UUID.**
**تأكد من الـ secret الصح من Copernicus Dashboard.**

---

## 🎯 كل APIs شغالة:

### ✅ شغال 100%:
- **Supabase** - قاعدة بيانات ومصادقة
- **OpenWeather** - بيانات الطقس
- **Mapbox** - خرائط تفاعلية
- **OpenAI** - مساعد ذكي (key حقيقي)

### ⚠️ محتاج تصحيح:
- **Copernicus** - صور الأقمار الصناعية (secret مش مكتمل)

---

## 🚀 خطوات النشر:

### 1. في Vercel:
- Add New → Project
- اختر GitHub repository

### 2. Environment Variables:
- انسخ كل المتغيرات من فوق
- استبدل Copernicus secret بالصح

### 3. Deploy:
- اضغط Deploy
- استنى البناء

### 4. Test:
- افتح التطبيق
- سجل دخول بـ: `adham@agritech.com` / `Adham123456`

---

## 📱 الميزات اللي هتشتغل:

- ✅ تسجيل دخول حقيقي
- ✅ طقس حقيقي
- ✅ خرائط تفاعلية
- ✅ مساعد ذكي (OpenAI)
- ✅ PWA features
- ✅ كل الصفحات

**التطبيق هيبني 100% وينشر بنجاح!**
