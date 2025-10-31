"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Info } from "lucide-react"

export default function RevenueDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Revenue Intelligence</h1>
        <p className="text-sm text-muted-foreground">
          Billing integrations have been disabled in this environment. Historical dashboards remain available for
          reference.
        </p>
      </div>

      <Card className="border-border/60">
        <CardHeader className="space-y-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Info className="h-5 w-5 text-primary" /> Billing data unavailable
          </CardTitle>
          <CardDescription>
            Real-time revenue analytics require external billing providers. With billing removed, this page now serves as
            a static overview describing what data would normally appear.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Invoices</Badge>
            <Badge variant="outline">Receipts</Badge>
            <Badge variant="outline">Provider Breakdown</Badge>
          </div>
          <p>
            Previously this dashboard summarised Stripe and PayTabs activity, including invoice lifecycle tracking,
            settlement reconciliation, and usage-based adjustments. If billing integrations are reintroduced in the
            future, reconnect the API endpoint and data tables to restore interactive analytics.
          </p>
          <p>
            For now, you can continue to explore other operational reports without encountering paywalls or plan
            restrictions.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
