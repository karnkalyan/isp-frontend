"use client"

import React, { useState, useEffect, useCallback } from "react"
import { DashboardLayout } from "@/components/layout/dashboard-layout"
import { PageHeader } from "@/components/ui/page-header"
import { CardContainer } from "@/components/ui/card-container"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { apiRequest } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import {
  PlatformCustomizationConfig,
  usePlatformCustomization,
} from "@/contexts/PlatformCustomizationContext"
import { toast } from "react-hot-toast"
import {
  Crown,
  Eye,
  EyeOff,
  FileText,
  Layers,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Server,
  ShieldAlert,
  Trash2,
} from "lucide-react"

type ServiceRecord = {
  id: number
  code: string
  name: string
  category: string
  isActive: boolean
}

type IspRecord = {
  id: number
  companyName: string
  masterEmail: string
}

const SIDEBAR_MENUS_CATALOG: {
  title: string
  category: string
  submenus?: { title: string; href: string }[]
}[] = [
  {
    title: "Dashboards",
    category: "Main",
    submenus: [
      { title: "Overview", href: "/dashboard/overview" },
      { title: "Real-Time Monitoring", href: "/dashboard/real-time" },
      { title: "Main Dashboard", href: "/dashboards/main" },
      { title: "Today's Dashboard", href: "/dashboards/today" },
      { title: "Customer Dashboard", href: "/dashboards/customer" },
      { title: "Expiring Dashboard", href: "/dashboards/expiring" },
      { title: "Finance Dashboard", href: "/dashboards/finance" },
      { title: "NAS Dashboard", href: "/dashboards/nas" },
      { title: "System Information", href: "/dashboards/system-information" },
      { title: "Ticket Dashboard", href: "/dashboards/tickets" },
      { title: "Task Dashboard", href: "/dashboards/tasks" },
      { title: "Billing Dashboard", href: "/dashboards/billing" },
    ],
  },
  {
    title: "Administrative Management",
    category: "Management",
    submenus: [
      { title: "Users", href: "/admin/users" },
      { title: "Roles & Permissions", href: "/admin/roles" },
      { title: "System Logs", href: "/admin/audit-log" },
    ],
  },
  {
    title: "Branches & Organization",
    category: "Management",
    submenus: [
      { title: "Branches", href: "/branch" },
      { title: "Departments", href: "/department" },
      { title: "Memberships", href: "/membership" },
    ],
  },
  {
    title: "Customers",
    category: "Management",
    submenus: [
      { title: "All Customers", href: "/customers" },
      { title: "Add New Customer", href: "/customers/new" },
      { title: "Customer Requisitions", href: "/finance/requests" },
    ],
  },
  {
    title: "Sales & Marketing",
    category: "Sales & Marketing",
    submenus: [
      { title: "Leads Management", href: "/leads" },
      { title: "Existing ISP Providers", href: "/existing-isp" },
      { title: "SMS Campaigns", href: "/sms-campaign" },
    ],
  },
  {
    title: "Network Infrastructure",
    category: "Network",
    submenus: [
      { title: "OLT Management", href: "/fiber/olt" },
      { title: "ONT & Provisioning", href: "/fiber/ont" },
      { title: "GIS Fiber Map", href: "/fiber/map" },
      { title: "NAS Management", href: "/nas" },
      { title: "TR-069 / ACS", href: "/tr069" },
      { title: "RADIUS Pools", href: "/settings/radius-pools" },
    ],
  },
  {
    title: "Inventory Management",
    category: "Resources",
    submenus: [
      { title: "Inventory Items", href: "/inventory" },
      { title: "Stock Requisition", href: "/inventory/requisitions" },
      { title: "Stock Out / Issue", href: "/inventory/stock-out" },
      { title: "Stock Receive", href: "/inventory/stock-receive" },
      { title: "Item Usage Records", href: "/inventory/usage" },
      { title: "Device Lifecycle", href: "/inventory/lifecycle" },
      { title: "Bulk Inventory", href: "/inventory/bulk" },
      { title: "Cable Drums", href: "/drums" },
    ],
  },
  {
    title: "3rd Party Services",
    category: "Services",
    submenus: [
      { title: "Service Catalog", href: "/services" },
      { title: "Service Settings", href: "/services/settings" },
      { title: "Add Service", href: "/services/add" },
      { title: "NetTV Service", href: "/nettv" },
      { title: "Accounting Service", href: "/accounting" },
      { title: "Radius Service", href: "/radius" },
      { title: "eSewa Transactions", href: "/services/esewa" },
      { title: "NEPALPAY QR Transactions", href: "/services/nepalpay" },
      { title: "Aakash SMS Setup", href: "/services/aakashsms" },
      { title: "VoIP / PBX Service", href: "/voip" },
    ],
  },
  {
    title: "Billing",
    category: "Finance",
    submenus: [
      { title: "Invoices", href: "/finance/invoices" },
      { title: "Billing Invoices Report", href: "/reports/invoices" },
      { title: "Invoice Ranges", href: "/finance/invoice-ranges" },
      { title: "Recharge", href: "/finance/recharge" },
      { title: "Renewal", href: "/finance/renew" },
    ],
  },
  {
    title: "Wallet & Transfers",
    category: "Finance",
    submenus: [
      { title: "Company Wallet", href: "/finance/wallet/company" },
      { title: "Organization Wallets", href: "/finance/wallet/organizations" },
      { title: "Branch Transfers", href: "/finance/wallet/branches" },
      { title: "Wallet Transactions", href: "/finance/wallet/transactions" },
    ],
  },
  {
    title: "Task Management",
    category: "Operations",
    submenus: [{ title: "Tasks", href: "/tasks" }],
  },
  {
    title: "Support Tickets",
    category: "Support",
    submenus: [
      { title: "Support Tickets", href: "/tickets" },
      { title: "Create Ticket", href: "/tickets/create" },
      { title: "Software Support Forum", href: "/support/software-forum" },
    ],
  },
  {
    title: "Settings",
    category: "System",
    submenus: [
      { title: "System Settings", href: "/master-settings" },
      { title: "SMS & Email Events", href: "/settings/notification-events" },
      { title: "Package Settings", href: "/dashboard/settings" },
      { title: "Data Import Hub", href: "/import" },
      { title: "Temp Collection Import", href: "/import/temp-collection" },
    ],
  },
  {
    title: "Reports",
    category: "System",
    submenus: [
      { title: "Billing Invoices Report", href: "/reports/invoices" },
      { title: "Collection & Recharge Report", href: "/reports/collection" },
      { title: "General Reports", href: "/reports" },
    ],
  },
  { title: "Audit Logs", category: "System" },
  {
    title: "Communications",
    category: "System",
    submenus: [
      { title: "Messaging", href: "/messages" },
      { title: "Webmail", href: "/mail" },
      { title: "Mail & SMS Templates", href: "/mail/templates" },
      { title: "Notifications", href: "/notifications" },
      { title: "Notices", href: "/notices" },
      { title: "Push Notifications", href: "/notifications/push" },
    ],
  },
]

