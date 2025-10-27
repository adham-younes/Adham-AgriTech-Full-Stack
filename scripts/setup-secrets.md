# إعداد متغيرات البيئة للنشر

## GitHub Secrets

قم بإضافة الـ secrets التالية إلى حساب GitHub الخاص بك:

### 1. Supabase
```
NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 2. Firebase
```
NEXT_PUBLIC_FIREBASE_API_KEY=your-firebase-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-firebase-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-firebase-app-id
```

### 3. External APIs
```
OPENAI_API_KEY=your-openai-api-key
OPENWEATHER_API_KEY=your-openweather-api-key
NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN=your-mapbox-access-token
GOOGLE_EARTH_ENGINE_SERVICE_ACCOUNT_KEY=your-service-account-key
COPERNICUS_USERNAME=your-copernicus-username
COPERNICUS_PASSWORD=your-copernicus-password
```

### 4. Vercel
```
VERCEL_TOKEN=your-vercel-token
VERCEL_ORG_ID=your-vercel-org-id
VERCEL_PROJECT_ID=your-vercel-project-id
```

## خطوات الإعداد

1. اذهب إلى GitHub repository
2. Settings > Secrets and variables > Actions
3. انقر على "New repository secret"
4. أضف كل متغير من المتغيرات أعلاه

## Vercel Environment Variables

1. اذهب إلى Vercel dashboard
2. اختر المشروع
3. Settings > Environment Variables
4. أضف نفس المتغيرات أعلاه
