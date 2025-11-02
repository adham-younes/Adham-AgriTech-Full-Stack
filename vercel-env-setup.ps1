# ===========================================
# Adham AgriTech - Vercel Environment Setup (PowerShell)
# ===========================================
# Run this script to upload all environment variables to Vercel
# Usage: .\vercel-env-setup.ps1

Write-Host "🚀 Setting up Vercel Environment Variables..." -ForegroundColor Green
Write-Host ""

# Database & Authentication
Write-Host "📦 Setting Supabase variables..." -ForegroundColor Cyan
"__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL production
"__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL preview
"__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
"__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview

# Weather API
Write-Host "🌤️ Setting Weather API..." -ForegroundColor Cyan
"__OPENWEATHER_API_KEY__" | vercel env add OPENWEATHER_API_KEY production preview

# AI Services
Write-Host "🤖 Setting AI Services..." -ForegroundColor Cyan
"__GROQ_API_KEY__" | vercel env add GROQ_API_KEY production preview
"__OPENAI_API_KEY__" | vercel env add OPENAI_API_KEY production preview
"__GOOGLE_AI_API_KEY__" | vercel env add GOOGLE_AI_API_KEY production preview

# Mapping Service
Write-Host "🗺️ Setting Mapbox..." -ForegroundColor Cyan
"__MAPBOX_TOKEN__" | vercel env add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN production preview

# Satellite Data
Write-Host "🛰️ Setting ESD Platform..." -ForegroundColor Cyan
"your-esd-client-id" | vercel env add ESD_CLIENT_ID production preview
"your-esd-client-secret" | vercel env add ESD_CLIENT_SECRET production preview
"https://auth.esd.earth/oauth/token" | vercel env add ESD_AUTH_URL production preview
"https://api.esd.earth/v1" | vercel env add ESD_API_BASE_URL production preview

# Firebase Services
Write-Host "🔥 Setting Firebase..." -ForegroundColor Cyan
"__FIREBASE_API_KEY__" | vercel env add NEXT_PUBLIC_FIREBASE_API_KEY production preview
"adham-agritech-529b0.firebaseapp.com" | vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN production preview
"adham-agritech-529b0" | vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID production preview
"adham-agritech-529b0.firebasestorage.app" | vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET production preview
"937637426118" | vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID production preview
"1:937637426118:web:3eee8eb98a316c114d78c7" | vercel env add NEXT_PUBLIC_FIREBASE_APP_ID production preview
"adham-agritech-529b0" | vercel env add FIREBASE_PROJECT_ID production preview
"firebase-adminsdk-tgizh@adham-agritech-529b0.iam.gserviceaccount.com" | vercel env add FIREBASE_CLIENT_EMAIL production preview
"adham-agritech-529b0.firebasestorage.app" | vercel env add FIREBASE_STORAGE_BUCKET production preview

# Application Configuration
Write-Host "⚙️ Setting App Config..." -ForegroundColor Cyan
"https://adham-agritech.vercel.app" | vercel env add NEXT_PUBLIC_APP_URL production preview

Write-Host ""
Write-Host "✅ All environment variables have been set!" -ForegroundColor Green
Write-Host "🔄 Now redeploy your application:" -ForegroundColor Yellow
Write-Host "   vercel --prod" -ForegroundColor White
Write-Host ""
