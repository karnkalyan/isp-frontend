"use client";

import React, { useEffect, useState, useCallback } from "react";
import { QrCode, Loader2, CheckCircle2, RefreshCw, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { apiRequest } from "@/lib/api";
import { toast } from "react-hot-toast";

export interface NepalPayQrModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId?: number | string;
  packageId?: number | string;
  orderId?: number | string;
  amount?: number;
  description?: string;
  allowManualConfirm?: boolean;
  onSuccess?: (result: { traceId: string; completedOrderId?: number }) => void;
}

interface GeneratedQrData {
  traceId: string;
  billNumber: string;
  amount: number;
  currency: string;
  merchantId: string;
  merchantName: string;
  qrString: string;
  qrImageDataUrl: string;
  source: string;
  status: string;
}

export function useNepalPayEnabled(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ success: boolean; data?: { enabled?: boolean; configured?: boolean } }>(
      "/nepalpay/status",
      { method: "GET", suppressToast: true }
    )
      .then((res) => {
        if (mounted) {
          setEnabled(Boolean(res?.success && res?.data?.enabled && res?.data?.configured));
        }
      })
      .catch(() => {
        if (mounted) setEnabled(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return enabled;
}

export function NepalPayQrModal({
  open,
  onOpenChange,
  customerId,
  packageId,
  orderId,
  amount,
  description,
  allowManualConfirm = false,
  onSuccess,
}: NepalPayQrModalProps) {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [qrData, setQrData] = useState<GeneratedQrData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateQr = useCallback(async () => {
    setLoading(true);
    setError(null);
    setPaid(false);
    try {
      const res = await apiRequest<{ success: boolean; data?: GeneratedQrData; error?: string }>(
        "/nepalpay/dynamic-qr",
        {
          method: "POST",
          body: JSON.stringify({
            ...(customerId ? { customerId: Number(customerId) } : {}),
            ...(packageId ? { packageId: Number(packageId) } : {}),
            ...(orderId ? { orderId: Number(orderId) } : {}),
            ...(amount && amount > 0 ? { amount: Number(amount) } : {}),
            ...(description ? { description } : {}),
          }),
          suppressToast: true,
        }
      );
      if (res?.success && res?.data) {
        setQrData(res.data);
      } else {
        setError(res?.error || "Failed to generate NEPALPAY Dynamic QR.");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to generate NEPALPAY Dynamic QR.");
    } finally {
      setLoading(false);
    }
  }, [customerId, packageId, orderId, amount, description]);

  useEffect(() => {
    if (open) {
      generateQr();
    } else {
      setQrData(null);
      setError(null);
      setPaid(false);
    }
  }, [open, generateQr]);

  const checkStatus = useCallback(
    async (silent = false) => {
      if (!qrData?.traceId || paid) return;
      if (!silent) setChecking(true);
      try {
        const res = await apiRequest<{
          success: boolean;
          data?: { traceId: string; status: string; completedOrderId?: number };
        }>(`/nepalpay/status/${encodeURIComponent(qrData.traceId)}`, {
          method: "GET",
          suppressToast: true,
        });
        if (res?.success && String(res.data?.status).toUpperCase() === "SUCCESS") {
          setPaid(true);
          toast.success("NEPALPAY QR payment received!");
          onSuccess?.({ traceId: qrData.traceId, completedOrderId: res.data?.completedOrderId });
          onOpenChange(false);
        } else if (!silent) {
          toast("Payment is still pending. Scan & pay with any NEPALPAY QR app.");
        }
      } catch {
        // Ignore transient poll errors
      } finally {
        if (!silent) setChecking(false);
      }
    },
    [qrData?.traceId, paid, onSuccess, onOpenChange]
  );

  useEffect(() => {
    if (!open || !qrData?.traceId || paid) return;
    const timer = setInterval(() => {
      checkStatus(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [open, qrData?.traceId, paid, checkStatus]);

  const handleManualConfirm = async () => {
    if (!qrData?.traceId) return;
    setConfirming(true);
    try {
      const res = await apiRequest<{ success: boolean; data?: { completedOrderId?: number } }>(
        "/nepalpay/mark-paid",
        {
          method: "POST",
          body: JSON.stringify({ traceId: qrData.traceId }),
        }
      );
      if (res?.success) {
        setPaid(true);
        toast.success("NEPALPAY QR payment confirmed!");
        onSuccess?.({ traceId: qrData.traceId, completedOrderId: res.data?.completedOrderId });
        onOpenChange(false);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to confirm payment");
    } finally {
      setConfirming(false);
    }
  };

  const handleCopyQrString = () => {
    if (!qrData?.qrString) return;
    navigator.clipboard.writeText(qrData.qrString);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-red-600" />
            Pay with NEPALPAY Dynamic QR
          </DialogTitle>
          <DialogDescription>
            Scan using any mobile banking or wallet app supporting NEPALPAY QR.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center justify-center py-3 space-y-3">
          {loading ? (
            <div className="flex flex-col items-center py-10 text-muted-foreground">
              <Loader2 className="h-8 w-8 animate-spin mb-2" />
              <span className="text-sm">Generating dynamic QR...</span>
            </div>
          ) : error ? (
            <div className="w-full rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-center text-sm text-destructive">
              {error}
            </div>
          ) : qrData ? (
            <>
              <div className="text-center">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">
                  {qrData.merchantName}
                </div>
                <div className="text-2xl font-bold text-foreground mt-0.5">
                  NPR {Number(qrData.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                </div>
                {description && (
                  <div className="text-xs text-muted-foreground mt-0.5">{description}</div>
                )}
              </div>

              <div className="rounded-xl border bg-white p-3 shadow-sm">
                <img
                  src={qrData.qrImageDataUrl}
                  alt="NEPALPAY Dynamic QR"
                  className="h-56 w-56 object-contain"
                />
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
                <Badge variant="outline">Bill: {qrData.billNumber}</Badge>
                <Badge variant="secondary">Ref: {qrData.traceId}</Badge>
                {paid ? (
                  <Badge className="bg-emerald-600 text-white">
                    <CheckCircle2 className="h-3 w-3 mr-1" /> Paid
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-amber-600 border-amber-400">
                    Waiting for payment...
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopyQrString}
                className="text-xs text-muted-foreground"
              >
                {copied ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                {copied ? "QR Payload Copied" : "Copy QR Payload"}
              </Button>
            </>
          ) : null}
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-2">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          {qrData && !paid && (
            <Button type="button" variant="outline" onClick={() => checkStatus(false)} disabled={checking}>
              {checking ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
              Check Status
            </Button>
          )}
          {allowManualConfirm && qrData && !paid && (
            <Button type="button" onClick={handleManualConfirm} disabled={confirming} className="bg-emerald-600 hover:bg-emerald-700 text-white">
              {confirming && <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />}
              Confirm Paid
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
