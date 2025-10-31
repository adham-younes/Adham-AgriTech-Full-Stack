# ===========================================
# Adham AgriTech - Vercel Environment Setup (PowerShell)
# ===========================================
# Run this script to upload environment variables to Vercel without embedding secrets.
# Usage: .\vercel-env-setup.ps1

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Require-VercelCli {
    if (-not (Get-Command vercel -ErrorAction SilentlyContinue)) {
        Write-Error "The Vercel CLI is not installed or not on the PATH."
    }
}

function Read-Secret {
    param(
        [Parameter(Mandatory)] [string] $VariableName,
        [Parameter(Mandatory)] [string] $Prompt
    )

    $value = [Environment]::GetEnvironmentVariable($VariableName)
    if (-not $value) {
        $value = Read-Host "$Prompt"
    }

    if (-not $value) {
        Write-Warning "Skipping $VariableName because no value was provided."
        return $null
    }

    return $value
}

function Set-VercelEnv {
    param(
        [Parameter(Mandatory)] [string] $VariableName,
        [Parameter(Mandatory)] [string] $Prompt,
        [string[]] $Environments = @('production', 'preview')
    )

    $secretValue = Read-Secret -VariableName $VariableName -Prompt $Prompt
    if (-not $secretValue) {
        return
    }

    foreach ($env in $Environments) {
        try {
            vercel env rm $VariableName $env --yes | Out-Null
        } catch {
            # Ignore errors when the variable does not exist yet
        }
        $secretValue | vercel env add $VariableName $env | Out-Null
    }
    Write-Host "✅ $VariableName configured for $($Environments -join ', ')" -ForegroundColor Green
}

Require-VercelCli
Write-Host "🚀 Setting up Vercel Environment Variables..." -ForegroundColor Green

# Database & Authentication
Set-VercelEnv -VariableName 'NEXT_PUBLIC_SUPABASE_URL' -Prompt 'Enter your Supabase URL'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_SUPABASE_ANON_KEY' -Prompt 'Enter your Supabase anon key'
Set-VercelEnv -VariableName 'SUPABASE_SERVICE_ROLE_KEY' -Prompt 'Enter your Supabase service role key' -Environments @('production')

# Weather API
Set-VercelEnv -VariableName 'OPENWEATHER_API_KEY' -Prompt 'Enter your OpenWeather API key'

# AI Services
Set-VercelEnv -VariableName 'GROQ_API_KEY' -Prompt 'Enter your Groq API key'
Set-VercelEnv -VariableName 'OPENAI_API_KEY' -Prompt 'Enter your OpenAI API key'
Set-VercelEnv -VariableName 'GOOGLE_AI_API_KEY' -Prompt 'Enter your Google AI API key'

# Mapping Service
Set-VercelEnv -VariableName 'NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN' -Prompt 'Enter your Mapbox access token'

# Satellite Data
Set-VercelEnv -VariableName 'COPERNICUS_CLIENT_ID' -Prompt 'Enter your Copernicus client ID'
Set-VercelEnv -VariableName 'COPERNICUS_CLIENT_SECRET' -Prompt 'Enter your Copernicus client secret'
Set-VercelEnv -VariableName 'COPERNICUS_USERNAME' -Prompt 'Enter your Copernicus username'

# Firebase Services
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_API_KEY' -Prompt 'Enter your Firebase Web API key'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN' -Prompt 'Enter your Firebase Auth domain'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_PROJECT_ID' -Prompt 'Enter your Firebase project ID'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET' -Prompt 'Enter your Firebase storage bucket'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID' -Prompt 'Enter your Firebase messaging sender ID'
Set-VercelEnv -VariableName 'NEXT_PUBLIC_FIREBASE_APP_ID' -Prompt 'Enter your Firebase app ID'
Set-VercelEnv -VariableName 'FIREBASE_PROJECT_ID' -Prompt 'Enter your Firebase admin project ID'
Set-VercelEnv -VariableName 'FIREBASE_CLIENT_EMAIL' -Prompt 'Enter your Firebase client email'
Set-VercelEnv -VariableName 'FIREBASE_STORAGE_BUCKET' -Prompt 'Enter your Firebase admin storage bucket'

# Application Configuration
Set-VercelEnv -VariableName 'NEXT_PUBLIC_APP_URL' -Prompt 'Enter your public app URL'

Write-Host ''
Write-Host '✅ Environment variables updated. Redeploy your application when ready:' -ForegroundColor Green
Write-Host '   vercel --prod' -ForegroundColor Yellow
Write-Host ''
