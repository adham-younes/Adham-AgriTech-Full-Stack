import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const isEosdaConfigured = Boolean(process.env.EOSDA_API_KEY)
const eosdaTileKey =
  process.env.NEXT_PUBLIC_EOSDA_TILE_API_KEY ??
  process.env.EOSDA_TILE_API_KEY ??
  process.env.EOSDA_API_KEY ??
  ""
const defaultSatelliteProvider =
  (process.env.NEXT_PUBLIC_SATELLITE_PROVIDER ??
    process.env.NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER ??
    (isEosdaConfigured && eosdaTileKey ? "eosda" : "esri")).toLowerCase()

/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_EOSDA_TILE_API_KEY: eosdaTileKey,
    NEXT_PUBLIC_EOSDA_CONFIGURED: isEosdaConfigured ? "true" : "false",
    NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER: defaultSatelliteProvider,
  },
}

export default nextConfig
