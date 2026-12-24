"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiRequest } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "react-hot-toast"
import {
  Bug,
  Clock,
  Eye,
  FileImage,
  Flame,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react"

interface ScreenshotItem {
  url: string
  filename: string
  originalName?: string
}

interface SoftwareIssue {
  id: number
  ticketNumber: string
  ispId: number
  branchId?: number | null
  title: string
  moduleName?: string | null
  frequency?: string | null
  referenceContext?: string | null
  description: string
  scenario?: string | null
  issueType: string
  status: string
  pageUrl?: string | null
  screenshots: ScreenshotItem[]
  createdAt: string
  updatedAt: string
  isp?: { id: number; companyName: string } | null
  branch?: { id: number; name: string; code: string } | null
  createdBy?: { id: number; name: string | null; email: string } | null
  _count?: { comments: number }
}

const STATUS_META: Record<string, { label: string; className: string }> = {
  OPENED: {
    label: "Created / Opened",
    className: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
  },
  ON_PROGRESS: {
    label: "On Progress",
    className: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  REVIEW: {
    label: "Review",
    className: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
  },
  CLOSED: {
    label: "Closed",
    className: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
}

const TYPE_META: Record<string, { label: string; className: string }> = {
  URGENT: {
    label: "Urgent",
    className: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
  },
  HIGH: {
    label: "High Priority",
    className: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
  },
  CASUAL: {
    label: "Casual",
    className: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30",
  },
  LOW: {
    label: "Low",
    className: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30",
  },
  BUG: {
    label: "Software Bug",
    className: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  },
  FEATURE_REQUEST: {
    label: "Feature Request",
    className: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30",
  },
}

export default function SoftwareSupportForumPage() {
  const router = useRouter()
  const { hasPermission, isPlatformSuperAdmin } = useAuth()

  const canCreate =
    isPlatformSuperAdmin ||
    hasPermission("nav_support_software_forum") ||
    hasPermission("support_software_forum_create")

  const [issues, setIssues] = useState<SoftwareIssue[]>([])
  const [summary, setSummary] = useState({ total: 0, opened: 0, onProgress: 0, review: 0, closed: 0, urgent: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [typeFilter, setTypeFilter] = useState("ALL")
  const [allIspsScope, setAllIspsScope] = useState(false)

  const fetchIssues = useCallback(async () => {
    setLoading(true)
    try {
      const qs = new URLSearchParams()
      if (statusFilter !== "ALL") qs.set("status", statusFilter)
      if (typeFilter !== "ALL") qs.set("issueType", typeFilter)
      if (search.trim()) qs.set("search", search.trim())
      if (isPlatformSuperAdmin && allIspsScope) qs.set("scope", "all")

      const res = await apiRequest<{ success: boolean; data: SoftwareIssue[]; summary: any }>(
        `/software-support?${qs.toString()}`
      )
      setIssues(Array.isArray(res?.data) ? res.data : [])
      if (res?.summary) setSummary(res.summary)
    } catch (err: any) {
      toast.error(err?.message || "Failed to load software support forum issues")
    } finally {
      setLoading(false)
    }
  }, [statusFilter, typeFilter, search, isPlatformSuperAdmin, allIspsScope])

  useEffect(() => {
    fetchIssues()
  }, [fetchIssues])

  const filteredCountText = useMemo(() => {
    if (loading) return "Loading..."
    return `${issues.length} issue(s)`
  }, [issues.length, loading])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Software Support Forum"
          description="Submit detailed software issues, track progress, and collaborate on resolutions with the technical support team."
          actions={[
            ...(canCreate
              ? [
                  {
                    label: "Report New Issue",
                    onClick: () => router.push("/support/software-forum/create"),
                    icon: <Plus className="mr-2 h-4 w-4" />,
                  },
                ]
              : []),
            {
              label: "Refresh",
              variant: "outline" as const,
              onClick: fetchIssues,
              icon: <RefreshCw className="mr-2 h-4 w-4" />,
            },
          ]}
        />

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <CardContainer className="p-4">
            <div className="text-xs font-medium text-muted-foreground">Total Issues</div>
            <div className="mt-1 text-2xl font-bold">{summary.total}</div>
          </CardContainer>
          <CardContainer className="p-4">
            <div className="text-xs font-medium text-blue-600 dark:text-blue-400">Created / Opened</div>
            <div className="mt-1 text-2xl font-bold">{summary.opened}</div>
          </CardContainer>
          <CardContainer className="p-4">
            <div className="text-xs font-medium text-amber-600 dark:text-amber-400">On Progress</div>
            <div className="mt-1 text-2xl font-bold">{summary.onProgress}</div>
          </CardContainer>
          <CardContainer className="p-4">
            <div className="text-xs font-medium text-purple-600 dark:text-purple-400">Review</div>
            <div className="mt-1 text-2xl font-bold">{summary.review}</div>
          </CardContainer>
          <CardContainer className="p-4">
            <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Closed</div>
            <div className="mt-1 text-2xl font-bold">{summary.closed}</div>
          </CardContainer>
          <CardContainer className="p-4">
            <div className="flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400">
              <Flame className="h-3.5 w-3.5" /> Urgent Open
            </div>
            <div className="mt-1 text-2xl font-bold">{summary.urgent}</div>
          </CardContainer>
        </div>

        {/* Filters */}
        <CardContainer className="p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ticket #, title, module, reference, or description..."
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[175px]">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Statuses</SelectItem>
                  <SelectItem value="OPENED">Created / Opened</SelectItem>
                  <SelectItem value="ON_PROGRESS">On Progress</SelectItem>
                  <SelectItem value="REVIEW">Review</SelectItem>
                  <SelectItem value="CLOSED">Closed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger className="w-[165px]">
                  <SelectValue placeholder="Issue Type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="URGENT">Urgent</SelectItem>
                  <SelectItem value="HIGH">High Priority</SelectItem>
                  <SelectItem value="CASUAL">Casual</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="BUG">Software Bug</SelectItem>
                  <SelectItem value="FEATURE_REQUEST">Feature Request</SelectItem>
                </SelectContent>
              </Select>

              {isPlatformSuperAdmin && (
                <Button
                  type="button"
                  variant={allIspsScope ? "default" : "outline"}
                  size="sm"
                  onClick={() => setAllIspsScope((v) => !v)}
                >
                  {allIspsScope ? "All ISPs" : "Current ISP"}
                </Button>
              )}

              <span className="px-2 text-xs text-muted-foreground">{filteredCountText}</span>
            </div>
          </div>
        </CardContainer>

        {/* Issues List */}
        <div className="space-y-3">
          {loading ? (
            <CardContainer className="flex items-center justify-center p-12">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Loading software support forum...</span>
            </CardContainer>
          ) : issues.length === 0 ? (
            <CardContainer className="flex flex-col items-center justify-center p-12 text-center">
              <Bug className="mb-3 h-10 w-10 text-muted-foreground/60" />
              <h3 className="text-base font-semibold">No software support issues found</h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Use &quot;Report New Issue&quot; to log any bug, crash, UI glitch, or request with screenshots.
              </p>
              {canCreate && (
                <Button className="mt-4" onClick={() => router.push("/support/software-forum/create")}>
                  <Plus className="mr-2 h-4 w-4" /> Create Software Issue
                </Button>
              )}
            </CardContainer>
          ) : (
            issues.map((issue) => {
              const st = STATUS_META[issue.status] || STATUS_META.OPENED
              const tp = TYPE_META[issue.issueType] || TYPE_META.CASUAL
              return (
                <div
                  key={issue.id}
                  onClick={() => router.push(`/support/software-forum/${issue.id}`)}
                  className="cursor-pointer"
                >
                  <CardContainer className="p-4 transition-colors hover:border-primary/40">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-muted-foreground">
                            {issue.ticketNumber}
                          </span>
                          <Badge variant="outline" className={tp.className}>
                            {tp.label}
                          </Badge>
                          <Badge variant="outline" className={st.className}>
                            {st.label}
                          </Badge>
                          {issue.moduleName && (
                            <Badge variant="outline" className="text-[11px]">
                              {issue.moduleName}
                            </Badge>
                          )}
                        </div>

                        <h3 className="text-base font-semibold leading-snug">{issue.title}</h3>
                        <p className="line-clamp-2 text-sm text-muted-foreground">{issue.description}</p>

                        {issue.scenario && (
                          <p className="line-clamp-1 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground/80">Scenario:</span> {issue.scenario}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
                          <span>
                            By{" "}
                            <strong className="text-foreground/90">
                              {issue.createdBy?.name || issue.createdBy?.email || "User"}
                            </strong>
                          </span>
                          {issue.branch?.name && <span>Branch: {issue.branch.name}</span>}
                          {issue.referenceContext && <span>Ref: {issue.referenceContext}</span>}
                          {issue.pageUrl && <span className="max-w-[260px] truncate">Page: {issue.pageUrl}</span>}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(issue.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3 self-end sm:self-center">
                        {issue.screenshots?.length > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground">
                            <FileImage className="h-3.5 w-3.5" />
                            {issue.screenshots.length}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs text-muted-foreground">
                          <MessageSquare className="h-3.5 w-3.5" />
                          {issue._count?.comments || 0}
                        </span>
                        <Button variant="outline" size="sm">
                          <Eye className="mr-1.5 h-3.5 w-3.5" /> Open Forum
                        </Button>
                      </div>
                    </div>
                  </CardContainer>
                </div>
              )
            })
          )}
        </div>
      </div>
    </DashboardLayout>
  )
}
