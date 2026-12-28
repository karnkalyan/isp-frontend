"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Activity,
  Building,
  Cable,
  ChevronDown,
  Coins,
  Cpu,
  Crown,
  FileText,
  Globe,
  HelpCircle,
  ListChecks,
  Mail,
  MessageSquare,
  Package,
  Receipt,
  Server,
  Settings,
  Shield,
  UserPlus,
  Users,
} from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { usePlatformCustomization } from "@/contexts/PlatformCustomizationContext"
import { useThemeTemplate } from "@/contexts/ThemeTemplateContext"

type NavSubItem = { title: string; href: string; permission?: string | string[] }
type NavGroup = {
  title: string
  icon: React.ElementType
  href?: string
  permission?: string | string[]
  submenu?: NavSubItem[]
}

const HORIZONTAL_GROUPS: NavGroup[] = [
  {
    title: "Dashboards",
    icon: Activity,
    permission: ["dashboard_overview", "dashboard_main", "dashboard_today", "dashboard_customer", "dashboard_finance"],
    submenu: [
      { title: "Overview", href: "/dashboard/overview", permission: "dashboard_overview" },
      { title: "Main Dashboard", href: "/dashboards/main", permission: "dashboard_main" },
      { title: "Today's Dashboard", href: "/dashboards/today", permission: "dashboard_today" },
      { title: "Customer Dashboard", href: "/dashboards/customer", permission: "dashboard_customer" },
      { title: "Expiring Dashboard", href: "/dashboards/expiring", permission: "dashboard_expiring" },
      { title: "Finance Dashboard", href: "/dashboards/finance", permission: "dashboard_finance" },
      { title: "Billing Dashboard", href: "/dashboards/billing", permission: "dashboard_billing" },
    ],
  },
  {
    title: "Customers",
    icon: Users,
    permission: ["customers_list", "customers_create", "nav_branches_list", "nav_admin_users"],
    submenu: [
      { title: "All Customers", href: "/customers/all", permission: "customers_list" },
      { title: "Add New Customer", href: "/customers/new", permission: "customers_create" },
      { title: "Branches", href: "/branch", permission: "nav_branches_list" },
      { title: "Users", href: "/admin/users", permission: "nav_admin_users" },
      { title: "Roles", href: "/admin/roles", permission: "nav_admin_roles" },
    ],
  },
  {
    title: "CRM & Leads",
    icon: UserPlus,
    permission: ["leads_manage", "nav_leads_create", "communication_sms_campaigns"],
    submenu: [
      { title: "Lead Management", href: "/leads", permission: "leads_manage" },
      { title: "Create Lead", href: "/leads/create", permission: "nav_leads_create" },
      { title: "Follow-up Tracking", href: "/leads/follow-ups", permission: "nav_leads_followups" },
      { title: "SMS Campaign", href: "/sms-campaign", permission: "communication_sms_campaigns" },
    ],
  },
  {
    title: "Network & Fiber",
    icon: Cable,
    permission: ["nav_fiber_olt", "nav_fiber_map", "nav_tr069", "nav_nas_list"],
    submenu: [
      { title: "OLT Management", href: "/fiber/olt", permission: "nav_fiber_olt" },
      { title: "Fiber Map", href: "/fiber/map", permission: "nav_fiber_map" },
      { title: "TR-069 Management", href: "/tr069", permission: "nav_tr069" },
      { title: "NAS Servers", href: "/nas", permission: "nav_nas_list" },
    ],
  },
  {
    title: "Inventory",
    icon: Package,
    permission: ["nav_inventory_assign", "nav_inventory_requisition", "nav_inventory_stock_out", "nav_inventory_stock_receive", "nav_drums_list"],
    submenu: [
      { title: "Assign Inventory", href: "/inventory", permission: "nav_inventory_assign" },
      { title: "Stock Requisition", href: "/inventory/requisitions", permission: ["nav_inventory_requisition", "nav_finance_requests"] },
      { title: "Stock Out", href: "/inventory/stock-out", permission: "nav_inventory_stock_out" },
      { title: "Stock Receive", href: "/inventory/stock-receive", permission: "nav_inventory_stock_receive" },
      { title: "Device Lifecycle", href: "/inventory/lifecycle", permission: "nav_inventory_lifecycle" },
      { title: "Drums", href: "/drums", permission: "nav_drums_list" },
    ],
  },
  {
    title: "Finance",
    icon: Receipt,
    permission: ["nav_finance_invoices", "nav_finance_recharge", "nav_finance_renewal", "nav_finance_company_wallet", "nav_finance_branch_wallet"],
    submenu: [
      { title: "Invoices", href: "/finance/invoices", permission: "nav_finance_invoices" },
      { title: "Recharge", href: "/finance/recharge", permission: "nav_finance_recharge" },
      { title: "Renewal", href: "/finance/renew", permission: "nav_finance_renewal" },
      { title: "Company Wallet", href: "/finance/wallet/company", permission: "nav_finance_company_wallet" },
      { title: "Organization Wallets", href: "/finance/wallet/organizations", permission: "nav_finance_org_wallet" },
      { title: "Branch Transfers", href: "/finance/wallet/branches", permission: "nav_finance_branch_wallet" },
      { title: "Wallet Transactions", href: "/finance/wallet/transactions", permission: "nav_finance_wallet_transactions" },
    ],
  },
  {
    title: "Support & Tasks",
    icon: HelpCircle,
    permission: ["tickets_manage", "tasks_manage", "nav_support_software_forum"],
    submenu: [
      { title: "Support Tickets", href: "/tickets", permission: "tickets_manage" },
      { title: "Create Ticket", href: "/tickets/create", permission: "nav_tickets_create" },
      { title: "Tasks", href: "/tasks", permission: "tasks_manage" },
      { title: "Software Support Forum", href: "/support/software-forum", permission: "nav_support_software_forum" },
    ],
  },
  {
    title: "Services & Reports",
    icon: Globe,
    permission: ["nav_services_catalog", "nav_reports_general", "nav_reports_invoices", "nav_settings_system"],
    submenu: [
      { title: "Service Catalog", href: "/services", permission: "nav_services_catalog" },
      { title: "Accounting Service", href: "/accounting", permission: ["nav_services_accounting", "nav_services_nepurix", "nav_services_tshul"] },
      { title: "General Reports", href: "/reports", permission: "nav_reports_general" },
      { title: "Billing Invoices Report", href: "/reports/invoices", permission: "nav_reports_invoices" },
      { title: "Collection Report", href: "/reports/collection", permission: "nav_reports_collection" },
      { title: "System Settings", href: "/master-settings", permission: "nav_settings_system" },
      { title: "Package Settings", href: "/dashboard/settings", permission: "nav_settings_package" },
    ],
  },
]

