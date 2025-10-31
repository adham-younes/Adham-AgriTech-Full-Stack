// ===========================================
// Adham AgriTech - Billing Domain Placeholders
// ===========================================

/**
 * The commercial stack is paused while the platform is in its build phase.
 * These lightweight types keep the previous billing surface area compiling
 * without exposing the retired payment configuration or feature gating.
 */

export type BillingPlanId = "build-phase"

export interface BillingPlan {
  id: BillingPlanId
  name: string
  description: string
  highlights: string[]
}

export const DEFAULT_PLAN_ID: BillingPlanId = "build-phase"

export const BILLING_PLANS: Record<BillingPlanId, BillingPlan> = {
  "build-phase": {
    id: "build-phase",
    name: "Build Phase (Free)",
    description: "All Adham AgriTech services are free while we build the production offering.",
    highlights: [
      "Unlimited access to the current dashboard modules",
      "No payment details required",
      "Feedback-driven roadmap — tell us what to prioritise!",
    ],
  },
}

// Feature gating has been removed — everything is unlocked during the build phase.
export const FEATURE_ENTITLEMENTS: Record<string, never> = {}
export const ROUTE_FEATURE_MAP: Record<string, never> = {}
