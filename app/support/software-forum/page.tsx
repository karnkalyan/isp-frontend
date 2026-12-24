"use client"

import React, { useState, useEffect, useCallback, useMemo } from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiRequest, buildApiAssetUrl } from "@/lib/api"
import { compressImageToWebp } from "@/lib/imageCompression"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "react-hot-toast"
import {
  Bug,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  Flame,
  Loader2,
  MailCheck,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Upload,
  X,
} from "lucide-react"

interface ScreenshotItem {
  url: string
  filename: string
  originalName?: string
  mimeType?: string
  size?: number
}

interface ForumComment {
  id: number
  issueId: number
  userId: number
  comment: string
  statusFrom?: string | null
  statusTo?: string | null
  attachments?: ScreenshotItem[]
  createdAt: string
  user?: {
    id: number
    name: string | null
    email: string
    isPlatformSuperAdmin?: boolean
    role?: { name: string } | null
  }
}

interface SoftwareIssue {
  id: number
  ticketNumber: string
  ispId: number
  branchId?: number | null
  title: string
  description: string
  scenario?: string | null
  issueType: string
  status: string
  pageUrl?: string | null
  environmentInfo?: string | null
  emailSent: boolean
  emailError?: string | null
  screenshots: ScreenshotItem[]
  createdAt: string
  updatedAt: string
  closedAt?: string | null
  isp?: { id: number; companyName: string } | null
  branch?: { id: number; name: string; code: string } | null
  createdBy?: { id: number; name: string | null; email: string; isPlatformSuperAdmin?: boolean } | null
  _count?: { comments: number }
  comments?: ForumComment[]
}

