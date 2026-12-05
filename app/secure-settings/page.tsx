"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, Clock, Database, Download, Loader2, Mail, Save, ShieldAlert, Trash2 } from "lucide-react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { TruncateDatabaseModal } from "@/components/master-settings/truncate-database-modal"
import { apiRequest, getDynamicBaseUrl } from "@/lib/api"
import { toast } from "react-hot-toast"

export default function SecureSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [truncateOpen, setTruncateOpen] = useState(false)
  const [localBackups, setLocalBackups] = useState<Array<{ filename: string; sizeBytes: number; createdAt: string }>>([])

  const [schedule, setSchedule] = useState({
    enabled: false,
    cronExpression: "0 2 * * *",
    email: "",
  })

  const fetchLocalBackups = async () => {
    try {
      const res = await apiRequest<{ backups?: Array<{ filename: string; sizeBytes: number; createdAt: string }> }>("/secure-settings/backup/local")
      setLocalBackups(Array.isArray(res?.backups) ? res.backups : [])
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    Promise.all([
      apiRequest<typeof schedule>("/secure-settings/backup/schedule").then((res) => {
        if (res) setSchedule(res)
      }).catch(() => {}),
      fetchLocalBackups(),
    ]).finally(() => setLoading(false))
  }, [])

  const handleSaveSchedule = async () => {
    setSaving(true)
    try {
      await apiRequest("/secure-settings/backup/schedule", {
        method: "PUT",
        body: JSON.stringify(schedule),
      })
      toast.success("Database backup schedule saved")
    } catch (err: any) {
      toast.error(err?.message || "Failed to save schedule")
    } finally {
      setSaving(false)
    }
  }

  const handleDownloadBackup = async () => {
    setDownloading(true)
    try {
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const res = await fetch(`${base}/secure-settings/backup/download`, {
        credentials: "include",
      })
      if (!res.ok) {
        let msg = "Failed to download backup"
        try {
          const data = await res.json()
          if (data?.error || data?.message) msg = data.error || data.message
        } catch {
          if (res.status === 404) msg = "Backup endpoint not found. Please ensure the backend service is updated."
        }
        throw new Error(msg)
      }
      const blob = await res.blob()
      const disposition = res.headers.get("content-disposition") || ""
      const match = disposition.match(/filename="([^"]+)"/)
      const filename = match?.[1] || `isp-backup-${new Date().toISOString().slice(0, 10)}.sql.zip`
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
      toast.success("Database backup downloaded")
    } catch (err: any) {
      toast.error(err?.message || "Backup download failed")
    } finally {
      setDownloading(false)
    }
  }

  const handleSendNow = async () => {
    setSending(true)
    try {
      const res = await apiRequest<any>("/secure-settings/backup/send-now", {
        method: "POST",
        body: JSON.stringify({ email: schedule.email.trim() }),
      })
      toast.success(res?.message || "Backup saved successfully")
      await fetchLocalBackups()
    } catch (err: any) {
      toast.error(err?.message || "Failed to create backup")
    } finally {
      setSending(false)
    }
  }

  const handleDownloadLocalFile = async (filename: string) => {
    try {
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const res = await fetch(`${base}/secure-settings/backup/local/${encodeURIComponent(filename)}`, {
        credentials: "include",
      })
      if (!res.ok) throw new Error("Download failed")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      toast.error(err?.message || "Failed to download local backup")
    }
  }

  const handleDeleteLocalFile = async (filename: string) => {
    try {
      await apiRequest(`/secure-settings/backup/local/${encodeURIComponent(filename)}`, { method: "DELETE" })
      toast.success(`Deleted ${filename}`)
      await fetchLocalBackups()
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete local backup")
    }
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 p-4 md:p-6 max-w-5xl mx-auto">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-6 w-6 text-amber-500" />
          <div>
            <h1 className="text-2xl font-bold">Secure Maintenance Settings</h1>
            <p className="text-sm text-muted-foreground">Database backup automation, manual export, and controlled data reset.</p>
          </div>
        </div>

        <CardContainer
          title="Database Backup & Daily Email Cron"
          description="Download a full database backup anytime or configure a cron schedule to email daily backups automatically."
        >
          {loading ? (
            <div className="py-8 flex justify-center"><Loader2 className="h-6 w-6 animate-spin" /></div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap gap-3">
                <Button type="button" onClick={handleDownloadBackup} disabled={downloading} className="gap-2">
                  {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                  {downloading ? "Generating Backup..." : "Download DB Backup"}
                </Button>
                <Button type="button" variant="outline" onClick={handleSendNow} disabled={sending} className="gap-2">
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  {sending ? "Backing up..." : (schedule.email.trim() ? "Save Local & Email Now" : "Save Local Backup Now")}
                </Button>
              </div>

              <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                  <Label className="text-sm font-semibold">Enable Automatic Backup Cron</Label>
                  <p className="text-xs text-muted-foreground">Automatically save local .sql.zip backups on schedule (and email if recipients are entered)</p>
                </div>
                <Switch
                  checked={schedule.enabled}
                  onCheckedChange={(enabled) => setSchedule(prev => ({ ...prev, enabled }))}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" /> Cron Schedule Expression
                  </Label>
                  <Input
                    value={schedule.cronExpression}
                    onChange={(e) => setSchedule(prev => ({ ...prev, cronExpression: e.target.value }))}
                    placeholder="0 2 * * *"
                    className="font-mono text-sm"
                  />
                  <p className="text-[11px] text-muted-foreground">Default: <code>0 2 * * *</code> (daily at 2:00 AM)</p>
                </div>
                <div className="space-y-1.5">
                  <Label className="flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" /> Backup Recipient Emails (Optional)
                  </Label>
                  <Input
                    type="text"
                    value={schedule.email}
                    onChange={(e) => setSchedule(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Optional: admin@yourdomain.com, backup@yourdomain.com"
                  />
                  <p className="text-[11px] text-muted-foreground">Optional. Leave blank to store .sql.zip locally only, or separate multiple emails with commas.</p>
                </div>
              </div>

              {localBackups.length > 0 && (
                <div className="rounded-lg border p-3 space-y-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Saved Local Backups (.sql.zip)
                  </div>
                  <div className="divide-y max-h-56 overflow-y-auto">
                    {localBackups.map((b) => (
                      <div key={b.filename} className="flex items-center justify-between py-2 text-xs gap-2">
                        <div className="min-w-0">
                          <div className="font-mono font-medium truncate">{b.filename}</div>
                          <div className="text-muted-foreground">
                            {(b.sizeBytes / 1024).toFixed(1)} KB • {new Date(b.createdAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button type="button" size="sm" variant="outline" onClick={() => handleDownloadLocalFile(b.filename)} className="h-7 px-2 text-xs gap-1">
                            <Download className="h-3 w-3" /> Download
                          </Button>
                          <Button type="button" size="sm" variant="ghost" onClick={() => handleDeleteLocalFile(b.filename)} className="h-7 px-2 text-xs text-destructive hover:text-destructive">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="button" onClick={handleSaveSchedule} disabled={saving} className="gap-2">
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Backup Schedule
                </Button>
              </div>
            </div>
          )}
        </CardContainer>

        <CardContainer
          title="Database Truncate (Danger Zone)"
          description="Selectively wipe transactional, subscriber, package, and FreeRADIUS subscriber data while keeping services, users, settings, and NAS intact."
        >
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-semibold text-destructive">
                <Database className="h-4 w-4" />
                Truncate Operational Data
                <Badge variant="destructive" className="text-[10px] uppercase">Caution</Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Requires master confirmation password. Preserves users, services, system settings, and NAS. Download or email a DB backup before truncating, as truncated data cannot be recovered afterward.
              </p>
            </div>
            <Button type="button" variant="destructive" onClick={() => setTruncateOpen(true)} className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Truncate Database
            </Button>
          </div>
        </CardContainer>

        <TruncateDatabaseModal open={truncateOpen} onOpenChange={setTruncateOpen} />
      </div>
    </DashboardLayout>
  )
}
