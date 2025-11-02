import path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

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
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      "ai$": path.resolve(__dirname, "lib/ai-compat.ts"),
      "ai/react$": path.resolve(__dirname, "node_modules/@ai-sdk/react/dist/index.js"),
      "ai/dist/index$": path.resolve(__dirname, "node_modules/ai/dist/index.js"),
    }
    return config
  },
}

export default nextConfig
