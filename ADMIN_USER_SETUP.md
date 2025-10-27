# 🔥 إنشاء مستخدم Admin لـ Adham AgriTech

## 📋 البيانات النهائية:
- **📧 Email:** `adham@agritech.com`
- **🔑 Password:** `Adham123456`
- **🎯 Role:** Admin

---

## 🛠️ الطريقة الأولى: Script (أسهل)

### 1. استبدل SERVICE_ROLE_KEY:
افتح ملف `create-user-admin.js` واستبدل:
```javascript
const SERVICE_ROLE_KEY = 'YOUR_SERVICE_ROLE_KEY_HERE';
```
بالـ key الحقيقي من Supabase.

### 2. شغل الـ script:
```bash
node create-user-admin.js
```

---

## 🛠️ الطريقة الثانية: Supabase Dashboard

### 1. اذهب لـ Dashboard:
```
https://supabase.com/dashboard/project/mxnkwudqxtgduhenrgvm
```

### 2. اذهب لـ:
- **Authentication** → **Users**
- اضغط **Add user**

### 3. ادخل البيانات:
- **Email:** `adham@agritech.com`
- **Password:** `Adham123456`
- **Confirm Password:** `Adham123456`
- ✅ **Auto-confirm user** (فعّلها)
- **User Metadata:**
  ```json
  {
    "name": "Adham Admin",
    "role": "admin",
    "farm_name": "Adham Farm"
  }
  ```

### 4. اضغط **Create user**

---

## 🚀 بعد الإنشاء:

### تسجيل الدخول:
1. افتح التطبيق بعد النشر
2. استخدم البيانات دي:
   - Email: `adham@agritech.com`
   - Password: `Adham123456`

### في Vercel:
- أضف الـ environment variables في Vercel
- Including `SUPABASE_SERVICE_ROLE_KEY`
- Deploy وادخل بالبيانات دي

---

## 📱 الميزات المتاحة للمستخدم:

✅ **Dashboard كامل**  
✅ **إدارة المزارع**  
✅ **مراقبة المحاصيل**  
✅ **الطقس والخرائط**  
✅ **PWA features**  
✅ **كل البيانات الحقيقية**  

---

## 🎯 النتيجة:

**مستخدم admin جاهز للدخول في النسخة المنتشرة على Vercel!**
