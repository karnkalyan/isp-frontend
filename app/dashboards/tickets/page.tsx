"use client"

import React, { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { apiRequest } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, RefreshCw, Ticket, AlertCircle, Clock, CheckCircle2, ArrowRight } from "lucide-react"

export default function TicketDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [tickets, setTickets] = useState<any[]>([])

  const fetchTickets = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest<any>("/tickets?limit=100", { suppressToast: true })
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
      setTickets(list)
    } catch (err) {
      console.error("Failed to load ticket dashboard:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTickets()
  }, [fetchTickets])

  const openCount = tickets.filter((t) => String(t.status || "").toUpperCase() === "OPEN").length
  const inProgressCount = tickets.filter((t) => String(t.status || "").toUpperCase() === "IN_PROGRESS").length
  const resolvedCount = tickets.filter((t) => ["RESOLVED", "CLOSED"].includes(String(t.status || "").toUpperCase())).length
  const urgentCount = tickets.filter((t) => ["URGENT", "HIGH"].includes(String(t.priority || "").toUpperCase()) && !["RESOLVED", "CLOSED"].includes(String(t.status || "").toUpperCase())).length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Ticket Dashboard</h1>
            <p className="text-sm text-muted-foreground">Live overview of support tickets, priorities, and resolution status</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchTickets} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button size="sm" asChild>
              <Link href="/tickets">
                Open Tickets <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Tickets</CardTitle>
              <Ticket className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{tickets.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Open</CardTitle>
              <AlertCircle className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-amber-600">{openCount}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <Clock className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-blue-600">{inProgressCount}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Resolved / Closed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-emerald-600">{resolvedCount}</div>
              <p className="text-xs text-muted-foreground mt-1">{urgentCount} urgent/high active</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Support Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading tickets...
              </div>
            ) : tickets.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No tickets found.</div>
            ) : (
              <div className="space-y-3">
                {tickets.slice(0, 12).map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">#{t.ticketNumber || t.id} — {t.subject || t.title || "Support Ticket"}</div>
                      <div className="text-xs text-muted-foreground">
                        {t.customer?.name || t.customerName || "Customer"} {t.branch?.name ? `• ${t.branch.name}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {t.priority && <Badge variant="outline">{t.priority}</Badge>}
                      <Badge variant="secondary">{t.status || "OPEN"}</Badge>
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
