"use client"

import React, { useEffect, useState, useCallback } from "react"
import {
  Plus,
  Pencil,
  Trash2,
  Ban,
  ShieldCheck,
  Copy,
  Download,
  RefreshCw,
  KeyRound,
  Loader2,
  Globe,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react"
import { apiRequest, getDynamicBaseUrl } from "@/lib/api"
import { toast } from "react-hot-toast"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface GatewayCredential {
  id: number
  ispId: number
  gatewayName: string
  paymentMode: string
  username: string
  clientSecretConfigured: boolean
  description: string
  allowedIps: string
  isActive: boolean
  isBanned: boolean
  banReason: string | null
  bannedAt: string | null
  lastUsedAt: string | null
  createdAt: string
  stats: {
    totalCount: number
    completedCount: number
    completedVolume: number
  }
}

interface GatewaySession {
  id: number
  requestId: string
  credentialId: number
  gatewayName: string
  customerId: number
  customerUsername: string | null
  packageName: string | null
  duration: string | null
  amount: number
  paymentMode: string
  status: string
  referenceCode: string | null
  orderId: number | null
  completedAt: string | null
  createdAt: string
}

function randomToken(len: number) {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789"
  let out = ""
  for (let i = 0; i < len; i++) out += chars.charAt(Math.floor(Math.random() * chars.length))
  return out
}

export function MultiPaymentGatewayCard() {
  const [ispId, setIspId] = useState<number | null>(null)
  const [credentials, setCredentials] = useState<GatewayCredential[]>([])
  const [sessions, setSessions] = useState<GatewaySession[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)

  // Create / Modify Dialog State
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCred, setEditingCred] = useState<GatewayCredential | null>(null)
  const [gatewayName, setGatewayName] = useState("")
  const [paymentMode, setPaymentMode] = useState("EXTERNAL")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [clientSecret, setClientSecret] = useState("")
  const [allowedIps, setAllowedIps] = useState("")
  const [description, setDescription] = useState("")
  const [isActive, setIsActive] = useState(true)

  // Ban Dialog State
  const [banTarget, setBanTarget] = useState<GatewayCredential | null>(null)
  const [banReason, setBanReason] = useState("")

  const origin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://cms.arrownet.com.np"

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [credRes, txRes] = await Promise.all([
        apiRequest<{ success: boolean; ispId: number; data: GatewayCredential[] }>("/paymentgateway/credentials"),
        apiRequest<{ success: boolean; data: GatewaySession[] }>("/paymentgateway/transactions?limit=25").catch(() => ({
          success: true,
          data: [],
        })),
      ])
      if (credRes?.ispId) setIspId(credRes.ispId)
      setCredentials(Array.isArray(credRes?.data) ? credRes.data : [])
      setSessions(Array.isArray(txRes?.data) ? txRes.data : [])
    } catch (err: any) {
      toast.error(err?.message || "Failed to load payment gateway credentials")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const openCreateDialog = () => {
    setEditingCred(null)
    setGatewayName("")
    setPaymentMode("EXTERNAL")
    setUsername("")
    setPassword("")
    setClientSecret("")
    setAllowedIps("")
    setDescription("")
    setIsActive(true)
    setDialogOpen(true)
  }

  const openEditDialog = (cred: GatewayCredential) => {
    setEditingCred(cred)
    setGatewayName(cred.gatewayName)
    setPaymentMode(cred.paymentMode || "EXTERNAL")
    setUsername(cred.username)
    setPassword("")
    setClientSecret("")
    setAllowedIps(cred.allowedIps || "")
    setDescription(cred.description || "")
    setIsActive(cred.isActive)
    setDialogOpen(true)
  }

  const handleGenerateCreds = () => {
    const slug = (gatewayName || "gw").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 8) || "gw"
    const generatedUser = `${slug}_isp${ispId || 1}_${randomToken(4).toLowerCase()}`
    const generatedPass = `Pg#${randomToken(10)}!26`
    if (!editingCred) setUsername(generatedUser)
    setPassword(generatedPass)
    toast.success("Generated secure credentials. Copy the password before saving!")
  }

  const handleSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!gatewayName.trim()) return toast.error("Gateway Name is required")
    if (!username.trim()) return toast.error("Username is required")
    if (!editingCred && (!password.trim() || password.trim().length < 6)) {
      return toast.error("Password (minimum 6 characters) is required")
    }

    setSaving(true)
    try {
      if (editingCred) {
        const res = await apiRequest(`/paymentgateway/credentials/${editingCred.id}`, {
          method: "PUT",
          body: JSON.stringify({
            gatewayName: gatewayName.trim(),
            paymentMode: paymentMode.trim().toUpperCase() || "EXTERNAL",
            username: username.trim(),
            password: password.trim() || undefined,
            clientSecret: clientSecret.trim() || undefined,
            allowedIps: allowedIps.trim(),
            description: description.trim(),
            isActive,
          }),
        })
        toast.success(res?.message || "Credential updated")
      } else {
        const res = await apiRequest("/paymentgateway/credentials", {
          method: "POST",
          body: JSON.stringify({
            gatewayName: gatewayName.trim(),
            paymentMode: paymentMode.trim().toUpperCase() || "EXTERNAL",
            username: username.trim(),
            password: password.trim(),
            clientSecret: clientSecret.trim() || undefined,
            allowedIps: allowedIps.trim(),
            description: description.trim(),
            isActive,
          }),
        })
        toast.success(res?.message || "Credential created")
      }
      setDialogOpen(false)
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || "Failed to save credential")
    } finally {
      setSaving(false)
    }
  }

  const handleConfirmBan = async () => {
    if (!banTarget) return
    setBusyId(banTarget.id)
    try {
      const res = await apiRequest(`/paymentgateway/credentials/${banTarget.id}/ban`, {
        method: "POST",
        body: JSON.stringify({ reason: banReason.trim() || "Banned by administrator" }),
      })
      toast.success(res?.message || "Credential banned")
      setBanTarget(null)
      setBanReason("")
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || "Failed to ban credential")
    } finally {
      setBusyId(null)
    }
  }

  const handleUnban = async (cred: GatewayCredential) => {
    setBusyId(cred.id)
    try {
      const res = await apiRequest(`/paymentgateway/credentials/${cred.id}/unban`, { method: "POST" })
      toast.success(res?.message || "Credential unbanned")
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || "Failed to unban credential")
    } finally {
      setBusyId(null)
    }
  }

  const handleDelete = async (cred: GatewayCredential) => {
    if (!window.confirm(`Permanently delete gateway credential "${cred.username}" (${cred.gatewayName})? All active tokens will stop working immediately.`)) {
      return
    }
    setBusyId(cred.id)
    try {
      const res = await apiRequest(`/paymentgateway/credentials/${cred.id}`, { method: "DELETE" })
      toast.success(res?.message || "Credential deleted")
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete credential")
    } finally {
      setBusyId(null)
    }
  }

  const handleDownloadPostman = async (credentialId?: number, fileLabel?: string) => {
    try {
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const query = credentialId ? `?credentialId=${credentialId}` : ""
      const res = await fetch(`${base}/paymentgateway/postman${query}`, { credentials: "include" })
      if (!res.ok) throw new Error("Failed to download Postman collection")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${(fileLabel || "External_Payment_Gateway").replace(/[^a-zA-Z0-9_-]+/g, "_")}_Postman_Collection.json`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
      toast.success("Postman collection downloaded")
    } catch (err: any) {
      toast.error(err?.message || "Download failed")
    }
  }

  const copyText = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value)
    toast.success(`${label} copied`)
  }

  const endpoints = [
    { step: "1. Access Token", method: "POST", path: `${origin}/api/paymentgateway/access-token` },
    { step: "2. Customer Inquiry", method: "POST", path: `${origin}/api/paymentgateway/inquiry` },
    { step: "3. Initiate Session", method: "POST", path: `${origin}/api/paymentgateway/initiate` },
    { step: "4. Confirm / Recharge", method: "POST", path: `${origin}/api/paymentgateway/confirm` },
    { step: "5. Validate / Status", method: "POST", path: `${origin}/api/paymentgateway/validate` },
  ]

  return (
    <CardContainer
      title="Unified External Payment Gateway (Multi-Credential API)"
      description={`Create multiple gateway credentials (e.g. IME Pay, ConnectIPS, Fonepay, Banks) that share the same /api/paymentgateway endpoints and automatically resolve to your ISP${ispId ? ` (ISP #${ispId})` : ""}.`}
      gradientColor="#6366F1"
      action={
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => handleDownloadPostman()} className="gap-1.5">
            <Download className="h-4 w-4" />
            Postman Collection
          </Button>
          <Button variant="outline" size="sm" onClick={loadData} disabled={loading} className="gap-1.5">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button size="sm" onClick={openCreateDialog} className="gap-1.5">
            <Plus className="h-4 w-4" />
            Create Credential
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Shared Endpoint Reference */}
        <div className="rounded-lg border bg-muted/30 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Globe className="h-3.5 w-3.5 text-primary" />
            Same Endpoints For All External Gateways (Auto ISP Mapping by Credential)
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {endpoints.map((ep) => (
              <div
                key={ep.path}
                className="flex items-center justify-between gap-2 rounded-md border bg-background px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-primary mr-1.5">{ep.step}:</span>
                  <code className="text-[11px] text-muted-foreground break-all">{ep.path}</code>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 shrink-0"
                  onClick={() => copyText(ep.path, ep.step)}
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        {/* Credentials Table */}
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gateway</TableHead>
                <TableHead>Username (Auto ISP)</TableHead>
                <TableHead>Mode</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Recharges</TableHead>
                <TableHead>Last Used</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin inline mr-2" />
                    Loading gateway credentials...
                  </TableCell>
                </TableRow>
              ) : credentials.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                    No multi-gateway credentials created yet. Click <strong>Create Credential</strong> to add your first payment gateway user.
                  </TableCell>
                </TableRow>
              ) : (
                credentials.map((cred) => (
                  <TableRow key={cred.id}>
                    <TableCell>
                      <div className="font-semibold">{cred.gatewayName}</div>
                      {cred.description && (
                        <div className="text-xs text-muted-foreground truncate max-w-[200px]">
                          {cred.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        <code className="text-xs font-mono bg-muted px-1.5 py-0.5 rounded">{cred.username}</code>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={() => copyText(cred.username, "Username")}
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        Maps to ISP #{cred.ispId}
                        {cred.allowedIps ? ` · IPs: ${cred.allowedIps}` : ""}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[11px]">
                        {cred.paymentMode}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {cred.isBanned ? (
                        <div>
                          <Badge variant="destructive" className="gap-1">
                            <Ban className="h-3 w-3" />
                            Banned
                          </Badge>
                          {cred.banReason && (
                            <div className="text-[10px] text-destructive mt-0.5 max-w-[160px] truncate" title={cred.banReason}>
                              {cred.banReason}
                            </div>
                          )}
                        </div>
                      ) : cred.isActive ? (
                        <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" variant="outline">
                          Active
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          Disabled
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right text-xs">
                      <div className="font-semibold">{cred.stats.completedCount} paid</div>
                      <div className="text-muted-foreground">
                        NPR {cred.stats.completedVolume.toLocaleString("en-IN")}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                      {cred.lastUsedAt ? new Date(cred.lastUsedAt).toLocaleString() : "Never"}
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          title="Download Postman Collection for this credential"
                          onClick={() => handleDownloadPostman(cred.id, `${cred.gatewayName}_${cred.username}`)}
                        >
                          <Download className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          title="Modify credential"
                          onClick={() => openEditDialog(cred)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {cred.isBanned ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs text-emerald-600 border-emerald-500/40"
                            disabled={busyId === cred.id}
                            onClick={() => handleUnban(cred)}
                            title="Unban credential"
                          >
                            <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                            Unban
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs text-amber-600 border-amber-500/40"
                            disabled={busyId === cred.id}
                            onClick={() => {
                              setBanTarget(cred)
                              setBanReason("")
                            }}
                            title="Ban credential (revokes all active tokens)"
                          >
                            <Ban className="h-3.5 w-3.5 mr-1" />
                            Ban
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          disabled={busyId === cred.id}
                          onClick={() => handleDelete(cred)}
                          title="Delete credential"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Recent Sessions */}
        {sessions.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Gateway Requests & Recharges
            </h4>
            <div className="overflow-x-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Gateway</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Package</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Ref / Request ID</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.slice(0, 10).map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(s.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-xs font-medium">
                        {s.gatewayName}
                        <span className="text-muted-foreground ml-1">({s.paymentMode})</span>
                      </TableCell>
                      <TableCell className="text-xs">{s.customerUsername || `#${s.customerId}`}</TableCell>
                      <TableCell className="text-xs">
                        {s.packageName || "—"} {s.duration ? `(${s.duration})` : ""}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold">
                        NPR {Number(s.amount || 0).toLocaleString("en-IN")}
                      </TableCell>
                      <TableCell>
                        {s.status === "COMPLETED" ? (
                          <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 gap-1" variant="outline">
                            <CheckCircle2 className="h-3 w-3" />
                            COMPLETED
                          </Badge>
                        ) : s.status === "FAILED" || s.status === "EXPIRED" ? (
                          <Badge variant="destructive" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            {s.status}
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1">
                            <Clock className="h-3 w-3" />
                            {s.status}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-[11px] font-mono text-muted-foreground">
                        <div>{s.referenceCode || "—"}</div>
                        <div className="opacity-70">{s.requestId}</div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </div>

      {/* Create / Modify Credential Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editingCred ? "Modify Gateway Credential" : "Create Payment Gateway Credential"}</DialogTitle>
            <DialogDescription>
              {editingCred
                ? `Update settings or rotate credentials for ${editingCred.gatewayName}.`
                : `This credential will automatically map all /api/paymentgateway calls to your ISP${ispId ? ` (ISP #${ispId})` : ""}.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCredential} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Gateway Name *</Label>
                <Input
                  placeholder="e.g. IME Pay, ConnectIPS, Fonepay"
                  value={gatewayName}
                  onChange={(e) => setGatewayName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Mode *</Label>
                <Input
                  placeholder="e.g. IMEPAY, CONNECTIPS, FONEPAY"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value.toUpperCase())}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Username (Globally Unique) *</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. imepay_isp2"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                />
                <Button type="button" variant="outline" size="sm" onClick={handleGenerateCreds} className="shrink-0 gap-1">
                  <KeyRound className="h-3.5 w-3.5" />
                  Generate
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Password {editingCred ? "(Leave blank to keep existing)" : "*"}</Label>
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder={editingCred ? "Enter new password to rotate (revokes old tokens)" : "Minimum 6 characters"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!editingCred}
                />
                {password && (
                  <Button type="button" variant="outline" size="icon" onClick={() => copyText(password, "Password")}>
                    <Copy className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Client Secret (Optional Extra Security)</Label>
              <Input
                type="text"
                placeholder={
                  editingCred?.clientSecretConfigured
                    ? "Configured — leave blank to keep existing"
                    : "Optional client_secret for /access-token"
                }
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Allowed IPs (Optional, comma-separated)</Label>
              <Input
                placeholder="Leave blank to allow all IPs, e.g. 103.10.20.30, 202.51.74.1"
                value={allowedIps}
                onChange={(e) => setAllowedIps(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Description / Notes</Label>
              <Textarea
                rows={2}
                placeholder="Optional notes about this partner gateway"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <Label className="text-sm">Active</Label>
                <p className="text-xs text-muted-foreground">Disable temporarily without banning or deleting.</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                {editingCred ? "Save Changes" : "Create Credential"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ban Confirmation Dialog */}
      <Dialog open={Boolean(banTarget)} onOpenChange={(o) => !o && setBanTarget(null)}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <Ban className="h-5 w-5" />
              Ban Gateway Credential
            </DialogTitle>
            <DialogDescription>
              Banning <strong>{banTarget?.username}</strong> ({banTarget?.gatewayName}) will immediately revoke all active Bearer tokens and block new requests.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Ban Reason</Label>
            <Input
              placeholder="e.g. Suspected abuse / Partner contract suspended"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmBan} disabled={busyId === banTarget?.id}>
              {busyId === banTarget?.id && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
              Ban Credential
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardContainer>
  )
}
