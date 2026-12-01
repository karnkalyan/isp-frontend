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
  ChevronDown,
  ChevronUp,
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
  gatewaySlug: string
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
  gatewaySlug: string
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

const GATEWAY_PRESETS = [
  { slug: "prabhupay", name: "Prabhu Pay", mode: "PRABHUPAY" },
  { slug: "imepay", name: "IME Pay", mode: "IMEPAY" },
  { slug: "fonepay", name: "Fonepay", mode: "FONEPAY" },
  { slug: "connectips", name: "connectIPS", mode: "CONNECTIPS" },
  { slug: "khalti", name: "Khalti Partner", mode: "KHALTI" },
  { slug: "mypay", name: "MyPay", mode: "MYPAY" },
]

const ERROR_CODE_DOCS = [
  { code: "PG_0000", http: "200/201", label: "SUCCESS / INITIATED / ALREADY_COMPLETED" },
  { code: "PG_1001", http: "401", label: "INVALID_CREDENTIALS (wrong username, password, or client_secret)" },
  { code: "PG_1002", http: "403", label: "CREDENTIAL_BANNED (banned credential; tokens revoked)" },
  { code: "PG_1003", http: "401", label: "CREDENTIAL_DISABLED" },
  { code: "PG_1004", http: "401", label: "UNAUTHORIZED (missing or malformed Authorization header)" },
  { code: "PG_1005", http: "401", label: "INVALID_TOKEN / TOKEN_EXPIRED" },
  { code: "PG_1006", http: "401", label: "TOKEN_REVOKED" },
  { code: "PG_1007", http: "403", label: "IP_NOT_ALLOWED" },
  { code: "PG_1008", http: "403", label: "GATEWAY_MISMATCH (:gateway path does not match credential)" },
  { code: "PG_2001", http: "400", label: "BAD_REQUEST (missing required fields)" },
  { code: "PG_2002", http: "404", label: "CUSTOMER_NOT_FOUND in credential ISP" },
  { code: "PG_2003", http: "404", label: "NO_SUBSCRIBED_PACKAGE / no online-enabled package" },
  { code: "PG_3001", http: "400", label: "AMOUNT_MISMATCH" },
  { code: "PG_3002", http: "404", label: "SESSION_NOT_FOUND (unknown request_id)" },
  { code: "PG_3003", http: "400", label: "SESSION_EXPIRED (initiated session > 30 mins old)" },
  { code: "PG_3004", http: "403", label: "SESSION_CREDENTIAL_MISMATCH" },
  { code: "PG_5000", http: "500", label: "INTERNAL_SERVER_ERROR" },
]

