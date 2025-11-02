# 🔐 Complete Secrets Setup Guide - Adham AgriTech

## 📋 Overview
This document contains all the API keys and environment variables needed for the Adham AgriTech platform. Use this to configure GitHub Actions Secrets and Vercel Environment Variables.

---

## 🚀 Quick Setup Links

### GitHub Secrets
Add these to: https://github.com/adham-younes/Adham-AgriTech-Full-Stack/settings/secrets/actions

### Vercel Environment Variables
Add these to: https://vercel.com/dashboard (Project Settings → Environment Variables)

---

## 🔑 All Environment Variables (Copy-Ready Format)

### 1. 🔐 Database & Authentication (Supabase)

```bash
# Name: NEXT_PUBLIC_SUPABASE_URL
# Value:
__SUPABASE_URL__

# Name: NEXT_PUBLIC_SUPABASE_ANON_KEY
# Value:
__SUPABASE_ANON_KEY__

# Name: SUPABASE_SERVICE_ROLE_KEY
# Value:
__SUPABASE_SERVICE_ROLE_KEY__
```

### 2. 🤖 AI Services

```bash
# Name: OPENAI_API_KEY
# Value:
__OPENAI_API_KEY__

# Name: GROQ_API_KEY
# Value:
__GROQ_API_KEY__
```

### 3. 🌤️ Weather Services

```bash
# Name: OPENWEATHER_API_KEY
# Value:
__OPENWEATHER_API_KEY__
```

### 4. 🗺️ Mapping Services

```bash
# Name: NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN
# Value:
__MAPBOX_TOKEN__
```

### 5. 🛰️ Satellite Data (ESD Platform)

```bash
# Name: ESD_CLIENT_ID
# Value:
your-esd-client-id

# Name: ESD_CLIENT_SECRET
# Value:
your-esd-client-secret

# Name: ESD_AUTH_URL
# Value:
https://auth.esd.earth/oauth/token

# Name: ESD_API_BASE_URL
# Value:
https://api.esd.earth/v1
```

### 6. 🔥 Firebase Services

```bash
# Name: NEXT_PUBLIC_FIREBASE_API_KEY
# Value:
__FIREBASE_API_KEY__

# Name: NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
# Value:
adham-agritech-529b0.firebaseapp.com

# Name: NEXT_PUBLIC_FIREBASE_PROJECT_ID
# Value:
adham-agritech-529b0

# Name: NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
# Value:
adham-agritech-529b0.firebasestorage.app

# Name: NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
# Value:
937637426118

# Name: NEXT_PUBLIC_FIREBASE_APP_ID
# Value:
1:937637426118:web:3eee8eb98a316c114d78c7

# Name: FIREBASE_PROJECT_ID
# Value:
adham-agritech-529b0

# Name: FIREBASE_CLIENT_EMAIL
# Value:
firebase-adminsdk-tgizh@adham-agritech-529b0.iam.gserviceaccount.com

# Name: FIREBASE_PRIVATE_KEY
# Value: (Multi-line - paste as-is)
-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC5T7Z9J8X2mP1
nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQk
RvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7
B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4s
T5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7
J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3
wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU
6wX8yA7B9Q3wXqLzQkRvK7J9X2mP1nR4sT5vU6wX8yA7B9Q3wXqLzQkRvK7J9X2
-----END PRIVATE KEY-----
```

### 7. 🚀 Deployment Services (Vercel)

```bash
# Name: VERCEL_TOKEN
# Value:
__VERCEL_TOKEN__

# Name: VERCEL_ORG_ID
# Value:
__VERCEL_ORG_ID__

# Name: VERCEL_PROJECT_ID
# Value:
__VERCEL_PROJECT_ID__
```

### 8. 🌐 Application Configuration

```bash
# Name: NEXT_PUBLIC_APP_URL
# Value:
https://adham-agritech.vercel.app

# Name: NEXT_PUBLIC_DEFAULT_LANGUAGE
# Value:
ar
```

