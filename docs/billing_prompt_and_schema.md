# Billing & Paywall Status

The legacy monetisation layer has been retired. While Adham AgriTech is in its build phase every feature is unlocked and free to
use—no checkout, plans, or payment providers are active.

## Current Reality

- Dashboard modules, AI tooling, and satellite services are accessible to all signed-in workspaces.
- Upgrade prompts, feature entitlements, and usage metering were removed from the code base.
- `lib/domain/types/billing.ts` now exposes a single `build-phase` plan placeholder so existing imports continue to compile.

## When We Revisit Billing

If a future milestone requires paid plans again, expect to rebuild the following pieces from scratch:

1. **Plan catalogue & paywall rules** – Re-establish tier definitions, feature entitlements, and any usage caps.
2. **Checkout integration** – Select the payment provider(s), wire up a new `/api/billing` handler, and persist customer state.
3. **Usage analytics** – Restore tracking for feature consumption if metered add-ons are required.
4. **Revenue reporting UI** – Replace the current “coming soon” screen at `/dashboard/reports/revenue` with real analytics.
5. **Operations playbook** – Update pricing documentation and runbooks once commercial workflows return.

Until then, focus on product validation, gather feedback from growers, and iterate quickly without billing friction.
