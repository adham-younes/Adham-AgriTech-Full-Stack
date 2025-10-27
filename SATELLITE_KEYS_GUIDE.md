# 🛰️ دليل مفاتيح القمر الصناعي المجانية لـ Adham AgriTech

## 🎯 أفضل الخدمات المجانية:

### 1. **Sentinel Hub (الأقوى)**
- **الرابط:** https://www.sentinel-hub.com/
- **المجانية:** 30,000 API calls/month
- **الأقمار:** Sentinel-2, Sentinel-3, Landsat
- **الدقة:** 10 متر
- **التحليلات:** NDVI, EVI, Moisture, Health

**الحصول على المفاتيح:**
1. سجل في https://apps.sentinel-hub.com/
2. اذهب لـ Dashboard → User settings → OAuth clients
3. أنشئ client جديد
4. خذ Client ID و Client Secret

---

### 2. **NASA Earthdata (مجاني 100%)**
- **الرابط:** https://earthdata.nasa.gov/
- **المجانية:** غير محدودة
- **الأقمار:** MODIS, Landsat, Sentinel
- **الدقة:** 250 متر - 30 متر
- **التحليلات:** كل التحليلات الزراعية

**الحصول على المفاتيح:**
1. سجل في https://urs.earthdata.nasa.gov/
2. اذهب لـ Applications → Generate Application Token
3. خذ Username و Password

---

### 3. **Google Earth Engine (مجاني للبحث)**
- **الرابط:** https://earthengine.google.com/
- **المجانية:** غير محدودة للبحث
- **الأقمار:** كل الأقمار تقريبًا
- **الدقة:** 0.5 متر - 1 كم
- **التحليلات:** كل التحليلات المتاحة

---

### 4. **USGS EarthExplorer (مجاني)**
- **الرابط:** https://earthexplorer.usgs.gov/
- **المجانية:** غير محدودة
- **الأقمار:** Landsat, Sentinel
- **الدقة:** 15 متر - 30 متر
- **التحليلات:** NDVI, EVI, Moisture

---

## 🌿 التحليلات الزراعية المتاحة:

### **NDVI (Normalized Difference Vegetation Index)**
- قياس صحة النبات
- المدى: -1 إلى 1
- الأخضر = صحة جيدة

### **EVI (Enhanced Vegetation Index)**
- أفضل للكثافة العالية
- أقل تأثير بالتربة

### **NDWI (Normalized Difference Water Index)**
- محتوى الماء في النبات
- مؤشر الري والجفاف

### **LAI (Leaf Area Index)**
- مساحة الأوراق
- مؤشر النمو

### **Moisture Stress**
- الإجهاد المائي
- مؤشر الري

---

## 🦠 أمراض النبات بالرؤية الحاسوبية:

### **PlantVillage API (مجاني)**
- **الرابط:** https://plantvillage.psu.edu/
- **المجانية:** 1000 requests/day
- **الأمراض:** 38 مرض للنباتات
- **الدقة:** 99.3%

### **CropDoc API**
- **الرابط:** https://cropdoc.org/
- **المجانية:** 500 requests/day
- **الأمراض:** 54 مرض للمحاصيل

### **iNaturalist API**
- **الرابط:** https://www.inaturalist.org/
- **المجانية:** غير محدودة
- **الأمراض والآفات**: 1000+

---

## 🔑 المفاتيح المطلوبة:

### **Sentinel Hub:**
```env
SENTINEL_CLIENT_ID=your_client_id
SENTINEL_CLIENT_SECRET=your_client_secret
```

### **NASA Earthdata:**
```env
NASA_USERNAME=your_username
NASA_PASSWORD=your_password
```

### **PlantVillage:**
```env
PLANTVILLAGE_API_KEY=your_api_key
```

---

## 🚀 روابط التسجيل المباشرة:

### **1. Sentinel Hub:**
https://apps.sentinel-hub.com/signup/

### **2. NASA Earthdata:**
https://urs.earthdata.nasa.gov/users/new

### **3. PlantVillage:**
https://plantvillage.psu.edu/api/

### **4. Google Earth Engine:**
https://earthengine.google.com/signup/

---

## 📊 مقارنة الخدمات:

| الخدمة | المجانية | الدقة | API Calls | التحليلات |
|--------|----------|-------|-----------|-----------|
| Sentinel Hub | 30K/month | 10m | REST API | كل التحليلات |
| NASA Earthdata | غير محدودة | 30m | REST API | NDVI, EVI |
| Google Earth Engine | غير محدودة | 0.5m | JavaScript | كل شيء |
| USGS | غير محدودة | 15m | Download | NDVI |

---

## 🎯 التوصية:

**ابدأ بـ Sentinel Hub:**
- أسهل في الاستخدام
- API واضح
- دقة 10 متر
- 30K call مجانية كفاية جدًا

**ثم أضف NASA Earthdata:**
- مجاني غير محدود
- بيانات تاريخية
- تحليلات متقدمة

**وأخيرًا PlantVillage:**
- كشف الأمراض
- دقة 99.3%
- سهل التكامل

**التطبيق هيولع من كتر المفاتيح!** 🔥