const REPORT_TYPES_CATALOG = [
  { key: "invoices", label: "Billing Invoices Report" },
  { key: "collections", label: "Collection & Recharge Report" },
  { key: "leads", label: "Leads Report" },
  { key: "customers", label: "Customers Report" },
  { key: "tasks", label: "Tasks & Work Orders Report" },
  { key: "tickets", label: "Support Tickets Report" },
  { key: "inventory", label: "Bulk Stock Inventory" },
  { key: "drums", label: "Cable Drums Inventory" },
  { key: "users", label: "Productivity & User Performance" },
  { key: "user-activity", label: "User Activity Logs Report" },
  { key: "full-settlements", label: "100% First-Invoice Settlement Report" },
  { key: "wallet-transactions", label: "Wallet Transactions & Ledger Report" },
  { key: "branches", label: "Branch Performance Statistics" },
  { key: "yeastar-logs", label: "Yeastar PBX Sync Logs" },
  { key: "asterisk-logs", label: "Asterisk VoIP Call Logs" },
  { key: "sms-logs", label: "All SMS Delivery Logs" },
  { key: "external-payments", label: "External Payments Report" },
]

export default function PlatformCustomizationPage() {
  const { isPlatformSuperAdmin, loading: authLoading } = useAuth()
  const { refreshCustomization } = usePlatformCustomization()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedIspId, setSelectedIspId] = useState<string>("")
  const [isps, setIsps] = useState<IspRecord[]>([])
  const [services, setServices] = useState<ServiceRecord[]>([])

  const [config, setConfig] = useState<PlatformCustomizationConfig>({
    serviceNameOverride: null,
    hiddenMenus: [],
    hiddenSubmenus: [],
    hiddenPages: [],
    renamedMenus: {},
    renamedSubmenus: {},
    pageContentOverrides: {},
    serviceLabels: {},
    permittedPageItems: {},
  })

  const [newPagePath, setNewPagePath] = useState("")
  const [overrideRoute, setOverrideRoute] = useState("/reports")

  const loadConfig = useCallback(async (ispIdOverride?: string) => {
    setLoading(true)
    try {
      const qs = ispIdOverride ? `?ispId=${ispIdOverride}` : ""
      const res = await apiRequest<{
        success: boolean
        data: {
          ispId: number
          config: PlatformCustomizationConfig
          services: ServiceRecord[]
          isps: IspRecord[]
        }
      }>(`/platform-customization${qs}`)

      if (res?.data) {
        setSelectedIspId(String(res.data.ispId))
        setConfig({
          serviceNameOverride: res.data.config.serviceNameOverride || null,
          hiddenMenus: res.data.config.hiddenMenus || [],
          hiddenSubmenus: res.data.config.hiddenSubmenus || [],
          hiddenPages: res.data.config.hiddenPages || [],
          renamedMenus: res.data.config.renamedMenus || {},
          renamedSubmenus: res.data.config.renamedSubmenus || {},
          pageContentOverrides: res.data.config.pageContentOverrides || {},
          serviceLabels: res.data.config.serviceLabels || {},
          permittedPageItems: res.data.config.permittedPageItems || {},
        })
        setServices(res.data.services || [])
        setIsps(res.data.isps || [])
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load Platform Setup")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!authLoading && isPlatformSuperAdmin) {
      loadConfig()
    } else if (!authLoading) {
      setLoading(false)
    }
  }, [authLoading, isPlatformSuperAdmin, loadConfig])

  const handleSave = async () => {
    setSaving(true)
    try {
      await apiRequest("/platform-customization", {
        method: "PUT",
        body: JSON.stringify({
          ispId: Number(selectedIspId),
          serviceNameOverride: config.serviceNameOverride,
          config,
        }),
      })
      toast.success("Platform Setup saved. All menus, pages, service names, and permitted items updated.")
      await refreshCustomization()
      window.dispatchEvent(new Event("platform-customization-updated"))
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Platform Setup")
    } finally {
      setSaving(false)
    }
  }

  const toggleArrayValue = (key: "hiddenMenus" | "hiddenSubmenus" | "hiddenPages", val: string) => {
    setConfig((prev) => {
      const list = prev[key] || []
      const exists = list.includes(val)
      return {
        ...prev,
        [key]: exists ? list.filter((item) => item !== val) : [...list, val],
      }
    })
  }

  const toggleReportType = (reportKey: string) => {
    setConfig((prev) => {
      const current = prev.permittedPageItems?.reports
      const activeList =
        Array.isArray(current) && current.length > 0
          ? current
          : REPORT_TYPES_CATALOG.map((r) => r.key)
      const next = activeList.includes(reportKey)
        ? activeList.filter((k) => k !== reportKey)
        : [...activeList, reportKey]
      return {
        ...prev,
        permittedPageItems: {
          ...prev.permittedPageItems,
          reports: next,
        },
      }
    })
  }

  if (authLoading || loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center py-20">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Loading Platform Setup...</span>
        </div>
      </DashboardLayout>
    )
  }

  if (!isPlatformSuperAdmin) {
    return (
      <DashboardLayout>
        <CardContainer className="mx-auto mt-10 max-w-lg p-8 text-center">
          <ShieldAlert className="mx-auto mb-3 h-10 w-10 text-destructive" />
          <h2 className="text-lg font-semibold">Access Restricted</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Platform Setup is hidden and exclusively available to the Software Team Super Admin account.
          </p>
        </CardContainer>
      </DashboardLayout>
    )
  }

  const permittedReports = config.permittedPageItems?.reports
  const allReportsPermitted = !Array.isArray(permittedReports) || permittedReports.length === 0
  const currentOverride = config.pageContentOverrides?.[overrideRoute] || {}

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Platform Setup (Software Team)"
          description="Modify global service names, customize or rename menus & submenus, hide pages/URLs, override page contents, and control permitted report types."
          actions={[
            {
              label: saving ? "Saving..." : "Save All Changes",
              onClick: handleSave,
              icon: saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />,
            },
          ]}
        />

        {/* ISP Selector */}
        <CardContainer className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-amber-500" />
              <div>
                <div className="text-sm font-semibold">Target ISP Configuration</div>
                <div className="text-xs text-muted-foreground">
                  Changes apply immediately to all admins and staff in the selected ISP (Software Team Super Admin always retains full access).
                </div>
              </div>
            </div>
            {isps.length > 0 && (
              <Select
                value={selectedIspId}
                onValueChange={(val) => {
                  setSelectedIspId(val)
                  loadConfig(val)
                }}
              >
                <SelectTrigger className="w-[260px]">
                  <SelectValue placeholder="Select ISP" />
                </SelectTrigger>
                <SelectContent>
                  {isps.map((isp) => (
                    <SelectItem key={isp.id} value={String(isp.id)}>
                      {isp.companyName} (#{isp.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </CardContainer>

        <Tabs defaultValue="services" className="space-y-4">
          <TabsList className="flex flex-wrap h-auto gap-1">
            <TabsTrigger value="services" className="gap-1.5">
              <Server className="h-4 w-4" /> Service Names &amp; Branding
            </TabsTrigger>
            <TabsTrigger value="menus" className="gap-1.5">
              <Layers className="h-4 w-4" /> Menus &amp; Submenus
            </TabsTrigger>
            <TabsTrigger value="pages" className="gap-1.5">
              <EyeOff className="h-4 w-4" /> Pages &amp; Content Overrides
            </TabsTrigger>
            <TabsTrigger value="permitted" className="gap-1.5">
              <FileText className="h-4 w-4" /> Permitted Page Details (Reports)
            </TabsTrigger>
          </TabsList>

          {/* 1. SERVICE NAMES & BRANDING */}
          <TabsContent value="services" className="space-y-4">
            <CardContainer className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">Platform / Service Display Name</h3>
                <p className="text-xs text-muted-foreground">
                  Override the primary application/service name shown in the sidebar header and browser title.
                </p>
              </div>
              <div className="max-w-md space-y-1.5">
                <Label htmlFor="service-name-override">Custom Platform / Service Name</Label>
                <Input
                  id="service-name-override"
                  value={config.serviceNameOverride || ""}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, serviceNameOverride: e.target.value || null }))
                  }
                  placeholder="Leave blank to use default ISP Company Name"
                />
              </div>
            </CardContainer>

            <CardContainer className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">3rd-Party &amp; Catalog Service Names</h3>
                <p className="text-xs text-muted-foreground">
                  Rename any integrated service label across Service Catalog, Status Dashboard, and Menus.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {services.map((svc) => (
                  <div key={svc.id} className="rounded-lg border p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs text-muted-foreground">{svc.code}</span>
                      <Badge variant="outline" className="text-[10px]">{svc.category}</Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">Default: {svc.name}</div>
                    <Input
                      value={config.serviceLabels?.[svc.code] || ""}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          serviceLabels: { ...prev.serviceLabels, [svc.code]: e.target.value },
                        }))
                      }
                      placeholder={svc.name}
                    />
                  </div>
                ))}
              </div>
            </CardContainer>
          </TabsContent>

          {/* 2. MENUS & SUBMENUS */}
          <TabsContent value="menus" className="space-y-4">
            <CardContainer className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">Sidebar Menus &amp; Submenus</h3>
                <p className="text-xs text-muted-foreground">
                  Hide menus/submenus completely from Admin &amp; Staff users, or customize their display titles.
                </p>
              </div>

              <div className="space-y-4">
                {SIDEBAR_MENUS_CATALOG.map((menu) => {
                  const isHidden = config.hiddenMenus.includes(menu.title)
                  return (
                    <div key={menu.title} className="rounded-lg border p-4 space-y-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                          <Switch
                            checked={!isHidden}
                            onCheckedChange={() => toggleArrayValue("hiddenMenus", menu.title)}
                          />
                          <div>
                            <div className="font-semibold text-sm flex items-center gap-2">
                              {menu.title}
                              <Badge variant="outline" className="text-[10px]">{menu.category}</Badge>
                              {isHidden && <Badge variant="destructive" className="text-[10px]">Hidden</Badge>}
                            </div>
                          </div>
                        </div>

                        <Input
                          className="sm:w-72"
                          value={config.renamedMenus?.[menu.title] || ""}
                          onChange={(e) =>
                            setConfig((prev) => ({
                              ...prev,
                              renamedMenus: { ...prev.renamedMenus, [menu.title]: e.target.value },
                            }))
                          }
                          placeholder={`Rename "${menu.title}"`}
                        />
                      </div>

                      {menu.submenus && menu.submenus.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 border-t pt-3 md:grid-cols-2">
                          {menu.submenus.map((sub) => {
                            const subHidden = config.hiddenSubmenus.includes(sub.href) || config.hiddenPages.includes(sub.href)
                            return (
                              <div key={sub.href} className="flex items-center gap-2 rounded-md border bg-muted/15 px-3 py-2">
                                <Switch
                                  checked={!subHidden}
                                  onCheckedChange={() => toggleArrayValue("hiddenSubmenus", sub.href)}
                                />
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="truncate text-xs font-mono text-muted-foreground">{sub.href}</div>
                                  <Input
                                    className="h-8 text-xs"
                                    value={config.renamedSubmenus?.[sub.href] || ""}
                                    onChange={(e) =>
                                      setConfig((prev) => ({
                                        ...prev,
                                        renamedSubmenus: {
                                          ...prev.renamedSubmenus,
                                          [sub.href]: e.target.value,
                                        },
                                      }))
                                    }
                                    placeholder={sub.title}
                                  />
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContainer>
          </TabsContent>

          {/* 3. HIDDEN PAGES & CONTENT OVERRIDES */}
          <TabsContent value="pages" className="space-y-4">
            <CardContainer className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">Block / Hide Specific Pages (URL Route Guard)</h3>
                <p className="text-xs text-muted-foreground">
                  Hidden pages are removed from navigation AND blocked if anyone opens their URL directly (e.g. `/reports` removes the Report page entirely).
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {[
                  "/reports",
                  "/reports/invoices",
                  "/reports/collection",
                  "/services",
                  "/accounting",
                  "/finance/invoices",
                  "/inventory/lifecycle",
                  "/admin/audit-log",
                ].map((quickPath) => {
                  const active = config.hiddenPages.includes(quickPath)
                  return (
                    <Button
                      key={quickPath}
                      type="button"
                      size="sm"
                      variant={active ? "destructive" : "outline"}
                      onClick={() => toggleArrayValue("hiddenPages", quickPath)}
                    >
                      {active ? <EyeOff className="mr-1.5 h-3.5 w-3.5" /> : <Eye className="mr-1.5 h-3.5 w-3.5" />}
                      {quickPath}
                    </Button>
                  )
                })}
              </div>

              <div className="flex gap-2 max-w-md pt-2">
                <Input
                  value={newPagePath}
                  onChange={(e) => setNewPagePath(e.target.value)}
                  placeholder="/custom/route/to-hide"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const clean = newPagePath.trim()
                    if (!clean.startsWith("/")) {
                      toast.error("Path must start with /")
                      return
                    }
                    if (!config.hiddenPages.includes(clean)) {
                      toggleArrayValue("hiddenPages", clean)
                    }
                    setNewPagePath("")
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" /> Add Hidden Route
                </Button>
              </div>

              {config.hiddenPages.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {config.hiddenPages.map((p) => (
                    <Badge key={p} variant="destructive" className="gap-1.5 px-2.5 py-1">
                      {p}
                      <button type="button" onClick={() => toggleArrayValue("hiddenPages", p)}>
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContainer>

            <CardContainer className="p-5 space-y-4">
              <div>
                <h3 className="text-base font-semibold">Edit Page Content / Header Override</h3>
                <p className="text-xs text-muted-foreground">
                  Modify the page title, subtitle/description, or display a custom notice banner for any route.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Target Route Path</Label>
                  <Input
                    value={overrideRoute}
                    onChange={(e) => setOverrideRoute(e.target.value)}
                    placeholder="/reports"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Custom Page Title</Label>
                  <Input
                    value={currentOverride.title || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        pageContentOverrides: {
                          ...prev.pageContentOverrides,
                          [overrideRoute]: { ...currentOverride, title: e.target.value },
                        },
                      }))
                    }
                    placeholder="Override heading"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>Custom Page Description</Label>
                  <Input
                    value={currentOverride.description || ""}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        pageContentOverrides: {
                          ...prev.pageContentOverrides,
                          [overrideRoute]: { ...currentOverride, description: e.target.value },
                        },
                      }))
                    }
                    placeholder="Override page subtitle/description"
                  />
                </div>
              </div>
            </CardContainer>
          </TabsContent>

          {/* 4. PERMITTED PAGE ITEMS (REPORTS) */}
          <TabsContent value="permitted" className="space-y-4">
            <CardContainer className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold">Permitted Report Types Inside Report Page</h3>
                  <p className="text-xs text-muted-foreground">
                    Restrict which report types appear and can be downloaded inside `/reports` (enforced on both UI and Backend API).
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setConfig((prev) => ({
                      ...prev,
                      permittedPageItems: { ...prev.permittedPageItems, reports: [] },
                    }))
                  }
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset (Allow All)
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {REPORT_TYPES_CATALOG.map((rep) => {
                  const enabled = allReportsPermitted || (permittedReports || []).includes(rep.key)
                  return (
                    <div key={rep.key} className="flex items-center justify-between rounded-lg border px-3 py-2.5">
                      <div className="min-w-0 pr-2">
                        <div className="truncate text-sm font-medium">{rep.label}</div>
                        <div className="font-mono text-[11px] text-muted-foreground">{rep.key}</div>
                      </div>
                      <Switch checked={enabled} onCheckedChange={() => toggleReportType(rep.key)} />
                    </div>
                  )
                })}
              </div>
            </CardContainer>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  )
}
