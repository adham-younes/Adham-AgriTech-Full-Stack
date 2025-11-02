import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

/** @type {import('next').NextConfig} */
const canonicalEnv = {
  SUPABASE_URL: process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  MAPBOX_TOKEN: process.env.MAPBOX_TOKEN ?? process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ?? "",
};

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
    NEXT_PUBLIC_SUPABASE_URL: canonicalEnv.SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: canonicalEnv.SUPABASE_ANON_KEY,
    NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN: canonicalEnv.MAPBOX_TOKEN,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "ai$": path.resolve(__dirname, "lib/ai-compat.ts"),
      "ai/react$": path.resolve(__dirname, "node_modules/ai/react/dist/index.js"),
      "ai/dist/index$": path.resolve(__dirname, "node_modules/ai/dist/index.js"),
    }
    return config
  },
}

export default nextConfig
