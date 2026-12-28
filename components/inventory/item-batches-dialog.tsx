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
  Plus,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react"

interface BatchRow {
  id: number
  accountingBatchId: number
  accountingItemId: string
  itemName?: string | null
  batchNo?: string | null
  serialNumber?: string | null
  ponSerialNumber?: string | null
  rawAttributesJson?: string | null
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

function parseBatchAttributes(raw?: string | null): Array<{ attribute: string; value: string }> {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((entry: any) => ({
        attribute: String(entry?.Attribute ?? entry?.attribute ?? entry?.Name ?? entry?.name ?? "").trim(),
        value: String(entry?.Value ?? entry?.value ?? "").trim(),
      }))
      .filter((e) => e.attribute || e.value)
  } catch {
    return []
  }
}

interface ItemBatchesDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item: {
    id: number
    name?: string | null
    type?: string | null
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
  const [allowLocalBatchCreation, setAllowLocalBatchCreation] = useState(false)
  const [showAddBatchForm, setShowAddBatchForm] = useState(false)
  const [savingNewBatch, setSavingNewBatch] = useState(false)
  const [newBatchNo, setNewBatchNo] = useState("")
  const [newBatchSno, setNewBatchSno] = useState("")
  const [newBatchPon, setNewBatchPon] = useState("")
  const [newBatchQty, setNewBatchQty] = useState("1")
  const [newAttrKey, setNewAttrKey] = useState("")
  const [newAttrVal, setNewAttrVal] = useState("")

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
      apiRequest<any>("/settings", { suppressToast: true })
        .then((cfg) => {
          setAllowLocalBatchCreation(String(cfg?.allowLocalInventoryItemCreation || "false").toLowerCase() === "true")
        })
        .catch(() => setAllowLocalBatchCreation(false))
    } else if (!open) {
      setSearch("")
      setAssigningBatch(null)
      setShowAddBatchForm(false)
      setNewBatchNo("")
      setNewBatchSno("")
      setNewBatchPon("")
      setNewBatchQty("1")
      setNewAttrKey("")
      setNewAttrVal("")
    }
  }, [open, item?.id, fetchBatches])

  const handleAddLocalBatch = async () => {
    if (!item?.id) return
    if (!newBatchNo.trim()) {
      toast.error(isOntOrRouter ? "BatchNo (MAC) is required" : "Batch No is required")
      return
    }
    setSavingNewBatch(true)
    try {
      const payload: any = {
        batchNo: newBatchNo.trim(),
        stockQty: Math.max(1, Number(newBatchQty) || 1),
      }
      if (isOntOrRouter) {
        if (newBatchSno.trim()) payload.serialNumber = newBatchSno.trim()
        if (newBatchPon.trim()) payload.ponSerialNumber = newBatchPon.trim()
      } else if (newAttrKey.trim() || newAttrVal.trim()) {
        payload.attributes = [{ attribute: newAttrKey.trim(), value: newAttrVal.trim() }]
      }
      await apiRequest(`/inventory/${item.id}/batches`, {
        method: "POST",
        body: JSON.stringify(payload),
      })
      toast.success("Batch added successfully")
      setNewBatchNo("")
      setNewBatchSno("")
      setNewBatchPon("")
      setNewBatchQty("1")
      setNewAttrKey("")
      setNewAttrVal("")
      setShowAddBatchForm(false)
      await fetchBatches(false)
      onBatchUpdated?.()
    } catch (err: any) {
      toast.error(err?.message || "Failed to add batch")
    } finally {
      setSavingNewBatch(false)
    }
  }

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

  const isOntOrRouter = ["ONT", "ROUTE", "ROUTER"].includes(String(item?.type || "").trim().toUpperCase())
  const missingPonCount = isOntOrRouter ? batches.filter((b) => !b.hasPonSerial).length : 0
  const availableCount = batches.filter((b) => !b.customerId && Number(b.stockQty || 0) > 0).length
  const colSpanCount = isOntOrRouter ? 7 : 6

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
            {isOntOrRouter
              ? "View BatchNo (MAC), SNO, PON SNO, and Stock Qty synced from Accounting Service."
              : "View Batch No, Batch Attributes, and Stock Qty synced from Accounting Service."}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center justify-between gap-2 py-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isOntOrRouter ? "Search by BatchNo (MAC), SNO, or PON SNO..." : "Search by Batch No or Batch Attributes..."}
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
            {isOntOrRouter && missingPonCount > 0 && (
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
            {allowLocalBatchCreation && (
              <Button
                size="sm"
                onClick={() => setShowAddBatchForm((v) => !v)}
              >
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add Batch
              </Button>
            )}
          </div>
        </div>

        {allowLocalBatchCreation && showAddBatchForm && (
          <div className="rounded-lg border border-emerald-300/70 bg-emerald-50/40 dark:border-emerald-800/60 dark:bg-emerald-950/20 p-3 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Add Local Batch Unit for {item?.name}</span>
              <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setShowAddBatchForm(false)}>
                Cancel
              </Button>
            </div>
            <div className={`grid grid-cols-1 gap-2.5 ${isOntOrRouter ? "sm:grid-cols-4" : "sm:grid-cols-4"}`}>
              <Input
                value={newBatchNo}
                onChange={(e) => setNewBatchNo(e.target.value)}
                placeholder={isOntOrRouter ? "BatchNo / MAC *" : "Batch No *"}
                className="h-8 text-xs font-mono"
              />
              {isOntOrRouter ? (
                <>
                  <Input
                    value={newBatchSno}
                    onChange={(e) => setNewBatchSno(e.target.value)}
                    placeholder="SNO (Serial)"
                    className="h-8 text-xs font-mono"
                  />
                  <Input
                    value={newBatchPon}
                    onChange={(e) => setNewBatchPon(e.target.value)}
                    placeholder="PON SNO"
                    className="h-8 text-xs font-mono"
                  />
                </>
              ) : (
                <>
                  <Input
                    value={newAttrKey}
                    onChange={(e) => setNewAttrKey(e.target.value)}
                    placeholder="Attribute (optional)"
                    className="h-8 text-xs"
                  />
                  <Input
                    value={newAttrVal}
                    onChange={(e) => setNewAttrVal(e.target.value)}
                    placeholder="Attribute Value (optional)"
                    className="h-8 text-xs"
                  />
                </>
              )}
              <div className="flex items-center gap-1.5">
                <Input
                  type="number"
                  min="1"
                  value={newBatchQty}
                  onChange={(e) => setNewBatchQty(e.target.value)}
                  placeholder="Qty"
                  className="h-8 w-20 text-xs font-mono text-right"
                />
                <Button size="sm" className="h-8 text-xs flex-1" disabled={savingNewBatch} onClick={handleAddLocalBatch}>
                  {savingNewBatch ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Plus className="mr-1 h-3.5 w-3.5" />}
                  Save
                </Button>
              </div>
            </div>
          </div>
        )}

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
                <TableHead>{isOntOrRouter ? "BatchNo (MAC)" : "Batch No"}</TableHead>
                {isOntOrRouter ? (
                  <>
                    <TableHead>SNO (Serial)</TableHead>
                    <TableHead>PON SNO</TableHead>
                  </>
                ) : (
                  <TableHead>Batch Attributes</TableHead>
                )}
                <TableHead className="w-[75px] text-right">Qty</TableHead>
                <TableHead>Status / Location</TableHead>
                <TableHead className="w-[95px] text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={colSpanCount} className="h-32 text-center">
                    <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading item batches...
                    </div>
                  </TableCell>
                </TableRow>
              ) : batches.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={colSpanCount} className="h-32 text-center text-sm text-muted-foreground">
                    {item?.accountingItemId
                      ? "No batches found for this item in Accounting Service."
                      : "This item does not have an Accounting Item ID. Sync Accounting Items first."}
                  </TableCell>
                </TableRow>
              ) : (
                batches.map((b) => {
                  const attrs = parseBatchAttributes(b.rawAttributesJson)
                  return (
                  <TableRow key={b.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      #{b.accountingBatchId}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{b.batchNo || "—"}</TableCell>
                    {isOntOrRouter ? (
                      <>
                        <TableCell className="font-mono text-xs">{b.serialNumber || "—"}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {b.ponSerialNumber ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {b.ponSerialNumber}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Missing
                            </span>
                          )}
                        </TableCell>
                      </>
                    ) : (
                      <TableCell className="text-xs">
                        {attrs.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {attrs.map((a, idx) => (
                              <Badge key={idx} variant="secondary" className="font-mono text-[11px] font-normal">
                                {a.attribute ? `${a.attribute}: ` : ""}{a.value || "—"}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    )}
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
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
