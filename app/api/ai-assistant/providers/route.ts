import { aiProviderRegistry } from "@/lib/ai/provider-registry"

export async function GET() {
  aiProviderRegistry.refreshProviders()
  const providers = aiProviderRegistry.getProviderStatus()
  const available = providers.filter((p) => p.available)
  return Response.json({
    providers,
    availableCount: available.length,
  })
}

