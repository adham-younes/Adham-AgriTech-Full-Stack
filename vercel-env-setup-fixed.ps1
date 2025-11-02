# ===========================================
# Adham AgriTech - Vercel Environment Setup (PowerShell)
# ===========================================
# Fixed version: Each variable is added separately for production and preview
# Usage: .\vercel-env-setup-fixed.ps1

Write-Host "🚀 Setting up Vercel Environment Variables..." -ForegroundColor Green
Write-Host ""

# Database & Authentication
Write-Host "📦 Setting Supabase variables..." -ForegroundColor Cyan
Write-Host "  → NEXT_PUBLIC_SUPABASE_URL (production)" -ForegroundColor Gray
"__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL production
Write-Host "  → NEXT_PUBLIC_SUPABASE_URL (preview)" -ForegroundColor Gray
"__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL preview

Write-Host "  → NEXT_PUBLIC_SUPABASE_ANON_KEY (production)" -ForegroundColor Gray
"__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
Write-Host "  → NEXT_PUBLIC_SUPABASE_ANON_KEY (preview)" -ForegroundColor Gray
"__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview

# Weather API
Write-Host ""
Write-Host "🌤️ Setting Weather API..." -ForegroundColor Cyan
Write-Host "  → OPENWEATHER_API_KEY (production)" -ForegroundColor Gray
"__OPENWEATHER_API_KEY__" | vercel env add OPENWEATHER_API_KEY production
Write-Host "  → OPENWEATHER_API_KEY (preview)" -ForegroundColor Gray
"__OPENWEATHER_API_KEY__" | vercel env add OPENWEATHER_API_KEY preview

# AI Services
Write-Host ""
Write-Host "🤖 Setting AI Services..." -ForegroundColor Cyan
Write-Host "  → GROQ_API_KEY (production)" -ForegroundColor Gray
"__GROQ_API_KEY__" | vercel env add GROQ_API_KEY production
Write-Host "  → GROQ_API_KEY (preview)" -ForegroundColor Gray
"__GROQ_API_KEY__" | vercel env add GROQ_API_KEY preview

Write-Host "  → OPENAI_API_KEY (production)" -ForegroundColor Gray
"__OPENAI_API_KEY__" | vercel env add OPENAI_API_KEY production
Write-Host "  → OPENAI_API_KEY (preview)" -ForegroundColor Gray
"__OPENAI_API_KEY__" | vercel env add OPENAI_API_KEY preview

Write-Host "  → GOOGLE_AI_API_KEY (production)" -ForegroundColor Gray
"__GOOGLE_AI_API_KEY__" | vercel env add GOOGLE_AI_API_KEY production
Write-Host "  → GOOGLE_AI_API_KEY (preview)" -ForegroundColor Gray
"__GOOGLE_AI_API_KEY__" | vercel env add GOOGLE_AI_API_KEY preview

# Mapping Service
Write-Host ""
Write-Host "🗺️ Setting Mapbox..." -ForegroundColor Cyan
Write-Host "  → NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN (production)" -ForegroundColor Gray
"__MAPBOX_TOKEN__" | vercel env add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN production
Write-Host "  → NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN (preview)" -ForegroundColor Gray
"__MAPBOX_TOKEN__" | vercel env add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN preview

# Satellite Data
Write-Host "" 
Write-Host "🛰️ Setting ESD Platform..." -ForegroundColor Cyan
Write-Host "  → ESD_CLIENT_ID (production)" -ForegroundColor Gray
"your-esd-client-id" | vercel env add ESD_CLIENT_ID production
Write-Host "  → ESD_CLIENT_ID (preview)" -ForegroundColor Gray
"your-esd-client-id" | vercel env add ESD_CLIENT_ID preview

Write-Host "  → ESD_CLIENT_SECRET (production)" -ForegroundColor Gray
"your-esd-client-secret" | vercel env add ESD_CLIENT_SECRET production
Write-Host "  → ESD_CLIENT_SECRET (preview)" -ForegroundColor Gray
"your-esd-client-secret" | vercel env add ESD_CLIENT_SECRET preview

Write-Host "  → ESD_AUTH_URL (production)" -ForegroundColor Gray
"https://auth.esd.earth/oauth/token" | vercel env add ESD_AUTH_URL production
Write-Host "  → ESD_AUTH_URL (preview)" -ForegroundColor Gray
"https://auth.esd.earth/oauth/token" | vercel env add ESD_AUTH_URL preview

Write-Host "  → ESD_API_BASE_URL (production)" -ForegroundColor Gray
"https://api.esd.earth/v1" | vercel env add ESD_API_BASE_URL production
Write-Host "  → ESD_API_BASE_URL (preview)" -ForegroundColor Gray
"https://api.esd.earth/v1" | vercel env add ESD_API_BASE_URL preview

