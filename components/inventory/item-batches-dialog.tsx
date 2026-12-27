"use client"

import React, { useCallback, useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiRequest } from "@/lib/api"
import { toast } from "react-hot-toast"
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Layers,
  Loader2,
  Pencil,
  RefreshCw,
  Save,
  Search,
  UserCheck,
  X,
} from "lucide-react"

function formatStandardMac(raw?: string | null): string {
  if (!raw) return "—"
  const hex = String(raw).replace(/[^a-fA-F0-9]/g, "")
  if (hex.length === 12) {
    return hex.toLowerCase().match(/.{1,4}/g)?.join(".") || raw
  }
  return raw
}

interface BatchRow {
  id: number
  accountingBatchId: number
  accountingItemId: string
  itemName?: string | null
  batchNo?: string | null
  serialNumber?: string | null
  ponSerialNumber?: string | null
  stockQty: number
  status: string
  hasPonSerial?: boolean
  ponMissingNotice?: string | null
  branchId?: number | null
  userId?: number | null
  customerId?: number | null
  branch?: { id: number; name: string } | null
  user?: { id: number; name?: string | null; email?: string | null } | null
  customer?: { id: number; customerUniqueId?: string | null } | null
}

interface ItemBatchesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: {
    id: number
    name?: string | null
    itemCode?: string | null
    itemGroup?: string | null
    accountingItemId?: string | null
  } | null
  branches?: Array<{ id: number; name: string }>
  users?: Array<{ id: number; name?: string | null; email?: string | null }>
  onBatchUpdated?: () => void
}

