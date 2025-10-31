Write-Host "Updating Supabase keys on Vercel..." -ForegroundColor Green

$ErrorActionPreference = 'Stop'

function Get-SecretValue {
    param(
        [string] $EnvVar,
        [string] $Prompt
    )

    $value = [Environment]::GetEnvironmentVariable($EnvVar)
    if (-not $value) {
        $value = Read-Host $Prompt
    }

    if (-not $value) {
        throw "No value provided for $EnvVar."
    }

    return $value
}

$supabaseUrl = Get-SecretValue -EnvVar 'NEXT_PUBLIC_SUPABASE_URL' -Prompt 'Enter your Supabase URL'
$anonKey = Get-SecretValue -EnvVar 'NEXT_PUBLIC_SUPABASE_ANON_KEY' -Prompt 'Enter your Supabase anon key'

vercel env rm NEXT_PUBLIC_SUPABASE_ANON_KEY production --yes 2>$null
vercel env rm NEXT_PUBLIC_SUPABASE_ANON_KEY preview --yes 2>$null

Write-Host "Adding to Production..." -ForegroundColor Cyan
$supabaseUrl | vercel env add NEXT_PUBLIC_SUPABASE_URL production --force | Out-Null
$anonKey | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production | Out-Null

Write-Host "Adding to Preview..." -ForegroundColor Cyan
$supabaseUrl | vercel env add NEXT_PUBLIC_SUPABASE_URL preview --force | Out-Null
$anonKey | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview | Out-Null

Write-Host "Done!" -ForegroundColor Green
