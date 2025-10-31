"use client"

interface FeatureAccessResult {
  enabled: boolean
  requiredPlan?: string
  upgradeHint?: string
  usageLimit?: { limit: number | "unlimited"; unit?: string }
  usage?: { count: number; limit?: number | "unlimited"; unit?: string }
}

const noopPromise = async () => {}

export function useFeatureAccess() {
  const checkAccess = (_featureId: string): FeatureAccessResult => ({ enabled: true })

  return {
    planId: null,
    plan: null,
    usage: {},
    loadingUsage: false,
    refreshUsage: noopPromise,
    checkAccess,
    trackUsage: noopPromise,
  }
}