export function ItemBatchesDialog({
  open,
  onOpenChange,
  item,
  branches = [],
  users = [],
  onBatchUpdated,
}: ItemBatchesDialogProps) {
  const [batches, setBatches] = useState<BatchRow[]>([])
  const [loading, setLoading] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [search, setSearch] = useState("")
  const [syncWarning, setSyncWarning] = useState<string | null>(null)
  const [assigningBatch, setAssigningBatch] = useState<BatchRow | null>(null)
  const [assignBranchId, setAssignBranchId] = useState<string>("none")
  const [assignUserId, setAssignUserId] = useState<string>("none")
  const [savingAssign, setSavingAssign] = useState(false)
  const [editingPonBatchId, setEditingPonBatchId] = useState<number | null>(null)
  const [editingPonValue, setEditingPonValue] = useState<string>("")
  const [savingPon, setSavingPon] = useState(false)

  const fetchBatches = useCallback(
    async (forceRefresh = false) => {
      if (!item?.id) return
      if (forceRefresh) setRefreshing(true)
      else setLoading(true)
      setSyncWarning(null)
      try {
        const qs = new URLSearchParams()
        if (forceRefresh) qs.set("refresh", "true")
        if (search.trim()) qs.set("search", search.trim())
        const res = await apiRequest<{
          success: boolean
          data: BatchRow[]
          syncWarning?: string | null
        }>(`/inventory/${item.id}/batches?${qs.toString()}`)
        setBatches(Array.isArray(res?.data) ? res.data : [])
        if (res?.syncWarning) setSyncWarning(res.syncWarning)
        if (forceRefresh) {
          toast.success(`Synced ${Array.isArray(res?.data) ? res.data.length : 0} batch record(s) from Accounting Service`)
          onBatchUpdated?.()
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to load item batches")
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [item?.id, search, onBatchUpdated]
  )

  useEffect(() => {
    if (open && item?.id) {
      fetchBatches(false)
    } else if (!open) {
      setSearch("")
      setAssigningBatch(null)
    }
  }, [open, item?.id, fetchBatches])

  const handleSaveAssign = async () => {
    if (!assigningBatch) return
    setSavingAssign(true)
    try {
      await apiRequest(`/inventory/batches/${assigningBatch.id}/assign`, {
        method: "PUT",
        body: JSON.stringify({
          branchId: assignBranchId === "none" ? null : Number(assignBranchId),
          userId: assignUserId === "none" ? null : Number(assignUserId),
        }),
      })
      toast.success(`Batch #${assigningBatch.accountingBatchId} assignment updated`)
      setAssigningBatch(null)
      await fetchBatches(false)
      onBatchUpdated?.()
    } catch (err: any) {
      toast.error(err?.message || "Failed to assign batch")
    } finally {
      setSavingAssign(false)
    }
  }

  const handleSavePon = async (batch: BatchRow) => {
    setSavingPon(true)
    try {
      await apiRequest(`/inventory/batches/${batch.id}`, {
        method: "PUT",
        body: JSON.stringify({ ponSerialNumber: editingPonValue.trim() }),
      })
      toast.success(`Updated PON SNO for Batch #${batch.accountingBatchId}`)
      setEditingPonBatchId(null)
      setEditingPonValue("")
      await fetchBatches(false)
      onBatchUpdated?.()
    } catch (err: any) {
      toast.error(err?.message || "Failed to update PON SNO")
    } finally {
      setSavingPon(false)
    }
  }

  const missingPonCount = batches.filter((b) => !b.hasPonSerial).length
  const availableCount = batches.filter((b) => !b.customerId && Number(b.stockQty || 0) > 0).length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[88vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            <span>Item Batch Details — {item?.name || "Inventory Item"}</span>
            {item?.accountingItemId && (
              <Badge variant="outline" className="font-mono text-xs">
                Item ID: {item.accountingItemId}
              </Badge>
            )}
          </DialogTitle>
          <DialogDescription>
            View serialized MAC (BatchNo), SNO, PON SNO, and Stock Qty synced from Accounting Service.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by MAC (BatchNo), SNO, or PON SNO..."
              className="pl-8 h-9"
            />
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              Total: {batches.length}
            </Badge>
            <Badge variant="outline" className="text-xs border-emerald-300 text-emerald-700 dark:text-emerald-300">
              Available: {availableCount}
            </Badge>
            {missingPonCount > 0 && (
              <Badge variant="outline" className="text-xs border-amber-300 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                Missing PON SNO: {missingPonCount}
              </Badge>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => fetchBatches(true)}
              disabled={refreshing || !item?.accountingItemId}
            >
              {refreshing ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              )}
              Sync Batches
            </Button>
          </div>
        </div>

        {syncWarning && (
          <div className="rounded-md border border-amber-300 bg-amber-50/70 px-3 py-2 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            {syncWarning}
          </div>
        )}

        {assigningBatch && (
          <div className="rounded-lg border bg-muted/30 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>
                Assign Batch #{assigningBatch.accountingBatchId} ({assigningBatch.batchNo || assigningBatch.serialNumber || "Unit"})
              </span>
              <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setAssigningBatch(null)}>
                Cancel
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <Select value={assignBranchId} onValueChange={setAssignBranchId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Assign to Branch" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Head Office / Unassigned</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={assignUserId} onValueChange={setAssignUserId}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Assign to Staff User" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Specific User</SelectItem>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.name || u.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button size="sm" className="h-8 text-xs" disabled={savingAssign} onClick={handleSaveAssign}>
                {savingAssign ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <UserCheck className="mr-1.5 h-3.5 w-3.5" />}
                Save Assignment
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[90px]">Batch ID</TableHead>
                <TableHead>BatchNo (MAC)</TableHead>
                <TableHead>SNO (Serial)</TableHead>
                <TableHead>PON SNO</TableHead>
                <TableHead className="w-[75px] text-right">Qty</TableHead>
                <TableHead>Status / Location</TableHead>
                <TableHead className="w-[95px] text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading item batches...
                    </div>
                  </TableCell>
                </TableRow>
              ) : batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center text-sm text-muted-foreground">
                    {item?.accountingItemId
                      ? "No batches found for this item in Accounting Service."
                      : "This item does not have an Accounting Item ID. Sync Accounting Items first."}
                  </TableCell>
                </TableRow>
              ) : (
                batches.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      #{b.accountingBatchId}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatStandardMac(b.batchNo)}</TableCell>
                    <TableCell className="font-mono text-xs">{b.serialNumber || "—"}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {editingPonBatchId === b.id ? (
                        <div className="flex items-center gap-1">
                          <Input
                            value={editingPonValue}
                            onChange={(e) => setEditingPonValue(e.target.value)}
                            placeholder="Enter PON SNO"
                            className="h-7 w-[150px] font-mono text-xs px-2"
                            autoFocus
                          />
                          <Button
                            size="icon"
                            variant="default"
                            className="h-7 w-7"
                            disabled={savingPon}
                            onClick={() => handleSavePon(b)}
                            title="Save PON SNO"
                          >
                            {savingPon ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingPonBatchId(null)
                              setEditingPonValue("")
                            }}
                            title="Cancel"
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : b.ponSerialNumber ? (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {b.ponSerialNumber}
                          </span>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 text-muted-foreground hover:text-foreground"
                            title="Edit PON SNO in Inventory"
                            onClick={() => {
                              setEditingPonBatchId(b.id)
                              setEditingPonValue(b.ponSerialNumber || "")
                            }}
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Missing
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-[11px]"
                            onClick={() => {
                              setEditingPonBatchId(b.id)
                              setEditingPonValue("")
                            }}
                          >
                            <Pencil className="mr-1 h-3 w-3" />
                            Update PON
                          </Button>
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{b.stockQty}</TableCell>
                    <TableCell className="text-xs">
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge variant="outline" className="text-[10px]">
                          {b.status}
                        </Badge>
                        {b.branch?.name && (
                          <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground">
                            <Building2 className="h-3 w-3" /> {b.branch.name}
                          </span>
                        )}
                        {b.user?.name && (
                          <span className="text-[11px] text-muted-foreground">
                            • {b.user.name}
                          </span>
                        )}
                        {b.customer?.customerUniqueId && (
                          <span className="text-[11px] font-medium text-primary">
                            • {b.customer.customerUniqueId}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {!b.customerId && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2 text-xs"
                          onClick={() => {
                            setAssigningBatch(b)
                            setAssignBranchId(b.branchId ? String(b.branchId) : "none")
                            setAssignUserId(b.userId ? String(b.userId) : "none")
                          }}
                        >
                          Assign
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
