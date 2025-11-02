Write-Host "Updating Supabase keys on Vercel..." -ForegroundColor Green

# Remove old keys
vercel env rm NEXT_PUBLIC_SUPABASE_ANON_KEY production --yes
vercel env rm NEXT_PUBLIC_SUPABASE_ANON_KEY preview --yes

# Add new keys - Production
Write-Host "Adding to Production..." -ForegroundColor Cyan
echo "__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL production --force
echo "__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production

# Add new keys - Preview
Write-Host "Adding to Preview..." -ForegroundColor Cyan
echo "__SUPABASE_URL__" | vercel env add NEXT_PUBLIC_SUPABASE_URL preview --force
echo "__SUPABASE_ANON_KEY__" | vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY preview

Write-Host "Done!" -ForegroundColor Green