export function HorizontalNavBar() {
  const pathname = usePathname()
  const { user, hasPermission, isPlatformSuperAdmin } = useAuth()
  const { isSubmenuHidden, getSubmenuLabel } = usePlatformCustomization()
  const { effectiveSidebarTone } = useThemeTemplate()
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  const groups = useMemo(() => {
    if (!user) return []
    const canAccess = (perm?: string | string[]) => {
      if (!perm) return true
      return Array.isArray(perm) ? perm.some((p) => hasPermission(p)) : hasPermission(perm)
    }

    const filtered = HORIZONTAL_GROUPS.map((g) => {
      const subs = (g.submenu || [])
        .filter((s) => (isPlatformSuperAdmin || !isSubmenuHidden(s.href)) && canAccess(s.permission))
        .map((s) => ({ ...s, title: getSubmenuLabel(s.href, s.title) }))
      if (subs.length === 0) return null
      return { ...g, submenu: subs }
    }).filter((x): x is NavGroup & { submenu: NavSubItem[] } => x !== null)

    if (isPlatformSuperAdmin) {
      filtered.push({
        title: "Software Team",
        icon: Crown,
        submenu: [
          { title: "Support Dashboard", href: "/super-admin/software-support" },
          { title: "Platform Setup", href: "/super-admin/customization" },
          { title: "Dynamic Report Builder", href: "/super-admin/dynamic-reports" },
          { title: "Dynamic Custom Reports", href: "/reports/custom" },
          { title: "Support Email Setup", href: "/super-admin/software-email" },
          { title: "Secure Settings", href: "/secure-settings" },
        ],
      })
    }

    return filtered
  }, [user, hasPermission, isPlatformSuperAdmin, isSubmenuHidden, getSubmenuLabel])

  const isDarkBar = effectiveSidebarTone === "dark" || effectiveSidebarTone === "brand"

  return (
    <nav
      aria-label="Horizontal navigation"
      className={`hidden md:flex items-center gap-1 px-4 h-11 border-b z-30 shrink-0 ${
        isDarkBar
          ? "bg-[#2a3042] text-slate-200 border-white/10"
          : "bg-card text-foreground border-border"
      }`}
    >
      {groups.map((group) => {
        const Icon = group.icon
        const isGroupActive = group.submenu.some((s) => pathname === s.href || pathname.startsWith(`${s.href}/`))
        const isOpen = openMenu === group.title

        return (
          <div
            key={group.title}
            className="relative"
            onMouseEnter={() => setOpenMenu(group.title)}
            onMouseLeave={() => setOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => setOpenMenu(isOpen ? null : group.title)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isGroupActive
                  ? isDarkBar
                    ? "bg-white/15 text-white"
                    : "bg-primary/10 text-primary"
                  : isDarkBar
                    ? "text-slate-200 hover:bg-white/10 hover:text-white"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{group.title}</span>
              <ChevronDown className="h-3 w-3 opacity-70" />
            </button>

            {isOpen && (
              <div className="absolute left-0 top-full pt-1 z-50 min-w-[210px]">
                <div className="rounded-lg border border-border bg-popover text-popover-foreground shadow-lg py-1.5">
                  {group.submenu.map((sub) => {
                    const active = pathname === sub.href
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setOpenMenu(null)}
                        className={`block px-3.5 py-2 text-xs transition-colors ${
                          active
                            ? "bg-primary/10 text-primary font-semibold"
                            : "hover:bg-muted text-popover-foreground"
                        }`}
                      >
                        {sub.title}
                      </Link>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
}
