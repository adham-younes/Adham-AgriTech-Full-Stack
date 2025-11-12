import { NextResponse } from 'next/server'
import { isFeatureEnabled } from '@/lib/config/feature-flags'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function featureDisabledResponse() {
  return NextResponse.json(
    {
      error: 'Soil analysis automation is currently disabled',
      flag: 'NEXT_PUBLIC_FEATURE_SOIL_ANALYSIS_AUTOMATION',
      action: 'Enable the feature flag in your environment to activate this endpoint.',
    },
    { status: 503 },
  )
}

export async function POST() {
  if (!isFeatureEnabled('soilAnalysisAutomation')) {
    return featureDisabledResponse()
  }

  return NextResponse.json(
    {
      status: 'accepted',
      message: 'Satellite-powered soil analysis pipeline placeholder. Full implementation pending rollout.',
    },
    { status: 202 },
  )
}
