# 📋 Environment Variables لـ Vercel

## 🔑 المتغيرات اللي محتاج تضيفها في Vercel:

### 1. Supabase Variables:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 2. Weather API:
```
OPENWEATHER_API_KEY=bf14cf140dd3f8ddfd62b4fd9f6f9795
```

### 3. Maps API:
```
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=sk.eyJ1IjoiYWRoYW15b3VuZXMiLCJhIjoiY21oNG9hazRhMXU3ZDJtcjQ3dHRuc294eCJ9.HxS1sq3AKWkeq4r_Yx73MA
```

### 4. Other Variables:
```
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://your-app-name.vercel.app
```

---

## 🛠️ طريقة الإضافة في Vercel:

### 1. بعد ما تختار Project:
- اضغط على **Environment Variables**
- أضف كل متغير باسمه وقيمته

### 2. أهم حاجة:
- ✅ استبدل `xxxxxxxxxxxxxxxx` بالـ URL الصح
- ✅ استبدل المفاتيح بالـ keys الصح
- ✅ تأكد إن كل متغير مكتوب صح

---

## 🚀 خطوات النشر:

### 1. Connect Repository:
- GitHub → اختر Adham-AgriTech-Full-Stack

### 2. Add Environment Variables:
- انسخ المتغيرات من فوق

### 3. Deploy:
- اضغط **Deploy**
- استنى لحد ما يبني

### 4. Test:
- افتح الرابط اللي هيعطيكه
- جرب تسجيل الدخول بـ:
  - Email: `adham@agritech.com`
  - Password: `Adham123456`

---

## 🎯 لو واجهت مشاكل:

### Build Errors:
- تأكد إن Environment Variables مكتوبة صح
- تأكد إن الـ keys شغالة

### Runtime Errors:
- افتح Vercel Logs
- شوف الـ error messages
- عدل الـ variables لو محتاج

---

## 📱 بعد النشر:

### Features اللي هتشتغل:
- ✅ Login/Register
- ✅ Weather data
- ✅ Maps
- ✅ Dashboard
- ✅ PWA

### Features اللي محتاج keys:
- ❌ AI Assistant (محتاج OpenAI key)
- ❌ Satellite data (محتاج Copernicus)

**التطبيق هيشتغل 100% حتى لو keys مش مكتوبة!**
