#!/bin/bash
# ===========================================
# Adham AgriTech - Vercel Environment Setup
# ===========================================
# Run this script to upload environment variables to Vercel without embedding secrets.
# Usage: bash vercel-env-setup.sh

set -euo pipefail

if ! command -v vercel >/dev/null 2>&1; then
  echo "❌ The Vercel CLI is not installed. Please install it and log in before running this script." >&2
  exit 1
fi

read_secret() {
  local var_name="$1"
  local prompt="$2"
  local value="${!var_name:-}"

  if [ -z "$value" ]; then
    read -r -p "$prompt: " value
  fi

  if [ -z "$value" ]; then
    echo "⚠️  Skipping $var_name because no value was provided." >&2
    return 1
  fi

  printf '%s' "$value"
  return 0
}

set_vercel_env() {
  local var_name="$1"
  local prompt="$2"
  shift 2
  local environments=("$@")

  if [ ${#environments[@]} -eq 0 ]; then
    environments=(production preview)
  fi

  if secret_value=$(read_secret "$var_name" "$prompt"); then
    for env in "${environments[@]}"; do
      printf '\n' | vercel env rm "$var_name" "$env" >/dev/null 2>&1 || true
      printf '%s\n' "$secret_value" | vercel env add "$var_name" "$env"
    done
    echo "✅ $var_name configured for ${environments[*]}"
  else
    echo "⚠️  $var_name was not configured."
  fi
}

echo "🚀 Setting up Vercel Environment Variables..."

# Database & Authentication
set_vercel_env "NEXT_PUBLIC_SUPABASE_URL" "Enter your Supabase URL"
set_vercel_env "NEXT_PUBLIC_SUPABASE_ANON_KEY" "Enter your Supabase anon key"
set_vercel_env "SUPABASE_SERVICE_ROLE_KEY" "Enter your Supabase service role key" production

# Weather API
set_vercel_env "OPENWEATHER_API_KEY" "Enter your OpenWeather API key"

# AI Services
set_vercel_env "GROQ_API_KEY" "Enter your Groq API key"
set_vercel_env "OPENAI_API_KEY" "Enter your OpenAI API key"
set_vercel_env "GOOGLE_AI_API_KEY" "Enter your Google AI API key"

# Mapping Service
set_vercel_env "NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN" "Enter your Mapbox access token"

# Satellite Data
set_vercel_env "COPERNICUS_CLIENT_ID" "Enter your Copernicus client ID"
set_vercel_env "COPERNICUS_CLIENT_SECRET" "Enter your Copernicus client secret"
set_vercel_env "COPERNICUS_USERNAME" "Enter your Copernicus username"

# Firebase Services
set_vercel_env "NEXT_PUBLIC_FIREBASE_API_KEY" "Enter your Firebase Web API key"
set_vercel_env "NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN" "Enter your Firebase Auth domain"
set_vercel_env "NEXT_PUBLIC_FIREBASE_PROJECT_ID" "Enter your Firebase project ID"
set_vercel_env "NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET" "Enter your Firebase storage bucket"
set_vercel_env "NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID" "Enter your Firebase messaging sender ID"
set_vercel_env "NEXT_PUBLIC_FIREBASE_APP_ID" "Enter your Firebase app ID"
set_vercel_env "FIREBASE_PROJECT_ID" "Enter your Firebase admin project ID"
set_vercel_env "FIREBASE_CLIENT_EMAIL" "Enter your Firebase client email"
set_vercel_env "FIREBASE_STORAGE_BUCKET" "Enter your Firebase admin storage bucket"

# Application Configuration
set_vercel_env "NEXT_PUBLIC_APP_URL" "Enter your public app URL"

echo ""
echo "✅ Environment variables updated. Redeploy your application when ready:"
echo "   vercel --prod"
echo ""
