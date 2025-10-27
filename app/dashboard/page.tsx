import type React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Sprout, MapPin, Droplets, TrendingUp, AlertTriangle, Cloud, Eye } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div className="glass-card p-6 rounded-2xl shadow-3d">
        <h2 className="text-4xl font-bold bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          Smart Agriculture Dashboard
        </h2>
        <p className="text-gray-400 mt-2">Monitor farms with AI-powered insights and satellite technology</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatsCard title="Active Fields" value="12" icon={<Sprout className="h-5 w-5" />} trend="+2 this month" />
        <StatsCard title="Health Score" value="87%" icon={<Eye className="h-5 w-5" />} trend="+5% this week" trendPositive />
        <StatsCard
          title="Water Usage"
          value="1,234 m³"
          icon={<Droplets className="h-5 w-5" />}
          trend="-12% from last month"
          trendPositive
        />
        <StatsCard
          title="Disease Alerts"
          value="3"
          icon={<AlertTriangle className="h-5 w-5" />}
          trend="Requires attention"
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-1 lg:grid-cols-2">
        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Eye className="h-5 w-5 text-primary" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button asChild className="w-full justify-start">
              <Link href="/dashboard/satellite">
                <Eye className="mr-2 h-4 w-4" />
                Analyze Satellite Imagery
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/dashboard/ai-assistant">
                <Cloud className="mr-2 h-4 w-4" />
                Check Plant Diseases
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full justify-start">
              <Link href="/dashboard/weather">
                <Cloud className="mr-2 h-4 w-4" />
                View Weather Forecast
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="glass-card border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5">
                <div>
                  <p className="font-medium">Field A1 - NDVI Analysis</p>
                  <p className="text-sm text-gray-400">Health score: 92%</p>
                </div>
                <span className="text-xs text-gray-500">2h ago</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-amber-500/10">
                <div>
                  <p className="font-medium">Possible Disease Detected</p>
                  <p className="text-sm text-gray-400">Wheat field B2</p>
                </div>
                <span className="text-xs text-gray-500">5h ago</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-primary/5">
                <div>
                  <p className="font-medium">Irrigation Scheduled</p>
                  <p className="text-sm text-gray-400">Field C3 - Tomorrow 6AM</p>
                </div>
                <span className="text-xs text-gray-500">1d ago</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function StatsCard({
  title,
  value,
  icon,
  trend,
  trendPositive,
}: {
  title: string
  value: string | number
  icon: React.ReactNode
  trend?: string
  trendPositive?: boolean
}) {
  return (
    <Card className="glass-card border-primary/20 shadow-3d hover:shadow-3d-lg transition-all duration-300 hover:scale-105">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-400">{title}</p>
            <p className="text-3xl font-bold mt-2 text-white">{value}</p>
            {trend && <p className={`text-xs mt-1 ${trendPositive ? "text-primary" : "text-gray-400"}`}>{trend}</p>}
          </div>
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-primary/20 text-primary shadow-inner group-hover:shadow-glow transition-all duration-300">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