interface StagedFile {
  id: string
  file: File
  previewUrl: string
  originalBytes: number
  compressedBytes: number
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

function formatBytes(bytes = 0) {
  if (!bytes) return "0 KB"
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export default function SoftwareSupportForumPage() {
  const { user, hasPermission, isPlatformSuperAdmin } = useAuth()

  const canCreate = isPlatformSuperAdmin || hasPermission("nav_support_software_forum") || hasPermission("support_software_forum_create")
  const canReply = isPlatformSuperAdmin || hasPermission("nav_support_software_forum") || hasPermission("support_software_forum_reply")
  const canUpdateStatus = isPlatformSuperAdmin || hasPermission("nav_support_software_forum") || hasPermission("support_software_forum_status")

  const [issues, setIssues] = useState<SoftwareIssue[]>([])
  const [summary, setSummary] = useState({ total: 0, opened: 0, onProgress: 0, review: 0, closed: 0, urgent: 0 })
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [typeFilter, setTypeFilter] = useState("ALL")
  const [allIspsScope, setAllIspsScope] = useState(false)

  // Create modal
  const [createOpen, setCreateOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [compressing, setCompressing] = useState(false)
  const [title, setTitle] = useState("")
  const [issueType, setIssueType] = useState("CASUAL")
  const [pageUrl, setPageUrl] = useState("")
  const [description, setDescription] = useState("")
  const [scenario, setScenario] = useState("")
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([])

  // Detail modal
  const [activeIssue, setActiveIssue] = useState<SoftwareIssue | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [replyText, setReplyText] = useState("")
  const [replyFiles, setReplyFiles] = useState<StagedFile[]>([])
  const [postingReply, setPostingReply] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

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

  const openIssueDetail = async (id: number) => {
    setLoadingDetail(true)
    try {
      const res = await apiRequest<{ success: boolean; data: SoftwareIssue }>(`/software-support/${id}`)
      if (res?.data) setActiveIssue(res.data)
    } catch (err: any) {
      toast.error(err?.message || "Failed to open issue details")
    } finally {
      setLoadingDetail(false)
    }
  }

  const handleStageImages = async (
    fileList: FileList | null,
    setter: React.Dispatch<React.SetStateAction<StagedFile[]>>,
    maxFiles = 10
  ) => {
    if (!fileList || fileList.length === 0) return
    setCompressing(true)
    try {
      const files = Array.from(fileList).filter((f) => f.type.startsWith("image/")).slice(0, maxFiles)
      const processed: StagedFile[] = []
      for (const orig of files) {
        const webpFile = await compressImageToWebp(orig, { maxDimension: 1600, targetBytes: 420 * 1024 })
        processed.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file: webpFile,
          previewUrl: URL.createObjectURL(webpFile),
          originalBytes: orig.size,
          compressedBytes: webpFile.size,
        })
      }
      setter((prev) => [...prev, ...processed].slice(0, maxFiles))
    } finally {
      setCompressing(false)
    }
  }

  const removeStagedFile = (
    id: string,
    setter: React.Dispatch<React.SetStateAction<StagedFile[]>>
  ) => {
    setter((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const resetCreateForm = () => {
    stagedFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl))
    setTitle("")
    setIssueType("CASUAL")
    setPageUrl("")
    setDescription("")
    setScenario("")
    setStagedFiles([])
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || title.trim().length < 3) {
      toast.error("Please enter a clear case title (min 3 characters).")
      return
    }
    if (!description.trim() || description.trim().length < 5) {
      toast.error("Please enter detailed issue description.")
      return
    }

    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append("title", title.trim())
      fd.append("issueType", issueType)
      fd.append("description", description.trim())
      if (scenario.trim()) fd.append("scenario", scenario.trim())
      if (pageUrl.trim()) fd.append("pageUrl", pageUrl.trim())
      if (typeof window !== "undefined") {
        fd.append(
          "environmentInfo",
          `URL: ${window.location.href} | Screen: ${window.screen?.width}x${window.screen?.height} | User: ${user?.email || ""}`
        )
      }
      stagedFiles.forEach((sf) => fd.append("screenshots", sf.file))

      await apiRequest("/software-support", {
        method: "POST",
        body: fd,
      })

      toast.success("Software issue logged & notification email queued for Simulcast Support Team.")
      setCreateOpen(false)
      resetCreateForm()
      fetchIssues()
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit software issue")
    } finally {
      setSubmitting(false)
    }
  }

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeIssue || !replyText.trim()) return

    setPostingReply(true)
    try {
      const fd = new FormData()
      fd.append("comment", replyText.trim())
      replyFiles.forEach((rf) => fd.append("screenshots", rf.file))

      await apiRequest(`/software-support/${activeIssue.id}/comments`, {
        method: "POST",
        body: fd,
      })

      replyFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl))
      setReplyText("")
      setReplyFiles([])
      await openIssueDetail(activeIssue.id)
      fetchIssues()
      toast.success("Reply posted and engineering team notified.")
    } catch (err: any) {
      toast.error(err?.message || "Failed to post reply")
    } finally {
      setPostingReply(false)
    }
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!activeIssue || activeIssue.status === newStatus) return
    setUpdatingStatus(true)
    try {
      await apiRequest(`/software-support/${activeIssue.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      })
      toast.success(`Issue moved to ${STATUS_META[newStatus]?.label || newStatus}`)
      await openIssueDetail(activeIssue.id)
      fetchIssues()
    } catch (err: any) {
      toast.error(err?.message || "Failed to update issue status")
    } finally {
      setUpdatingStatus(false)
    }
  }

  const filteredCountText = useMemo(() => {
    if (loading) return "Loading..."
    return `${issues.length} issue(s)`
  }, [issues.length, loading])

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Software Support Forum"
          description="Report software bugs, urgent incidents, or operational issues directly to Simulcast Software Team. Issues are permanently archived and cannot be deleted."
          actions={[
            ...(canCreate
              ? [
                  {
                    label: "Report New Issue",
                    onClick: () => setCreateOpen(true),
                    icon: <Plus className="mr-2 h-4 w-4" />,
                  },
                ]
              : []),
            {
              label: "Refresh",
              variant: "outline",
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
                placeholder="Search by ticket #, case title, description, or scenario..."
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

              <span className="text-xs text-muted-foreground px-2">{filteredCountText}</span>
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
              <Bug className="h-10 w-10 text-muted-foreground/60 mb-3" />
              <h3 className="text-base font-semibold">No software support issues found</h3>
              <p className="mt-1 max-w-md text-sm text-muted-foreground">
                Use &quot;Report New Issue&quot; to log any bug, crash, UI glitch, or urgent request with compressed WebP screenshots.
              </p>
              {canCreate && (
                <Button className="mt-4" onClick={() => setCreateOpen(true)}>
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
                  onClick={() => openIssueDetail(issue.id)}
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
                        {issue.emailSent && (
                          <Badge variant="outline" className="text-[11px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                            <MailCheck className="mr-1 h-3 w-3" /> Emailed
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
                          By <strong className="text-foreground/90">{issue.createdBy?.name || issue.createdBy?.email || "User"}</strong>
                        </span>
                        {issue.branch?.name && <span>Branch: {issue.branch.name}</span>}
                        {issue.pageUrl && <span className="truncate max-w-[260px]">Page: {issue.pageUrl}</span>}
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

      {/* Create Software Issue Modal */}
      <Dialog
        open={createOpen}
        onOpenChange={(open) => {
          setCreateOpen(open)
          if (!open) resetCreateForm()
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-primary" />
              Report Software Support Issue
            </DialogTitle>
            <DialogDescription>
              Detailed issue reports are emailed directly to Simulcast Software Support (`support@simulcast.com.np`) and archived permanently.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="ssf-title">Case Title *</Label>
                <Input
                  id="ssf-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Nepurix sync failing on discounted annual renewal"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Issue Type *</Label>
                <Select value={issueType} onValueChange={setIssueType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="URGENT">Urgent</SelectItem>
                    <SelectItem value="HIGH">High Priority</SelectItem>
                    <SelectItem value="CASUAL">Casual</SelectItem>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="BUG">Software Bug</SelectItem>
                    <SelectItem value="FEATURE_REQUEST">Feature Request</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ssf-page">Affected Page / Module (Optional)</Label>
              <Input
                id="ssf-page"
                value={pageUrl}
                onChange={(e) => setPageUrl(e.target.value)}
                placeholder="e.g. /finance/invoices or /customers/26185"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ssf-desc">Detailed Description *</Label>
              <Textarea
                id="ssf-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened, expected behavior vs actual behavior, error message..."
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ssf-scenario">Scenario Where Issue Arises</Label>
              <Textarea
                id="ssf-scenario"
                rows={3}
                value={scenario}
                onChange={(e) => setScenario(e.target.value)}
                placeholder="Step-by-step scenario: 1. Open customer... 2. Click Renew... 3. Select Cash & Discount..."
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Screenshots (Optional — Auto-compressed to WebP)</Label>
                {compressing && (
                  <span className="inline-flex items-center text-xs text-primary">
                    <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Compressing to WebP...
                  </span>
                )}
              </div>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border p-4 text-center hover:bg-muted/40 transition-colors">
                <Upload className="h-5 w-5 text-muted-foreground mb-1" />
                <span className="text-sm font-medium">Click to upload multiple screenshots</span>
                <span className="text-xs text-muted-foreground">PNG, JPG, JPEG, WebP — large screenshots are automatically resized and converted to .webp</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleStageImages(e.target.files, setStagedFiles, 10)}
                />
              </label>

              {stagedFiles.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {stagedFiles.map((sf) => (
                    <div key={sf.id} className="relative overflow-hidden rounded-md border bg-muted/20 p-1.5">
                      <img src={sf.previewUrl} alt={sf.file.name} className="h-24 w-full rounded object-cover" />
                      <button
                        type="button"
                        onClick={() => removeStagedFile(sf.id, setStagedFiles)}
                        className="absolute right-2 top-2 rounded-full bg-black/70 p-1 text-white hover:bg-black"
                      >
                        <X className="h-3 w-3" />
                      </button>
                      <div className="mt-1 truncate text-[10px] text-muted-foreground">
                        {sf.file.name} ({formatBytes(sf.compressedBytes)})
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submitting || compressing}>
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" /> Submit &amp; Notify Support Team
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Forum Thread & Status Detail Dialog */}
      <Dialog open={Boolean(activeIssue) || loadingDetail} onOpenChange={(open) => !open && setActiveIssue(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {loadingDetail || !activeIssue ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading issue thread...
            </div>
          ) : (
            <div className="space-y-5">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    {activeIssue.ticketNumber}
                  </span>
                  <Badge variant="outline" className={(TYPE_META[activeIssue.issueType] || TYPE_META.CASUAL).className}>
                    {(TYPE_META[activeIssue.issueType] || TYPE_META.CASUAL).label}
                  </Badge>
                  <Badge variant="outline" className={(STATUS_META[activeIssue.status] || STATUS_META.OPENED).className}>
                    {(STATUS_META[activeIssue.status] || STATUS_META.OPENED).label}
                  </Badge>
                  {activeIssue.emailSent && (
                    <Badge variant="outline" className="text-[11px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <MailCheck className="mr-1 h-3 w-3" /> Email Sent
                    </Badge>
                  )}
                </div>
                <DialogTitle className="text-xl">{activeIssue.title}</DialogTitle>
                <DialogDescription>
                  Reported by {activeIssue.createdBy?.name || activeIssue.createdBy?.email} on{" "}
                  {new Date(activeIssue.createdAt).toLocaleString()}
                  {activeIssue.isp?.companyName ? ` • ${activeIssue.isp.companyName}` : ""}
                  {activeIssue.branch?.name ? ` (${activeIssue.branch.name})` : ""}
                </DialogDescription>
              </DialogHeader>

              {/* Status Controls (No Delete Allowed Anywhere) */}
              {canUpdateStatus && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/20 p-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Update Workflow Status
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["OPENED", "ON_PROGRESS", "REVIEW", "CLOSED"] as const).map((statusKey) => (
                      <Button
                        key={statusKey}
                        type="button"
                        size="sm"
                        disabled={updatingStatus || activeIssue.status === statusKey}
                        variant={activeIssue.status === statusKey ? "default" : "outline"}
                        onClick={() => handleStatusChange(statusKey)}
                      >
                        {statusKey === "CLOSED" && <CheckCircle2 className="mr-1 h-3.5 w-3.5" />}
                        {STATUS_META[statusKey].label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {activeIssue.pageUrl && (
                <div className="rounded-md border bg-muted/20 px-3 py-2 text-xs">
                  <span className="font-semibold text-muted-foreground">Affected Page: </span>
                  <span className="font-mono">{activeIssue.pageUrl}</span>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description</h4>
                <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-3.5 text-sm">
                  {activeIssue.description}
                </div>
              </div>

              {activeIssue.scenario && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Scenario Where Issue Arises
                  </h4>
                  <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-3.5 text-sm">
                    {activeIssue.scenario}
                  </div>
                </div>
              )}

              {activeIssue.screenshots?.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Attached WebP Screenshots ({activeIssue.screenshots.length})
                  </h4>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {activeIssue.screenshots.map((shot, idx) => {
                      const src = buildApiAssetUrl(shot.url)
                      return (
                        <button
                          key={`${shot.url}-${idx}`}
                          type="button"
                          onClick={() => setLightboxUrl(src)}
                          className="group overflow-hidden rounded-md border bg-muted/20 text-left"
                        >
                          <img
                            src={src}
                            alt={shot.originalName || shot.filename}
                            className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="truncate px-2 py-1 text-[11px] text-muted-foreground">
                            {shot.originalName || shot.filename}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Discussion Forum Thread */}
              <div className="space-y-3 border-t pt-4">
                <h4 className="text-sm font-semibold flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-primary" />
                  Discussion &amp; Resolution Thread ({activeIssue.comments?.length || 0})
                </h4>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {(activeIssue.comments || []).length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">No forum replies yet.</p>
                  ) : (
                    (activeIssue.comments || []).map((c) => (
                      <div key={c.id} className="rounded-lg border bg-muted/15 p-3 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold">
                              {c.user?.name || c.user?.email || "User"}
                            </span>
                            {c.user?.isPlatformSuperAdmin && (
                              <Badge variant="outline" className="text-[10px] bg-primary/15 text-primary border-primary/30">
                                <Sparkles className="mr-1 h-2.5 w-2.5" /> Software Team
                              </Badge>
                            )}
                            {c.statusTo && (
                              <Badge variant="outline" className="text-[10px]">
                                {c.statusFrom || ""} → {c.statusTo}
                              </Badge>
                            )}
                          </div>
                          <span className="text-muted-foreground">
                            {new Date(c.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="whitespace-pre-wrap text-sm">{c.comment}</p>
                        {c.attachments && c.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {c.attachments.map((att, i) => {
                              const src = buildApiAssetUrl(att.url)
                              return (
                                <button
                                  key={`${att.url}-${i}`}
                                  type="button"
                                  onClick={() => setLightboxUrl(src)}
                                  className="overflow-hidden rounded border"
                                >
                                  <img src={src} alt={att.filename} className="h-16 w-24 object-cover" />
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {canReply && (
                  <form onSubmit={handlePostReply} className="space-y-2.5 pt-2">
                    <Textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a forum update, troubleshooting detail, or reply..."
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs hover:bg-muted/40">
                        <Upload className="h-3.5 w-3.5" />
                        Attach Screenshots (WebP)
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={(e) => handleStageImages(e.target.files, setReplyFiles, 5)}
                        />
                      </label>
                      <Button type="submit" size="sm" disabled={postingReply || !replyText.trim()}>
                        {postingReply ? (
                          <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="mr-2 h-3.5 w-3.5" />
                        )}
                        Post Reply
                      </Button>
                    </div>
                    {replyFiles.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {replyFiles.map((rf) => (
                          <div key={rf.id} className="relative rounded border p-1">
                            <img src={rf.previewUrl} alt={rf.file.name} className="h-14 w-20 rounded object-cover" />
                            <button
                              type="button"
                              onClick={() => removeStagedFile(rf.id, setReplyFiles)}
                              className="absolute -right-1 -top-1 rounded-full bg-black/80 p-0.5 text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </form>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Lightbox Image Preview */}
      <Dialog open={Boolean(lightboxUrl)} onOpenChange={(open) => !open && setLightboxUrl(null)}>
        <DialogContent className="max-w-4xl">
          {lightboxUrl && (
            <img src={lightboxUrl} alt="Screenshot preview" className="max-h-[80vh] w-full rounded object-contain" />
          )}
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  )
}
