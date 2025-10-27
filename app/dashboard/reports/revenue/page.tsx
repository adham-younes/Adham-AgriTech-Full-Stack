"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { RefreshCw, Download, Wallet, TrendingUp, PieChart, CalendarRange } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

interface RevenueSummary {
  totalRevenue: number
  totalInvoices: number
  paidInvoices: number
  outstandingInvoices: number
  currency: string
  invoices: Array<{
    id: string
    amount: number
    status: "paid" | "pending" | "overdue"
    date: string
    client: string
  }>
}

interface RevenueDashboardState {
  summary: RevenueSummary | null
  loading: boolean
  error: string | null
}

const currencyFormatter = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount)

export default function RevenueDashboardPage() {
  const [state, setState] = useState<RevenueDashboardState>({ summary: null, loading: true, error: null })

  const fetchSummary = useCallback(async () => {
    setState((previous) => ({ ...previous, loading: true, error: null }))
    try {
      // Mock data for demo
      const mockData: RevenueSummary = {
        totalRevenue: 125000,
        totalInvoices: 45,
        paidInvoices: 38,
        outstandingInvoices: 7,
        currency: "USD",
        invoices: [
          { id: "1", amount: 5000, status: "paid", date: "2025-01-20", client: "Farm A" },
          { id: "2", amount: 3500, status: "pending", date: "2025-01-19", client: "Farm B" },
          { id: "3", amount: 2800, status: "overdue", date: "2025-01-15", client: "Farm C" },
          { id: "4", amount: 4200, status: "paid", date: "2025-01-18", client: "Farm D" },
          { id: "5", amount: 6000, status: "pending", date: "2025-01-21", client: "Farm E" }
        ]
      }
      
      setState({ summary: mockData, loading: false, error: null })
    } catch (error: any) {
      console.error("revenue-dashboard:fetch", error)
      setState((previous) => ({ ...previous, loading: false, error: error?.message ?? "Unable to load revenue metrics" }))
    }
  }, [])

  useEffect(() => {
    void fetchSummary()
  }, [fetchSummary])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "overdue":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  if (state.loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (state.error) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <p className="text-red-600 mb-4">{state.error}</p>
          <Button onClick={fetchSummary}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry
          </Button>
        </div>
      </Card>
    )
  }

  if (!state.summary) {
    return (
      <Card className="p-6">
        <div className="text-center">
          <p className="text-gray-600">No revenue data available</p>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">Revenue Dashboard</h2>
          <p className="text-gray-600">Track your agricultural service revenue</p>
        </div>
        <Button onClick={fetchSummary}>
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <Wallet className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currencyFormatter(state.summary.totalRevenue, state.summary.currency)}
            </div>
            <p className="text-xs text-muted-foreground">
              All time revenue
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Invoices</CardTitle>
            <PieChart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{state.summary.totalInvoices}</div>
            <p className="text-xs text-muted-foreground">
              {state.summary.paidInvoices} paid, {state.summary.outstandingInvoices} outstanding
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Invoices</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{state.summary.paidInvoices}</div>
            <p className="text-xs text-muted-foreground">
              {Math.round((state.summary.paidInvoices / state.summary.totalInvoices) * 100)}% payment rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Outstanding</CardTitle>
            <CalendarRange className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{state.summary.outstandingInvoices}</div>
            <p className="text-xs text-muted-foreground">
              Pending payment
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Invoices */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Invoices</CardTitle>
          <CardDescription>Latest billing activity</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {state.summary.invoices.map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-medium">{invoice.client}</p>
                    <p className="text-sm text-gray-600">{invoice.date}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="font-medium">
                      {currencyFormatter(invoice.amount, state.summary.currency)}
                    </p>
                    <Badge className={getStatusColor(invoice.status)}>
                      {invoice.status}
                    </Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
