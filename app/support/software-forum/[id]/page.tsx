"use client"

import React, { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog"
import { apiRequest, buildApiAssetUrl } from "@/lib/api"
import { compressImageToWebp } from "@/lib/imageCompression"
import { useAuth } from "@/contexts/AuthContext"
import { toast } from "react-hot-toast"
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  X,
} from "lucide-react"

interface ScreenshotItem {
  url: string
  filename: string
  originalName?: string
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

interface SoftwareIssueDetail {
  id: number
  ticketNumber: string
  title: string
  moduleName?: string | null
  frequency?: string | null
  referenceContext?: string | null
  description: string
  scenario?: string | null
  expectedBehavior?: string | null
  actualBehavior?: string | null
  issueType: string
  status: string
  pageUrl?: string | null
  screenshots: ScreenshotItem[]
  createdAt: string
  updatedAt: string
  isp?: { id: number; companyName: string } | null
  branch?: { id: number; name: string; code: string } | null
  createdBy?: { id: number; name: string | null; email: string } | null
  comments?: ForumComment[]
}

interface StagedImage {
  id: string
  file: File
  previewUrl: string
  displayName: string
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
  URGENT: { label: "Urgent", className: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30" },
  HIGH: { label: "High Priority", className: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30" },
  CASUAL: { label: "Casual", className: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30" },
  LOW: { label: "Low", className: "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30" },
  BUG: { label: "Software Bug", className: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30" },
  FEATURE_REQUEST: { label: "Feature Request", className: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30" },
}

export default function SoftwareIssueDetailPage() {
  const params = useParams()
  const router = useRouter()
  const issueId = String(params?.id || "")
  const { hasPermission, isPlatformSuperAdmin } = useAuth()

  const canReply =
    isPlatformSuperAdmin ||
    hasPermission("nav_support_software_forum") ||
    hasPermission("support_software_forum_reply")
  const canUpdateStatus =
    isPlatformSuperAdmin ||
    hasPermission("nav_support_software_forum") ||
    hasPermission("support_software_forum_status")

  const [issue, setIssue] = useState<SoftwareIssueDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [replyText, setReplyText] = useState("")
  const [replyFiles, setReplyFiles] = useState<StagedImage[]>([])
  const [postingReply, setPostingReply] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)

  const fetchDetail = useCallback(async () => {
    if (!issueId) return
    setLoading(true)
    try {
      const res = await apiRequest<{ success: boolean; data: SoftwareIssueDetail }>(
        `/software-support/${issueId}`
      )
      if (res?.data) setIssue(res.data)
    } catch (err: any) {
      toast.error(err?.message || "Failed to load issue details")
    } finally {
      setLoading(false)
    }
  }, [issueId])

  useEffect(() => {
    fetchDetail()
  }, [fetchDetail])

  const handleStageReplyImages = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    const files = Array.from(fileList).filter((f) => f.type.startsWith("image/")).slice(0, 5)
    const processed: StagedImage[] = []
    for (const orig of files) {
      const optimized = await compressImageToWebp(orig, { maxDimension: 1600, targetBytes: 420 * 1024 })
      processed.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        file: optimized,
        previewUrl: URL.createObjectURL(optimized),
        displayName: orig.name,
      })
    }
    setReplyFiles((prev) => [...prev, ...processed].slice(0, 5))
  }

  const removeReplyFile = (id: string) => {
    setReplyFiles((prev) => {
      const target = prev.find((p) => p.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((p) => p.id !== id)
    })
  }

  const handleStatusChange = async (newStatus: string) => {
    if (!issue || issue.status === newStatus) return
    setUpdatingStatus(true)
    try {
      await apiRequest(`/software-support/${issue.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      })
      toast.success(`Issue status updated to ${STATUS_META[newStatus]?.label || newStatus}`)
      await fetchDetail()
    } catch (err: any) {
      toast.error(err?.message || "Failed to update status")
    } finally {
      setUpdatingStatus(false)
    }
  }

  const handlePostReply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!issue || !replyText.trim()) return
    setPostingReply(true)
    try {
      const fd = new FormData()
      fd.append("comment", replyText.trim())
      replyFiles.forEach((rf) => fd.append("screenshots", rf.file))

      await apiRequest(`/software-support/${issue.id}/comments`, {
        method: "POST",
        body: fd,
      })

      replyFiles.forEach((f) => URL.revokeObjectURL(f.previewUrl))
      setReplyText("")
      setReplyFiles([])
      await fetchDetail()
      toast.success("Reply posted.")
    } catch (err: any) {
      toast.error(err?.message || "Failed to post reply")
    } finally {
      setPostingReply(false)
    }
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading software issue details...</span>
        </div>
      </DashboardLayout>
    )
  }

  if (!issue) {
    return (
      <DashboardLayout>
        <CardContainer className="mx-auto mt-10 max-w-lg p-8 text-center">
          <h2 className="text-lg font-semibold">Issue Not Found</h2>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/support/software-forum">Back to Software Support Forum</Link>
          </Button>
        </CardContainer>
      </DashboardLayout>
    )
  }

  const st = STATUS_META[issue.status] || STATUS_META.OPENED
  const tp = TYPE_META[issue.issueType] || TYPE_META.CASUAL

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <PageHeader
          title={`${issue.ticketNumber} — ${issue.title}`}
          description={`Submitted by ${issue.createdBy?.name || issue.createdBy?.email || "User"} on ${new Date(issue.createdAt).toLocaleString()}`}
          actions={[
            {
              label: "Back to Forum",
              href: "/support/software-forum",
              variant: "outline",
              icon: <ArrowLeft className="mr-2 h-4 w-4" />,
            },
            {
              label: "Report New Issue",
              onClick: () => router.push("/support/software-forum/create"),
              icon: <Plus className="mr-2 h-4 w-4" />,
            },
          ]}
        />

        {/* Classification & Workflow Status */}
        <CardContainer className="p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className={tp.className}>{tp.label}</Badge>
              <Badge variant="outline" className={st.className}>{st.label}</Badge>
              {issue.moduleName && <Badge variant="outline">{issue.moduleName}</Badge>}
              {issue.frequency && <Badge variant="outline">{issue.frequency}</Badge>}
              {issue.branch?.name && <Badge variant="outline">Branch: {issue.branch.name}</Badge>}
            </div>

            {canUpdateStatus && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(["OPENED", "ON_PROGRESS", "REVIEW", "CLOSED"] as const).map((statusKey) => (
                  <Button
                    key={statusKey}
                    type="button"
                    size="sm"
                    disabled={updatingStatus || issue.status === statusKey}
                    variant={issue.status === statusKey ? "default" : "outline"}
                    onClick={() => handleStatusChange(statusKey)}
                  >
                    {statusKey === "CLOSED" && <CheckCircle2 className="mr-1 h-3.5 w-3.5" />}
                    {STATUS_META[statusKey].label}
                  </Button>
                ))}
              </div>
            )}
          </div>

          {(issue.pageUrl || issue.referenceContext) && (
            <div className="flex flex-wrap gap-4 border-t pt-3 text-xs text-muted-foreground">
              {issue.pageUrl && (
                <span>
                  <strong className="text-foreground/80">Affected Page:</strong>{" "}
                  <span className="font-mono">{issue.pageUrl}</span>
                </span>
              )}
              {issue.referenceContext && (
                <span>
                  <strong className="text-foreground/80">Reference / ID:</strong>{" "}
                  <span className="font-mono">{issue.referenceContext}</span>
                </span>
              )}
            </div>
          )}
        </CardContainer>

        {/* Detailed Issue Information */}
        <CardContainer title="Issue Details">
          <div className="space-y-5">
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Description
              </h4>
              <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-4 text-sm">
                {issue.description}
              </div>
            </div>

            {issue.scenario && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Scenario Where Issue Arises
                </h4>
                <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-4 text-sm">
                  {issue.scenario}
                </div>
              </div>
            )}

            {(issue.expectedBehavior || issue.actualBehavior) && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {issue.expectedBehavior && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Expected Result
                    </h4>
                    <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-4 text-sm">
                      {issue.expectedBehavior}
                    </div>
                  </div>
                )}
                {issue.actualBehavior && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Actual Result
                    </h4>
                    <div className="whitespace-pre-wrap rounded-lg border bg-muted/10 p-4 text-sm">
                      {issue.actualBehavior}
                    </div>
                  </div>
                )}
              </div>
            )}

            {issue.screenshots?.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Attached Screenshots ({issue.screenshots.length})
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {issue.screenshots.map((shot, idx) => {
                    const src = buildApiAssetUrl(shot.url)
                    return (
                      <button
                        key={`${shot.url}-${idx}`}
                        type="button"
                        onClick={() => setLightboxUrl(src)}
                        className="group overflow-hidden rounded-lg border bg-muted/20 text-left"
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
          </div>
        </CardContainer>

        {/* Discussion Thread */}
        <CardContainer
          title={`Discussion & Activity Thread (${issue.comments?.length || 0})`}
          description="Track status updates, investigation notes, and follow-up screenshots."
        >
          <div className="space-y-4">
            <div className="space-y-3">
              {(issue.comments || []).length === 0 ? (
                <p className="text-sm text-muted-foreground italic">No forum replies yet.</p>
              ) : (
                (issue.comments || []).map((c) => (
                  <div key={c.id} className="rounded-lg border bg-muted/15 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{c.user?.name || c.user?.email || "User"}</span>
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
                      <span className="flex items-center gap-1 text-muted-foreground">
                        <Clock className="h-3 w-3" />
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
                              <img src={src} alt={att.filename} className="h-20 w-28 object-cover" />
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
              <form onSubmit={handlePostReply} className="space-y-3 border-t pt-4">
                <Textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a forum update, troubleshooting note, or reply..."
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs hover:bg-muted/40">
                    <ImagePlus className="h-3.5 w-3.5" />
                    Attach Screenshots
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => handleStageReplyImages(e.target.files)}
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
                        <img src={rf.previewUrl} alt={rf.displayName} className="h-16 w-24 rounded object-cover" />
                        <button
                          type="button"
                          onClick={() => removeReplyFile(rf.id)}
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
        </CardContainer>
      </div>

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
