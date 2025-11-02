#!/bin/bash
# ===========================================
# Adham AgriTech - Vercel Environment Setup
# ===========================================
# Run this script to upload all environment variables to Vercel
# Usage: bash vercel-env-setup.sh

echo "🚀 Setting up Vercel Environment Variables..."
echo ""

# Database & Authentication
echo "📦 Setting Supabase variables..."
vercel env add NEXT_PUBLIC_SUPABASE_URL production preview <<< "__SUPABASE_URL__"
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production preview <<< "__SUPABASE_ANON_KEY__"

# Weather API
echo "🌤️ Setting Weather API..."
vercel env add OPENWEATHER_API_KEY production preview <<< "__OPENWEATHER_API_KEY__"

# AI Services
echo "🤖 Setting AI Services..."
vercel env add GROQ_API_KEY production preview <<< "__GROQ_API_KEY__"
vercel env add OPENAI_API_KEY production preview <<< "__OPENAI_API_KEY__"
vercel env add GOOGLE_AI_API_KEY production preview <<< "__GOOGLE_AI_API_KEY__"

# Mapping Service
echo "🗺️ Setting Mapbox..."
vercel env add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN production preview <<< "__MAPBOX_TOKEN__"

# Satellite Data
echo "🛰️ Setting ESD Platform..."
vercel env add ESD_CLIENT_ID production preview <<< "your-esd-client-id"
vercel env add ESD_CLIENT_SECRET production preview <<< "your-esd-client-secret"
vercel env add ESD_AUTH_URL production preview <<< "https://auth.esd.earth/oauth/token"
vercel env add ESD_API_BASE_URL production preview <<< "https://api.esd.earth/v1"

# Firebase Services
echo "🔥 Setting Firebase..."
vercel env add NEXT_PUBLIC_FIREBASE_API_KEY production preview <<< "__FIREBASE_API_KEY__"
vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN production preview <<< "adham-agritech-529b0.firebaseapp.com"
vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID production preview <<< "adham-agritech-529b0"
vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET production preview <<< "adham-agritech-529b0.firebasestorage.app"
vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID production preview <<< "937637426118"
vercel env add NEXT_PUBLIC_FIREBASE_APP_ID production preview <<< "1:937637426118:web:3eee8eb98a316c114d78c7"
vercel env add FIREBASE_PROJECT_ID production preview <<< "adham-agritech-529b0"
vercel env add FIREBASE_CLIENT_EMAIL production preview <<< "firebase-adminsdk-tgizh@adham-agritech-529b0.iam.gserviceaccount.com"
vercel env add FIREBASE_STORAGE_BUCKET production preview <<< "adham-agritech-529b0.firebasestorage.app"

# Application Configuration
echo "⚙️ Setting App Config..."
vercel env add NEXT_PUBLIC_APP_URL production preview <<< "https://adham-agritech.vercel.app"

echo ""
echo "✅ All environment variables have been set!"
echo "🔄 Now redeploy your application:"
echo "   vercel --prod"
echo ""