function normalizeSlug(val: string) {
  return String(val || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "")
    .slice(0, 80)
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
  const [showErrorCodes, setShowErrorCodes] = useState(false)

  // Create / Modify Dialog State
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCred, setEditingCred] = useState<GatewayCredential | null>(null)
  const [gatewaySlug, setGatewaySlug] = useState("prabhupay")
  const [gatewayName, setGatewayName] = useState("")
  const [paymentMode, setPaymentMode] = useState("PRABHUPAY")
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
    setGatewaySlug("prabhupay")
    setGatewayName("Prabhu Pay")
    setPaymentMode("PRABHUPAY")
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
    setGatewaySlug(cred.gatewaySlug || normalizeSlug(cred.gatewayName) || "external")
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

  const handleApplyPreset = (preset: { slug: string; name: string; mode: string }) => {
    setGatewaySlug(preset.slug)
    setGatewayName(preset.name)
    setPaymentMode(preset.mode)
  }

  const handleGenerateCreds = () => {
    const slug = normalizeSlug(gatewaySlug || gatewayName || "gw").slice(0, 12) || "gw"
    const generatedUser = `${slug}_isp${ispId || 1}_${randomToken(4).toLowerCase()}`
    const generatedPass = `Pg#${randomToken(10)}!26`
    if (!editingCred) setUsername(generatedUser)
    setPassword(generatedPass)
    toast.success("Generated secure credentials. Copy the password before saving!")
  }

  const handleSaveCredential = async (e: React.FormEvent) => {
    e.preventDefault()
    const cleanSlug = normalizeSlug(gatewaySlug)
    if (!cleanSlug || cleanSlug.length < 2) {
      return toast.error("Valid Gateway Slug (:gateway) is required, e.g. prabhupay, imepay, khalti")
    }
    if (!gatewayName.trim()) return toast.error("Gateway Name is required")
    if (!username.trim()) return toast.error("Username is required")
    if (!editingCred && (!password.trim() || password.trim().length < 6)) {
      return toast.error("Password (minimum 6 characters) is required")
    }

    setSaving(true)
    try {
      if (editingCred) {
        const res = await apiRequest(`/paymentgateway/${cleanSlug}/credential/${editingCred.id}`, {
          method: "PUT",
          body: JSON.stringify({
            gatewaySlug: cleanSlug,
            gatewayName: gatewayName.trim(),
            paymentMode: paymentMode.trim().toUpperCase() || cleanSlug.toUpperCase(),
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
        const res = await apiRequest(`/paymentgateway/${cleanSlug}/credential`, {
          method: "POST",
          body: JSON.stringify({
            gatewaySlug: cleanSlug,
            gatewayName: gatewayName.trim(),
            paymentMode: paymentMode.trim().toUpperCase() || cleanSlug.toUpperCase(),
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
      const slug = normalizeSlug(banTarget.gatewaySlug || "external") || "external"
      const res = await apiRequest(`/paymentgateway/${slug}/credential/${banTarget.id}/ban`, {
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
      const slug = normalizeSlug(cred.gatewaySlug || "external") || "external"
      const res = await apiRequest(`/paymentgateway/${slug}/credential/${cred.id}/unban`, { method: "POST" })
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
      const slug = normalizeSlug(cred.gatewaySlug || "external") || "external"
      const res = await apiRequest(`/paymentgateway/${slug}/credential/${cred.id}`, { method: "DELETE" })
      toast.success(res?.message || "Credential deleted")
      await loadData()
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete credential")
    } finally {
      setBusyId(null)
    }
  }

  const handleDownloadPostman = async (cred?: GatewayCredential) => {
    try {
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const path = cred
        ? `/paymentgateway/${normalizeSlug(cred.gatewaySlug || "external")}/postman?credentialId=${cred.id}`
        : "/paymentgateway/postman"
      const res = await fetch(`${base}${path}`, { credentials: "include" })
      if (!res.ok) throw new Error("Failed to download Postman collection")
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      const label = cred ? `${cred.gatewaySlug}_${cred.username}` : "External_Payment_Gateway"
      a.download = `${label.replace(/[^a-zA-Z0-9_-]+/g, "_")}_Postman_Collection.json`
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

  const previewSlug = normalizeSlug(gatewaySlug) || ":gateway"

  const endpoints = [
    { step: "1. Access Token", path: `${origin}/api/paymentgateway/:gateway/access-token` },
    { step: "2. Customer Inquiry", path: `${origin}/api/paymentgateway/:gateway/inquiry` },
    { step: "3. Initiate Session", path: `${origin}/api/paymentgateway/:gateway/initiate` },
    { step: "4. Confirm / Recharge", path: `${origin}/api/paymentgateway/:gateway/confirm` },
    { step: "5. Validate / Status", path: `${origin}/api/paymentgateway/:gateway/validate` },
    { step: "Portal Credential API", path: `${origin}/api/paymentgateway/:gateway/credential` },
  ]

  return (
    <CardContainer
      title="External Payment Gateway API (/api/paymentgateway/:gateway/*)"
      description={`Assign any gateway slug (e.g. prabhupay, imepay, fonepay, connectips, khalti) and create multiple credentials automatically mapped to your ISP${ispId ? ` (ISP #${ispId})` : ""}.`}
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
        {/* Shared Endpoint Pattern Reference */}
        <div className="rounded-lg border bg-muted/30 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Globe className="h-3.5 w-3.5 text-primary" />
              Endpoint Pattern (Replace <code>:gateway</code> with assigned slug e.g. <code>prabhupay</code>, <code>imepay</code>, <code>khalti</code>)
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => setShowErrorCodes((v) => !v)}
            >
              Error Codes (PG_*)
              {showErrorCodes ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </Button>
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

          {showErrorCodes && (
            <div className="pt-2 border-t grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
              {ERROR_CODE_DOCS.map((item) => (
                <div key={item.code} className="flex items-center gap-2 rounded bg-background/80 border px-2 py-1">
                  <code className="font-mono font-bold text-primary shrink-0">{item.code}</code>
                  <Badge variant="outline" className="text-[10px] px-1 py-0 shrink-0">
                    {item.http}
                  </Badge>
                  <span className="text-muted-foreground truncate" title={item.label}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Credentials Table */}
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Gateway & Path</TableHead>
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
                    No gateway credentials created yet. Click <strong>Create Credential</strong> to assign a gateway (e.g. <code>prabhupay</code>, <code>imepay</code>) and create credentials.
                  </TableCell>
                </TableRow>
              ) : (
                credentials.map((cred) => {
                  const gwBase = `${origin}/api/paymentgateway/${cred.gatewaySlug}`
                  return (
                    <TableRow key={cred.id}>
                      <TableCell>
                        <div className="font-semibold flex items-center gap-1.5">
                          {cred.gatewayName}
                          <Badge variant="outline" className="font-mono text-[10px]">
                            /{cred.gatewaySlug}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1 mt-0.5">
                          <code className="text-[10px] text-muted-foreground truncate max-w-[230px]" title={gwBase}>
                            /api/paymentgateway/{cred.gatewaySlug}/*
                          </code>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-5 w-5"
                            title="Copy gateway base URL"
                            onClick={() => copyText(gwBase, `${cred.gatewayName} Base URL`)}
                          >
                            <Copy className="h-2.5 w-2.5" />
                          </Button>
                        </div>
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
                            title={`Download Postman Collection for /${cred.gatewaySlug}`}
                            onClick={() => handleDownloadPostman(cred)}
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
                  )
                })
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
                        {s.gatewayName}{" "}
                        <Badge variant="outline" className="text-[10px] font-mono">
                          /{s.gatewaySlug}
                        </Badge>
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
        <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingCred ? "Modify Gateway Credential" : "Create Payment Gateway Credential"}</DialogTitle>
            <DialogDescription>
              {editingCred
                ? `Update gateway slug, settings, or rotate credentials for ${editingCred.gatewayName}.`
                : `Assign a gateway slug (:gateway) and create credentials automatically mapped to your ISP${ispId ? ` (ISP #${ispId})` : ""}.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCredential} className="space-y-4">
            {/* Quick Gateway Presets */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Quick Select Gateway (or type any custom slug below)</Label>
              <div className="flex flex-wrap gap-1.5">
                {GATEWAY_PRESETS.map((p) => (
                  <Button
                    key={p.slug}
                    type="button"
                    size="sm"
                    variant={normalizeSlug(gatewaySlug) === p.slug ? "default" : "outline"}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => handleApplyPreset(p)}
                  >
                    {p.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Gateway Slug (:gateway) *</Label>
                <Input
                  placeholder="e.g. prabhupay"
                  value={gatewaySlug}
                  onChange={(e) => {
                    const slug = normalizeSlug(e.target.value)
                    setGatewaySlug(slug)
                    if (!editingCred && slug) {
                      setPaymentMode(slug.toUpperCase())
                    }
                  }}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Gateway Display Name *</Label>
                <Input
                  placeholder="e.g. Prabhu Pay"
                  value={gatewayName}
                  onChange={(e) => setGatewayName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Payment Mode *</Label>
                <Input
                  placeholder="e.g. PRABHUPAY"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value.toUpperCase())}
                  required
                />
              </div>
            </div>

            {/* Live URL Preview */}
            <div className="rounded-md border bg-muted/40 px-3 py-2 text-[11px] font-mono text-muted-foreground space-y-0.5">
              <div>
                <span className="text-primary font-semibold">Token:</span> {origin}/api/paymentgateway/{previewSlug}/access-token
              </div>
              <div>
                <span className="text-primary font-semibold">Inquiry:</span> {origin}/api/paymentgateway/{previewSlug}/inquiry
              </div>
              <div>
                <span className="text-primary font-semibold">Initiate / Confirm:</span> {origin}/api/paymentgateway/{previewSlug}/initiate &amp; /confirm
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Username (Globally Unique) *</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. prabhupay_isp2"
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
              Banning <strong>{banTarget?.username}</strong> (/{banTarget?.gatewaySlug}) will immediately revoke all active Bearer tokens and return <code>PG_1002 CREDENTIAL_BANNED</code>.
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
