"use client"

import React, { useEffect, useState, useCallback } from "react"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { apiRequest } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Loader2, RefreshCw, ListChecks, Clock, CheckCircle2, PlayCircle, ArrowRight } from "lucide-react"

export default function TaskDashboardPage() {
  const [loading, setLoading] = useState(true)
  const [tasks, setTasks] = useState<any[]>([])

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest<any>("/tasks", { suppressToast: true })
      const list = Array.isArray(res) ? res : Array.isArray(res?.data) ? res.data : []
      setTasks(list)
    } catch (err) {
      console.error("Failed to load task dashboard:", err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTasks()
  }, [fetchTasks])

  const pendingCount = tasks.filter((t) => String(t.status || "").toUpperCase() === "PENDING").length
  const activeCount = tasks.filter((t) => ["ACCEPTED", "IN_PROGRESS"].includes(String(t.status || "").toUpperCase())).length
  const completedCount = tasks.filter((t) => String(t.status || "").toUpperCase() === "COMPLETED").length

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Task Dashboard</h1>
            <p className="text-sm text-muted-foreground">Track field and technical tasks by status and assignment</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchTasks} disabled={loading}>
              <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button size="sm" asChild>
              <Link href="/tasks">
                Open Tasks <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
              <ListChecks className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold">{tasks.length}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-amber-600">{pendingCount}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">In Progress</CardTitle>
              <PlayCircle className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-blue-600">{activeCount}</div></CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </CardHeader>
            <CardContent><div className="text-2xl font-bold text-emerald-600">{completedCount}</div></CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" /> Loading tasks...
              </div>
            ) : tasks.length === 0 ? (
              <div className="py-8 text-center text-sm text-muted-foreground">No tasks found.</div>
            ) : (
              <div className="space-y-3">
                {tasks.slice(0, 12).map((task) => (
                  <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{task.title || task.type || `Task #${task.id}`}</div>
                      <div className="text-xs text-muted-foreground">
                        {task.assignedTo?.name || "Unassigned"} {task.customer?.name ? `• ${task.customer.name}` : ""}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {task.priority && <Badge variant="outline">{task.priority}</Badge>}
                      <Badge variant="secondary">{task.status || "PENDING"}</Badge>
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