# Firebase Services
Write-Host ""
Write-Host "🔥 Setting Firebase..." -ForegroundColor Cyan
Write-Host "  → NEXT_PUBLIC_FIREBASE_API_KEY (production)" -ForegroundColor Gray
"__FIREBASE_API_KEY__" | vercel env add NEXT_PUBLIC_FIREBASE_API_KEY production
Write-Host "  → NEXT_PUBLIC_FIREBASE_API_KEY (preview)" -ForegroundColor Gray
"__FIREBASE_API_KEY__" | vercel env add NEXT_PUBLIC_FIREBASE_API_KEY preview

Write-Host "  → NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN (production)" -ForegroundColor Gray
"adham-agritech-529b0.firebaseapp.com" | vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN production
Write-Host "  → NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN (preview)" -ForegroundColor Gray
"adham-agritech-529b0.firebaseapp.com" | vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN preview

Write-Host "  → NEXT_PUBLIC_FIREBASE_PROJECT_ID (production)" -ForegroundColor Gray
"adham-agritech-529b0" | vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID production
Write-Host "  → NEXT_PUBLIC_FIREBASE_PROJECT_ID (preview)" -ForegroundColor Gray
"adham-agritech-529b0" | vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID preview

Write-Host "  → NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET (production)" -ForegroundColor Gray
"adham-agritech-529b0.firebasestorage.app" | vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET production
Write-Host "  → NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET (preview)" -ForegroundColor Gray
"adham-agritech-529b0.firebasestorage.app" | vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET preview

Write-Host "  → NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID (production)" -ForegroundColor Gray
"937637426118" | vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID production
Write-Host "  → NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID (preview)" -ForegroundColor Gray
"937637426118" | vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID preview

Write-Host "  → NEXT_PUBLIC_FIREBASE_APP_ID (production)" -ForegroundColor Gray
"1:937637426118:web:3eee8eb98a316c114d78c7" | vercel env add NEXT_PUBLIC_FIREBASE_APP_ID production
Write-Host "  → NEXT_PUBLIC_FIREBASE_APP_ID (preview)" -ForegroundColor Gray
"1:937637426118:web:3eee8eb98a316c114d78c7" | vercel env add NEXT_PUBLIC_FIREBASE_APP_ID preview

Write-Host "  → FIREBASE_PROJECT_ID (production)" -ForegroundColor Gray
"adham-agritech-529b0" | vercel env add FIREBASE_PROJECT_ID production
Write-Host "  → FIREBASE_PROJECT_ID (preview)" -ForegroundColor Gray
"adham-agritech-529b0" | vercel env add FIREBASE_PROJECT_ID preview

Write-Host "  → FIREBASE_CLIENT_EMAIL (production)" -ForegroundColor Gray
"firebase-adminsdk-tgizh@adham-agritech-529b0.iam.gserviceaccount.com" | vercel env add FIREBASE_CLIENT_EMAIL production
Write-Host "  → FIREBASE_CLIENT_EMAIL (preview)" -ForegroundColor Gray
"firebase-adminsdk-tgizh@adham-agritech-529b0.iam.gserviceaccount.com" | vercel env add FIREBASE_CLIENT_EMAIL preview

Write-Host "  → FIREBASE_STORAGE_BUCKET (production)" -ForegroundColor Gray
"adham-agritech-529b0.firebasestorage.app" | vercel env add FIREBASE_STORAGE_BUCKET production
Write-Host "  → FIREBASE_STORAGE_BUCKET (preview)" -ForegroundColor Gray
"adham-agritech-529b0.firebasestorage.app" | vercel env add FIREBASE_STORAGE_BUCKET preview

# Application Configuration
Write-Host ""
Write-Host "⚙️ Setting App Config..." -ForegroundColor Cyan
Write-Host "  → NEXT_PUBLIC_APP_URL (production)" -ForegroundColor Gray
"https://adham-agritech.vercel.app" | vercel env add NEXT_PUBLIC_APP_URL production
Write-Host "  → NEXT_PUBLIC_APP_URL (preview)" -ForegroundColor Gray
"https://adham-agritech.vercel.app" | vercel env add NEXT_PUBLIC_APP_URL preview

Write-Host ""
Write-Host "✅ All environment variables have been set!" -ForegroundColor Green
Write-Host "🔄 Now redeploy your application:" -ForegroundColor Yellow
Write-Host "   vercel --prod" -ForegroundColor White
Write-Host ""
