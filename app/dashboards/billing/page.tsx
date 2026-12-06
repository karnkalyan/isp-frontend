"use client"

import React, { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { apiRequest } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, RefreshCw, Receipt, CreditCard, CheckCircle2, Clock, ArrowRight } from "lucide-react"

export default function BillingDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [invoices, setInvoices] = useState<any[]>([])
  const [financeData, setFinanceData] = useState<any>(null)

  const fetchBilling = useCallback(async () => {
    setLoading(true)
    try {
      const todayStr = new Date().toISOString().slice(0, 10)
      const [invRes, finRes] = await Promise.all([
        apiRequest<any>("/billing/invoices?limit=25", { suppressToast: true }).catch(() => null),
        apiRequest<any>(`/dashboard/finance?from=${todayStr}&to=${todayStr}`, { suppressToast: true }).catch(() => null),
      ])
      const list = Array.isArray(invRes?.data) ? invRes.data : Array.isArray(invRes?.invoices) ? invRes.invoices : []
      setInvoices(list)
      setFinanceData(finRes?.data || null)
    } catch (err) {
      console.error("Failed to load billing dashboard:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBilling()
  }, [fetchBilling])

  const paidInvoices = invoices.filter((inv) => inv.isPaid || String(inv.status || "").toLowerCase() === "paid")
  const creditOrPending = invoices.filter((inv) => !inv.isPaid && String(inv.status || "").toLowerCase() !== "cancelled")
  const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.totalAmount || 0), 0)
  const todayCollected = Number(financeData?.kpis?.totalCollection || financeData?.kpis?.collected || 0)

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Billing Dashboard</h1>
            <p className="text-sm text-muted-foreground">Overview of recent invoices, collections, credit invoices, and payments</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchBilling} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button size="sm" asChild>
              <Link href="/finance/invoices">
                View All Invoices <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Recent Invoices</CardTitle>
              <Receipt className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{invoices.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Paid Invoices</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-emerald-600">{paidInvoices.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Credit / Pending</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-amber-600">{creditOrPending.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Invoice Volume</CardTitle>
              <CreditCard className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">NPR {totalAmount.toLocaleString("en-NP")}</div>
              {todayCollected > 0 && (
                <p className="text-xs text-muted-foreground mt-1">Today collected: NPR {todayCollected.toLocaleString("en-NP")}</p>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Latest Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading billing data...
              </div>
            ) : invoices.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No recent invoices found.</div>
            ) : (
              <div className="space-y-3">
                {invoices.slice(0, 12).map((inv) => (
                  <div key={inv.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{inv.invoiceId || `INV-${inv.id}`} — {inv.customer?.name || inv.customerName || "Customer"}</div>
                      <div className="text-xs text-muted-foreground">
                        {inv.packageName || "Subscription"} • NPR {Number(inv.totalAmount || 0).toLocaleString("en-NP")}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {inv.paymentMethodName && <Badge variant="outline">{inv.paymentMethodName}</Badge>}
                      <Badge variant={inv.isPaid ? "default" : "secondary"}>
                        {inv.isPaid ? "Paid" : inv.isCredit ? "Credit" : (inv.status || "Pending")}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
