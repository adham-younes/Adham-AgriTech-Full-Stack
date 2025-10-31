import { Hammer, Sparkles } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

export default function RevenueDashboardPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Card className="border border-border/60">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Hammer className="h-6 w-6" />
          </div>
          <CardTitle className="text-2xl font-semibold">Revenue analytics are on the way</CardTitle>
          <CardDescription className="text-base">
            We&apos;re focusing on product fit before turning on billing. Detailed invoicing and revenue dashboards will return once
            the commercial launch is ready.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            During the build phase every feature — from satellite insights to the AI assistant — is free to use. No payment
            details are required while we validate the end-to-end experience with growers and agronomy teams.
          </p>
          <p>
            Interested in shaping the roadmap? Drop us feedback from any dashboard page and let us know what revenue tools would
            help your organisation most.
          </p>
          <Button variant="secondary" className="gap-2" asChild>
            <a href="mailto:hello@adham-agritech.com">
              <Sparkles className="h-4 w-4" />
              Share product feedback
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
