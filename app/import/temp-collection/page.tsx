"use client";

import React, { useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { CardContainer } from "@/components/ui/card-container";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Upload, Play, FileSpreadsheet, Download, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";

export default function TempCollectionImportPage() {
  const [file, setFile] = useState<File | null>(null);
  const [syncSkippedRadius, setSyncSkippedRadius] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const runImport = async (dryRun: boolean) => {
    setLoading(true);
    setResult(null);
    try {
      const formData = new FormData();
      if (file) formData.append("file", file);
      formData.append("dryRun", dryRun ? "true" : "false");
      formData.append("syncSkippedRadius", !dryRun && syncSkippedRadius ? "true" : "false");

      const res = await fetch("/api/import/temp-collection-excel", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Import failed");
      }
      setResult(data.data);
      toast.success(dryRun ? "Two-DB Audit completed" : "Collection Excel synced across radius_manager & FreeRADIUS!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to audit/import collection Excel");
    } finally {
      setLoading(false);
    }
  };

  const downloadAuditJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `collection-radius-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-5xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <FileSpreadsheet className="h-6 w-6 text-emerald-600" />
            Collection Excel Audit &amp; Sync (radius_manager + FreeRADIUS)
          </h1>
          <p className="text-sm text-muted-foreground">
            Audits both <code>radius_manager</code> and the FreeRADIUS client database chronologically (latest expiry per user). Skips subscribers whose plan &amp; expiration already match in both DBs, and updates only mismatched/missing entries.
          </p>
        </div>

        <CardContainer title="Upload or Audit Default Migration Excel">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Collection Excel (.xlsx) — Optional (defaults to server migration file if empty)</Label>
              <Input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer select-none">
              <input
                type="checkbox"
                checked={syncSkippedRadius}
                onChange={(e) => setSyncSkippedRadius(e.target.checked)}
                className="rounded border-input"
              />
              <span>Force re-push FreeRADIUS even when both DBs already match (not needed during normal audit/sync)</span>
            </label>
            <div className="flex flex-wrap gap-3">
              <Button variant="outline" disabled={loading} onClick={() => runImport(true)}>
                {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Play className="h-4 w-4 mr-2" />}
                Audit Both DBs (Dry Run)
              </Button>
              <Button disabled={loading} onClick={() => runImport(false)}>
                {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                Sync Mismatches to Both DBs
              </Button>
            </div>
          </div>
        </CardContainer>

        {result && (
          <CardContainer title={result.dryRun ? "Two-DB Audit Summary" : "Sync Summary"}>
            {result.radiusInitError && (
              <div className="mb-4 p-3 rounded border border-red-300 bg-red-50 text-red-700 text-xs flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>FreeRADIUS snapshot unavailable: {result.radiusInitError}</span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded border">Excel Rows: <strong>{result.totalRows}</strong></div>
              <div className="p-3 rounded border">Unique Users Matched: <strong>{result.uniqueCustomersMatched}</strong></div>
              <div className="p-3 rounded border text-emerald-700">Skipped (Same Plan &amp; Expiry in Both DBs): <strong>{result.skippedSamePlanAndExpiry}</strong></div>
              <div className="p-3 rounded border text-blue-600">{result.dryRun ? "Needs Sync" : "Processed"}: <strong>{result.imported}</strong></div>
              <div className="p-3 rounded border text-amber-700">Out of Sync (FreeRADIUS Only): <strong>{result.outOfSyncRadiusClientOnly ?? 0}</strong></div>
              <div className="p-3 rounded border text-amber-700">Out of Sync (radius_manager Only): <strong>{result.outOfSyncRadiusManagerOnly ?? 0}</strong></div>
              <div className="p-3 rounded border text-red-700">Out of Sync (Both DBs): <strong>{result.outOfSyncBoth ?? 0}</strong></div>
              <div className="p-3 rounded border text-red-700">Missing in FreeRADIUS: <strong>{result.missingInRadiusClient ?? 0}</strong></div>
              {!result.dryRun && (
                <>
                  <div className="p-3 rounded border text-emerald-600">radius_manager Updated: <strong>{result.radiusManagerUpdated ?? 0}</strong></div>
                  <div className="p-3 rounded border text-emerald-600">FreeRADIUS Synced: <strong>{result.radiusSynced ?? 0}</strong></div>
                  <div className="p-3 rounded border">Orders Created: <strong>{result.ordersCreated ?? 0}</strong></div>
                </>
              )}
              <div className="p-3 rounded border text-muted-foreground">Customer Not Found: <strong>{result.notFoundCustomers}</strong></div>
              <div className="p-3 rounded border text-muted-foreground">Unmatched Package: <strong>{result.unmatchedPackages}</strong></div>
            </div>

            {Array.isArray(result.auditDiscrepancies) && result.auditDiscrepancies.length > 0 && (
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="outline">
                    Discrepancies ({result.auditDiscrepancies.length}{result.auditDiscrepancies.length >= 250 ? "+" : ""})
                  </Badge>
                  <Button variant="outline" size="sm" onClick={downloadAuditJson}>
                    <Download className="h-3.5 w-3.5 mr-1.5" />
                    Download Audit JSON
                  </Button>
                </div>
                <div className="overflow-x-auto border rounded max-h-96">
                  <table className="w-full text-xs">
                    <thead className="bg-muted sticky top-0">
                      <tr>
                        <th className="p-2 text-left">Username</th>
                        <th className="p-2 text-left">Excel Plan / Expiry</th>
                        <th className="p-2 text-left">radius_manager Plan / Expiry</th>
                        <th className="p-2 text-left">FreeRADIUS Plan / Expiry</th>
                        <th className="p-2 text-left">Sync Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.auditDiscrepancies.map((d: any, idx: number) => (
                        <tr key={idx} className="border-t">
                          <td className="p-2 font-mono">{d.username}<div className="text-[10px] text-muted-foreground">{d.customerName}</div></td>
                          <td className="p-2">{d.excelPackage}<div className="text-[10px] font-mono">{d.excelExpiry}</div></td>
                          <td className="p-2">{d.rmPackage || "—"}<div className="text-[10px] font-mono">{d.rmExpiry || "—"}</div></td>
                          <td className="p-2">{d.radiusPackage || "—"}<div className="text-[10px] font-mono">{d.radiusExpiration || "—"}</div></td>
                          <td className="p-2">
                            {!d.rmInSync && <Badge variant="destructive" className="mr-1">RM</Badge>}
                            {d.rcInSync === false && <Badge variant="destructive">RADIUS</Badge>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {Array.isArray(result.errors) && result.errors.length > 0 && (
              <div className="mt-4 space-y-1">
                <Badge variant="destructive">Errors ({result.errors.length})</Badge>
                <pre className="text-xs bg-muted p-3 rounded overflow-x-auto max-h-48">
                  {result.errors.join("\n")}
                </pre>
              </div>
            )}
          </CardContainer>
        )}
      </div>
    </DashboardLayout>
  );
}