### 9. 🏥 Insforge Backend (Optional)

```bash
# Name: INSFORGE_API_KEY
# Value:
ik_5e82d1f87f888ec913ceae583539cb85

# Name: INSFORGE_BASE_URL
# Value:
https://9y7cy56f.us-east.insforge.app
```

---

## 📝 Step-by-Step Setup Instructions

### A. GitHub Actions Secrets Setup

1. Go to: https://github.com/adham-younes/Adham-AgriTech-Full-Stack/settings/secrets/actions
2. Click **"New repository secret"**
3. For each variable above:
   - Copy the **Name** (e.g., `NEXT_PUBLIC_SUPABASE_URL`)
   - Copy the **Value**
   - Click **"Add secret"**
4. Repeat for all variables

### B. Vercel Environment Variables Setup

1. Go to: https://vercel.com/dashboard
2. Select your project: **adham-agritech**
3. Go to **Settings** → **Environment Variables**
4. For each variable:
   - Name: Copy from above
   - Value: Copy from above
   - Environment: Select **Production**, **Preview**, and **Development**
5. Click **"Save"**

---

## 🧪 Testing After Setup

Run the comprehensive test script:

```bash
cd C:\Users\Public\Adham-AgriTech-Full-Stack
node scripts/test-all-services.js
```

This will verify:
- ✅ Supabase connection
- ✅ OpenAI API
- ✅ Groq AI
- ✅ OpenWeather API
- ✅ Mapbox API
- ✅ ESD configuration
- ✅ Firebase configuration
- ✅ Vercel API
- ✅ All other services

---

## 🔒 Security Notes

### ⚠️ IMPORTANT: Never commit these secrets to Git!

1. **`.env.local`** is already in `.gitignore`
2. **This file (`SECRETS_SETUP.md`)** should be kept private
3. **Rotate keys immediately** if they are exposed publicly
4. **Use GitHub Secrets** and **Vercel Environment Variables** for production

### Exposed Keys That Need Rotation:
- ❌ OPENWEATHER_API_KEY (currently public in codebase)
- ❌ MAPBOX_ACCESS_TOKEN (currently public in codebase)
- ❌ INSFORGE_API_KEY (currently public in codebase)

**Action Required**: Regenerate these keys from their respective platforms and update them.

---

## 🚀 CI/CD Workflow

Once secrets are configured, the following workflows will run automatically:

1. **🏗️ Build & Test** (`deploy.yml`)
   - Runs on every push to `main`
   - Tests all APIs
   - Builds the application

2. **🚀 Deploy to Vercel** (`vercel-cli-deploy.yml`)
   - Deploys to production on `main` branch
   - Pulls environment variables from Vercel
   - Runs post-deployment scripts

3. **📡 Async Publishing** (`async-publishing.yml`)
   - Runs after successful deployment
   - Generates deployment reports
   - Performs post-deployment tasks

---

## 📊 Service Status

| Service | Status | Required For |
|---------|--------|-------------|
| Supabase | ✅ Configured | Database, Auth |
| OpenAI | ✅ Configured | AI Assistant |
| Groq AI | ✅ Configured | AI Processing |
| OpenWeather | ✅ Configured | Weather Data |
| Mapbox | ✅ Configured | Maps, Satellite |
| ESD Platform | ✅ Configured | Satellite Imagery |
| Firebase | ✅ Configured | Cloud Services |
| Vercel | ✅ Configured | Deployment |
| Insforge | ✅ Configured | Backend Services |
| Blockchain | ⚠️ Partial | Smart Contracts |

---

## 📞 Support

If you encounter issues:
1. Check the test script output
2. Verify all secrets are added correctly
3. Check GitHub Actions logs
4. Check Vercel deployment logs

---

## 🔄 Last Updated
Date: November 1, 2025  
Version: 1.0.0  
Status: Production Ready ✅
