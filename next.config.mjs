import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

const eosdaPublicKey =
  process.env.NEXT_PUBLIC_EOSDA_TILE_API_KEY ??
  process.env.NEXT_PUBLIC_EOSDA_API_KEY ??
  process.env.EOSDA_TILE_API_KEY ??
  process.env.EOSDA_API_KEY ??
  ""
const isEosdaConfigured = Boolean(process.env.EOSDA_API_KEY ?? eosdaPublicKey)
const defaultSatelliteProvider =
  (process.env.NEXT_PUBLIC_SATELLITE_PROVIDER ??
    process.env.NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER ??
    (isEosdaConfigured && eosdaPublicKey ? "eosda" : "esri")).toLowerCase()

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
    NEXT_PUBLIC_EOSDA_TILE_API_KEY: eosdaPublicKey,
    NEXT_PUBLIC_EOSDA_API_KEY: eosdaPublicKey,
    NEXT_PUBLIC_EOSDA_CONFIGURED: isEosdaConfigured ? "true" : "false",
    NEXT_PUBLIC_DEFAULT_SATELLITE_PROVIDER: defaultSatelliteProvider,
  },
  async redirects() {
    return [
      {
        source: '/satellite',
        destination: '/dashboard/satellite',
        permanent: false,
      },
    ]
  },
}

export default nextConfig
