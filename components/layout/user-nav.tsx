"use client"

import { useState, useEffect, useCallback } from "react"
import { LogOut, Users, RotateCcw, Search, X, User as UserIcon, Wallet, Building2, Check, ArrowRightLeft, QrCode } from "lucide-react"
import { useRouter } from "next/navigation"
import { apiRequest, getDynamicBaseUrl } from "@/lib/api"
import { toast } from "react-hot-toast"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/contexts/AuthContext"
import { useBranch } from "@/contexts/BranchContext"
import { NepalPayQrModal, useNepalPayStatus } from "@/components/payments/nepalpay-qr-modal"
import { Badge } from "@/components/ui/badge"

export function UserNav() {
  const router = useRouter()
  const { user, impersonating, logout, switchUser, revertToAdmin, hasPermission } = useAuth()
  const { branches, selectedBranchId, setSelectedBranchId } = useBranch()
  const [switchOpen, setSwitchOpen] = useState(false)
  const [walletQrOpen, setWalletQrOpen] = useState(false)
  const [usersList, setUsersList] = useState<any[]>([])
  const [userSearch, setUserSearch] = useState("")
  const [loadingUsers, setLoadingUsers] = useState(false)
  const [switching, setSwitching] = useState(false)
  const [walletSummary, setWalletSummary] = useState<any>(null)
  const nepalPayStatus = useNepalPayStatus(`${user?.id ?? "anon"}:${selectedBranchId ?? user?.branchId ?? "none"}`)

  const roleLower = String(typeof user?.role === "string" ? user.role : (user?.role?.name || "")).toLowerCase()
  const isAdmin = ["admin", "isp_admin", "administrator", "super_admin", "super admin", "global admin", "global_admin"].includes(roleLower)
  const isCustomer = roleLower === "customer"
  const isGlobalRole = isAdmin || roleLower === "global manager" || roleLower.startsWith("global ")
  const canShowWallet = Boolean(!isCustomer && hasPermission("finance_show_balance_header"))
  const canSwitchBranch = Boolean(!isCustomer && !isGlobalRole && branches.length > 1)

  const refreshWalletSummary = useCallback(async () => {
    if (!canShowWallet) return
    try {
      const res = await apiRequest<{ success: boolean; data: any }>("/wallet/my-balance", { method: "GET", suppressToast: true })
      setWalletSummary(res?.data ?? null)
    } catch {
      // silent
    }
  }, [canShowWallet])

  useEffect(() => {
    refreshWalletSummary()
  }, [refreshWalletSummary, selectedBranchId])

  const openSwitchModal = async () => {
    setSwitchOpen(true)
    setUserSearch("")
    if (usersList.length === 0) {
      try {
        setLoadingUsers(true)
        const res = await apiRequest<any>("/users?excludeCustomers=true")
        const list = Array.isArray(res) ? res : (res?.data || res?.users || [])
        setUsersList(list.filter((u: any) => String(u?.role?.name || u?.role || "").toLowerCase() !== "customer" && !u?.customerId))
      } catch (err: any) {
        toast.error(err?.message || "Failed to load users")
      } finally {
        setLoadingUsers(false)
      }
    }
  }

  const handleSwitchTo = async (targetId: number) => {
    try {
      setSwitching(true)
      await switchUser(targetId)
      setSwitchOpen(false)
    } catch (err: any) {
      toast.error(err?.message || "Failed to switch user")
    } finally {
      setSwitching(false)
    }
  }

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()

  const buildAvatarUrl = (avatarPath?: string | null) => {
    const base = getDynamicBaseUrl().replace(/\/+$/, "")
    const pathPart = avatarPath?.replace(/^\/+/, "") ?? ""
    return pathPart ? `${base}/${pathPart}` : "/placeholder.svg"
  }

  if (!user) return null

  const roleName = (typeof user.role === "string" ? user.role : user.role?.name) || "User"
  const currentBranchObj = branches.find((b: any) => Number(b.id) === Number(selectedBranchId))
  const branchName = currentBranchObj?.name || user.branch?.name || null
  const primaryWalletBalance = walletSummary
    ? (walletSummary.scope === "GLOBAL"
        ? Number(walletSummary.totalOrganizationBalance ?? 0)
        : walletSummary.scope === "ORGANIZATION"
          ? Number(walletSummary.organization?.walletBalance ?? 0)
          : Number(walletSummary.branch?.walletBalance ?? 0))
    : null
  const subBranchWalletBalance = walletSummary
    ? (walletSummary.scope === "GLOBAL" || walletSummary.scope === "ORGANIZATION"
        ? Number(walletSummary.totalSubBranchBalance ?? 0)
        : null)
    : null

  return (
    <>
    <DropdownMenu onOpenChange={(open) => { if (open) refreshWalletSummary() }}>
      <DropdownMenuTrigger asChild>
        <button className="relative h-8 w-8 rounded-full focus:outline-none" aria-label="User menu">
          <Avatar className="h-8 w-8 border border-border/50 hover:border-primary/50 transition-colors">
            <AvatarImage src={buildAvatarUrl(user.profilePicture)} alt={user.name || "User"} />
            <AvatarFallback className="bg-muted text-foreground dark:bg-slate-700 dark:text-slate-100">
              {getInitials(user.name || "User")}
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64 glass" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1.5">
            <p className="text-sm font-medium leading-none">{user.name}</p>
            <p className="text-xs leading-none text-muted-foreground">{user.email}</p>
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                {roleName}
              </Badge>
              {branchName && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                  {branchName}
                </Badge>
              )}
            </div>
          </div>
        </DropdownMenuLabel>
        {canShowWallet && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5 space-y-1.5">
              <button
                type="button"
                onClick={() => router.push("/finance/wallet/branches")}
                className="w-full rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1.5 text-left transition-colors hover:bg-emerald-500/15"
              >
                <div className="flex items-center justify-between text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5" />
                    Wallet Balance
                  </span>
                  <span className="font-mono font-bold">
                    {primaryWalletBalance === null ? "..." : `NPR ${primaryWalletBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`}
                  </span>
                </div>
                {subBranchWalletBalance !== null && (
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-muted-foreground">
                    <span>Sub-Branches</span>
                    <span className="font-mono font-medium">
                      NPR {subBranchWalletBalance.toLocaleString("en-IN", { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                )}
              </button>
              {nepalPayStatus.enabled && nepalPayStatus.configured && nepalPayStatus.showInBranch && (
                <button
                  type="button"
                  onClick={() => setWalletQrOpen(true)}
                  className="w-full flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50/80 dark:border-red-900/50 dark:bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span>NEPALPAY QR Top-Up</span>
                </button>
              )}
            </div>
          </>
        )}
        {!canShowWallet && !isCustomer && nepalPayStatus.enabled && nepalPayStatus.configured && nepalPayStatus.showInBranch && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5">
              <button
                type="button"
                onClick={() => setWalletQrOpen(true)}
                className="w-full flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-red-50/80 dark:border-red-900/50 dark:bg-red-950/30 px-2.5 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-950/50 transition-colors"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>NEPALPAY QR Top-Up</span>
              </button>
            </div>
          </>
        )}
        {canSwitchBranch && (
          <>
            <DropdownMenuSeparator />
            <div className="px-2 py-1.5 space-y-1">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground px-1">
                <ArrowRightLeft className="h-3 w-3" />
                Switch Branch
              </div>
              <div className="max-h-36 overflow-y-auto space-y-0.5 pr-0.5">
                {branches.map((branch: any) => {
                  const isActiveBranch = Number(branch.id) === Number(selectedBranchId)
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      onClick={() => setSelectedBranchId(Number(branch.id))}
                      className={`w-full flex items-center justify-between rounded px-2 py-1 text-xs transition-colors ${isActiveBranch ? "bg-primary/15 text-primary font-semibold" : "hover:bg-accent text-foreground"}`}
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Building2 className="h-3 w-3 shrink-0 opacity-70" />
                        <span className="truncate">{branch.name}</span>
                      </span>
                      {isActiveBranch && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => router.push("/profile")} className="cursor-pointer">
          <UserIcon className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>My Profile</span>
        </DropdownMenuItem>
        {impersonating && (
          <DropdownMenuItem
            onClick={() => revertToAdmin().catch((e: any) => toast.error(e?.message || "Failed to switch back"))}
            className="cursor-pointer text-amber-600 focus:text-amber-600 font-medium"
          >
            <RotateCcw className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Switch Back to Admin</span>
          </DropdownMenuItem>
        )}
        {(isAdmin || impersonating) && (
          <DropdownMenuItem onClick={openSwitchModal} className="cursor-pointer">
            <Users className="mr-2 h-4 w-4" aria-hidden="true" />
            <span>Switch User</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={logout} className="cursor-pointer text-red-500 focus:text-red-500">
          <LogOut className="mr-2 h-4 w-4" aria-hidden="true" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>

      <Dialog open={switchOpen} onOpenChange={setSwitchOpen}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Switch User Account</DialogTitle>
            <DialogDescription>
              Log in as another staff/admin user immediately without entering credentials.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search by name, email, or role..."
                className="pl-9 h-9 text-sm"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[55vh] overflow-y-auto pr-1">
              {loadingUsers ? (
                <p className="text-xs text-muted-foreground py-6 text-center md:col-span-2">Loading users...</p>
              ) : (() => {
                const filtered = usersList
                  .filter((u) => Number(u.id) !== Number(user.id))
                  .filter((u) => {
                    const roleStr = String(u.role?.name || u.role || "").toLowerCase()
                    if (roleStr.includes("customer") || roleStr.includes("subscriber")) return false
                    if (u.customer || u.customerId) return false
                    return true
                  })
                  .filter((u) => {
                    const q = userSearch.trim().toLowerCase()
                    if (!q) return true
                    return (
                      String(u.name || "").toLowerCase().includes(q) ||
                      String(u.email || "").toLowerCase().includes(q) ||
                      String(u.role?.name || "").toLowerCase().includes(q)
                    )
                  })
                if (filtered.length === 0) {
                  return <p className="text-xs text-muted-foreground py-6 text-center md:col-span-2">No matching users found.</p>
                }
                return filtered.map((u) => (
                  <div
                    key={u.id}
                    className="flex items-center justify-between rounded-lg border px-3 py-2.5 text-xs hover:bg-muted/40 transition-colors"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-sm truncate">{u.name || u.email}</div>
                      <div className="text-[11px] text-muted-foreground truncate">
                        {u.email} • <span className="font-medium text-primary">{u.role?.name || "User"}</span>
                      </div>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      disabled={switching}
                      onClick={() => handleSwitchTo(u.id)}
                      className="h-8 px-3 text-xs shrink-0"
                    >
                      Switch
                    </Button>
                  </div>
                ))
              })()}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {!isCustomer && nepalPayStatus.enabled && nepalPayStatus.configured && nepalPayStatus.showInBranch && (
        <NepalPayQrModal
          open={walletQrOpen}
          onOpenChange={setWalletQrOpen}
          purpose="WALLET_TOPUP"
          branchId={nepalPayStatus.branchId ?? selectedBranchId ?? user?.branchId ?? null}
          branchName={nepalPayStatus.branchName ?? null}
          allowManualConfirm={false}
          onSuccess={() => {
            window.location.reload()
          }}
        />
      )}
    </>
  )
}
