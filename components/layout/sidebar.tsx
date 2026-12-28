"use client"

import type React from "react"

import { useState, useEffect, useRef, useMemo } from "react"
import {
  HelpCircle,
  Settings,
  Users,
  ChevronLeft,
  FileText,
  Phone,
  Package,
  Router,
  CreditCard,
  ChevronDown,
  ChevronRight,
  ListChecks,
  Shield,
  Activity,
  Cpu,
  MessageSquare,
  Server,
  Cable,
  Receipt,
  Coins,
  Crown,
  UserPlus,
  Building,
  RefreshCw,
  Globe,
  Mail,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { usePathname } from "next/navigation"
import Link from "next/link"
import { TooltipProvider } from "@/components/ui/tooltip"
import { apiRequest, buildApiAssetUrl } from "@/lib/api"
import { useAuth } from "@/contexts/AuthContext"
import { usePlatformCustomization } from "@/contexts/PlatformCustomizationContext"
import { useThemeTemplate } from "@/contexts/ThemeTemplateContext"

interface SidebarProps {
  open: boolean
  setOpen: (open: boolean) => void
}

type MenuItem = {
  title: string
  icon: React.ElementType
  href?: string
  submenu?: { title: string; href: string; permission?: string | string[] }[]
  highlight?: boolean
  exactMatch?: boolean
  permission?: string | string[]
}

type MenuCategory = {
  category: string
  items: MenuItem[]
}

type SidebarBranding = {
  sidebarLogoExpandedLightUrl?: string | null
  sidebarLogoExpandedDarkUrl?: string | null
  sidebarLogoCollapsedLightUrl?: string | null
  sidebarLogoCollapsedDarkUrl?: string | null
}

type ActiveIspResponse = {
  companyName?: string
  name?: string
  logoUrl?: string | null
  sidebarBranding?: SidebarBranding
  data?: {
    companyName?: string
    name?: string
    logoUrl?: string | null
    sidebarBranding?: SidebarBranding
  }
  isp?: {
    companyName?: string
    name?: string
    logoUrl?: string | null
    sidebarBranding?: SidebarBranding
  }
}


// Organize menu items into categories
const menuCategories: MenuCategory[] = [
  {
    category: "Main",
    items: [
      {
        title: "Dashboards",
        icon: Activity,
        permission: ["dashboard_overview", "dashboard_realtime", "dashboard_main", "dashboard_today", "dashboard_customer", "dashboard_expiring", "dashboard_finance", "dashboard_nas", "dashboard_system_info", "dashboard_tickets", "dashboard_tasks", "dashboard_billing"],
        submenu: [
          { title: "Overview", href: "/dashboard/overview", permission: "dashboard_overview" },
          { title: "Real-Time Monitoring", href: "/dashboard/real-time", permission: "dashboard_realtime" },
          { title: "Main Dashboard", href: "/dashboards/main", permission: "dashboard_main" },
          { title: "Today's Dashboard", href: "/dashboards/today", permission: "dashboard_today" },
          { title: "Customer Dashboard", href: "/dashboards/customer", permission: "dashboard_customer" },
          { title: "Expiring Dashboard", href: "/dashboards/expiring", permission: "dashboard_expiring" },
          { title: "Finance Dashboard", href: "/dashboards/finance", permission: "dashboard_finance" },
          { title: "NAS Dashboard", href: "/dashboards/nas", permission: "dashboard_nas" },
          { title: "System Information", href: "/dashboards/system-information", permission: "dashboard_system_info" },
          { title: "Ticket Dashboard", href: "/dashboards/tickets", permission: "dashboard_tickets" },
          { title: "Task Dashboard", href: "/dashboards/tasks", permission: "dashboard_tasks" },
          { title: "Billing Dashboard", href: "/dashboards/billing", permission: "dashboard_billing" },
        ],
      },
    ],
  },
  {
    category: "Management",
    items: [
      {
        title: "Administrative Management",
        icon: Shield,
        permission: ["nav_admin_users", "nav_admin_roles", "nav_admin_audit_logs"],
        submenu: [
          { title: "Users", href: "/admin/users", permission: "nav_admin_users" },
          { title: "Roles", href: "/admin/roles", permission: "nav_admin_roles" },
          { title: "Audit Logs", href: "/admin/audit-log", permission: "nav_admin_audit_logs" },
        ],
      },
      {
        title: "Customer Management",
        icon: Users,
        permission: ["customers_list", "customers_create", "nav_customers_import"],
        submenu: [
          { title: "All Customers", href: "/customers/all", permission: "customers_list" },
          { title: "Add New Customer", href: "/customers/new", permission: "customers_create" },
          { title: "Import Customers", href: "/import?type=customers", permission: "nav_customers_import" },
        ],
      },
      {
        title: "Branch Management",
        icon: Building,
        permission: ["nav_branches_list", "nav_branches_import"],
        submenu: [
          { title: "Branches", href: "/branch", permission: "nav_branches_list" },
          { title: "Import Branches", href: "/import?type=branches", permission: "nav_branches_import" },
        ],
      },
      {
        title: "Department Management",
        icon: Building,
        permission: "nav_departments_list",
        submenu: [
          { title: "Departments", href: "/department", permission: "nav_departments_list" },
        ],
      },
      {
        title: "Membership Management",
        icon: Crown,
        permission: "nav_membership_list",
        submenu: [
          { title: "Membership", href: "/membership", permission: "nav_membership_list" },
        ],
      },
    ],
  },
  {
    category: "Customer Portal",
    items: [
      {
        title: "Customer Dashboard",
        icon: Activity,
        href: "/customer/dashboard",
        permission: "dashboard_view",
        exactMatch: true,
      },
      {
        title: "Router",
        icon: Router,
        href: "/customer/router",
        permission: "dashboard_view",
        exactMatch: true,
      },
      {
        title: "Contact Details",
        icon: Phone,
        href: "/customer/contact",
        permission: "dashboard_view",
        exactMatch: true,
      },
      {
        title: "Chat",
        icon: MessageSquare,
        href: "/messages",
        permission: "dashboard_view",
        exactMatch: true,
      },
      {
        title: "Support Tickets",
        icon: HelpCircle,
        href: "/customer/support",
        permission: "dashboard_view",
        exactMatch: true,
      },
      {
        title: "Billing & Invoices",
        icon: CreditCard,
        href: "/customer/billing",
        permission: "dashboard_view",
        exactMatch: true,
      },
    ],
  },
  {
    category: "Sales & Marketing",
    items: [
      {
        title: "Lead Management (CRM)",
        icon: UserPlus,
        permission: ["nav_leads_create", "leads_manage", "nav_leads_qualified", "nav_leads_unqualified", "nav_leads_converted", "nav_leads_followups", "nav_leads_import", "nav_leads_reports"],
        submenu: [
          { title: "Create Lead", href: "/leads/create", permission: "nav_leads_create" },
          { title: "Lead Management", href: "/leads", permission: "leads_manage" },
          { title: "Qualified", href: "/leads/qualified", permission: "nav_leads_qualified" },
          { title: "Unqualified", href: "/leads/unqualified", permission: "nav_leads_unqualified" },
          { title: "Converted", href: "/leads/converted", permission: "nav_leads_converted" },
          { title: "Follow-up Tracking", href: "/leads/follow-ups", permission: "nav_leads_followups" },
          { title: "Import Leads", href: "/import?type=leads", permission: "nav_leads_import" },
          { title: "Lead Reports", href: "/leads/reports", permission: "nav_leads_reports" },
        ],
      },
      {
        title: "Existing ISP Migration",
        icon: RefreshCw,
        permission: "nav_existing_isp",
        submenu: [
          { title: "Existing ISP Data", href: "/existing-isp", permission: "nav_existing_isp" },
        ],
      },
      {
        title: "SMS Campaign",
        icon: MessageSquare,
        permission: "communication_sms_campaigns",
        href: "/sms-campaign",
      },
    ],
  },
  {
    category: "Network Infrastructure",
    items: [
      {
        title: "TR-069 ACS",
        icon: Cpu,
        permission: "nav_tr069",
        submenu: [
          { title: "TR-069 Management", href: "/tr069", permission: "nav_tr069" },
        ],
      },
      {
        title: "NAS Management",
        icon: Server,
        permission: ["nav_nas_list", "nav_nas_create"],
        submenu: [
          { title: "NAS Servers", href: "/nas", permission: "nav_nas_list" },
          { title: "Add NAS", href: "/nas/new", permission: "nav_nas_create" },
        ],
      },
      {
        title: "Disconnect Sessions",
        icon: Server,
        href: "/radius/disconnect",
        permission: "nav_disconnect_sessions",
      },
    ],
  },
  {
    category: "Access Networks",
    items: [
      {
        title: "Fiber Management",
        icon: Cable,
        permission: ["nav_fiber_networks", "nav_fiber_map", "nav_fiber_service", "nav_fiber_olt", "nav_fiber_splitters"],
        submenu: [
          { title: "Fiber Networks", href: "/fiber/networks", permission: "nav_fiber_networks" },
          { title: "Fiber Map", href: "/fiber/map", permission: "nav_fiber_map" },
          { title: "Fiber Service", href: "/fiber/service", permission: "nav_fiber_service" },
          { title: "OLT Management", href: "/fiber/olt", permission: "nav_fiber_olt" },
          { title: "Get Splitters", href: "/fiber/splitters/nearby", permission: "nav_fiber_splitters" },
        ],
      },
      {
        title: "Inventory Management",
        icon: Package,
        permission: ["nav_inventory_assign", "nav_inventory_add", "nav_inventory_bulk", "nav_inventory_import", "nav_inventory_requisition", "nav_inventory_stock_out", "nav_inventory_stock_receive", "nav_inventory_lifecycle", "nav_inventory_vendors", "inventory_assigned", "nav_finance_requests"],
        submenu: [
          { title: "Assign Inventory", href: "/inventory", permission: "nav_inventory_assign" },
          { title: "Add Inventory", href: "/inventory/add", permission: "nav_inventory_add" },
          { title: "Bulk Inventory", href: "/inventory/bulk", permission: "nav_inventory_bulk" },
          { title: "Import Inventory", href: "/inventory/import", permission: "nav_inventory_import" },
          { title: "Stock Requisition", href: "/inventory/requisitions", permission: ["nav_inventory_requisition", "nav_finance_requests"] },
          { title: "Stock Out", href: "/inventory/stock-out", permission: "nav_inventory_stock_out" },
          { title: "Stock Receive", href: "/inventory/stock-receive", permission: "nav_inventory_stock_receive" },
          { title: "Device Lifecycle", href: "/inventory/lifecycle", permission: "nav_inventory_lifecycle" },
          { title: "Vendor", href: "/vendors", permission: "nav_inventory_vendors" },
        ],
      },
      {
        title: "Drum Management",
        icon: Cable,
        permission: ["nav_drums_list", "nav_drums_assignments"],
        submenu: [
          { title: "Drums", href: "/drums", permission: "nav_drums_list" },
          { title: "Drum Assignments", href: "/drums/assignments", permission: "nav_drums_assignments" },
        ],
      },
    ],
  },
  {
    category: "Services",
    items: [
      {
        title: "3rd Party Services",
        icon: ListChecks,
        permission: [
          "nav_services_catalog",
          "nav_services_settings",
          "nav_services_add",
          "nav_services_nettv",
          "nav_services_accounting",
          "nav_services_tshul",
          "nav_services_nepurix",
          "nav_services_radius",
          "nav_services_esewa",
          "nav_services_aakashsms",
          "nav_voip",
          "nav_yeastar",
          "nav_asterisk",
        ],
        submenu: [
          { title: "Service Catalog", href: "/services", permission: "nav_services_catalog" },
          { title: "Service Settings", href: "/services/settings", permission: "nav_services_settings" },
          { title: "Add Service", href: "/services/add", permission: "nav_services_add" },
          { title: "NetTV Service", href: "/nettv", permission: "nav_services_nettv" },
          { title: "Accounting Service", href: "/accounting", permission: ["nav_services_accounting", "nav_services_tshul", "nav_services_nepurix"] },
          { title: "Radius Service", href: "/radius", permission: "nav_services_radius" },
          { title: "eSewa Transactions", href: "/services/esewa", permission: "nav_services_esewa" },
          { title: "NEPALPAY QR Transactions", href: "/services/nepalpay", permission: "nav_services_esewa" },
          { title: "Aakash SMS Setup", href: "/services/aakashsms", permission: "nav_services_aakashsms" },
          { title: "VoIP / PBX Service", href: "/voip", permission: ["nav_voip", "nav_yeastar", "nav_asterisk"] },
        ],
      },
      {
        title: "External Payment API Requests",
        icon: Globe,
        href: "/externalpayment",
        permission: "nav_external_payment",
      },
    ],
  },
  {
    category: "Finance",
    items: [
      {
        title: "Billing",
        icon: Receipt,
        permission: ["nav_finance_invoices", "nav_finance_invoice_ranges", "nav_finance_recharge", "nav_finance_renewal"],
        submenu: [
          { title: "Invoices", href: "/finance/invoices", permission: "nav_finance_invoices" },
          { title: "Billing Invoices Report", href: "/reports/invoices", permission: ["nav_reports_invoices", "nav_reports"] },
          { title: "Invoice Ranges", href: "/finance/invoice-ranges", permission: "nav_finance_invoice_ranges" },
          { title: "Recharge", href: "/finance/recharge", permission: "nav_finance_recharge" },
          { title: "Renewal", href: "/finance/renew", permission: "nav_finance_renewal" },
        ],
      },
      {
        title: "Wallet & Transfers",
        icon: Coins,
        permission: ["nav_finance_company_wallet", "nav_finance_org_wallet", "nav_finance_branch_wallet", "nav_finance_wallet_transactions"],
        submenu: [
          { title: "Company Wallet", href: "/finance/wallet/company", permission: "nav_finance_company_wallet" },
          { title: "Organization Wallets", href: "/finance/wallet/organizations", permission: "nav_finance_org_wallet" },
          { title: "Branch Transfers", href: "/finance/wallet/branches", permission: "nav_finance_branch_wallet" },
          { title: "Wallet Transactions", href: "/finance/wallet/transactions", permission: "nav_finance_wallet_transactions" },
        ],
      },
    ],
  },
  {
    category: "Operations",
    items: [
      {
        title: "Task Management",
        icon: ListChecks,
        permission: "tasks_manage",
        submenu: [
          { title: "Tasks", href: "/tasks", permission: "tasks_manage" },
        ],
      },
    ],
  },
  {
    category: "Support",
    items: [
      {
        title: "Support Tickets",
        icon: HelpCircle,
        permission: ["tickets_manage", "nav_tickets_create", "nav_support_software_forum"],
        submenu: [
          { title: "Support Tickets", href: "/tickets", permission: "tickets_manage" },
          { title: "Create Ticket", href: "/tickets/create", permission: "nav_tickets_create" },
          { title: "Software Support Forum", href: "/support/software-forum", permission: "nav_support_software_forum" },
        ],
      },
    ],
  },
  {
    category: "System",
    items: [
      {
        title: "Settings",
        icon: Settings,
        permission: ["nav_settings_system", "nav_settings_package", "nav_settings_import"],
        submenu: [
          { title: "System Settings", href: "/master-settings", permission: "nav_settings_system" },
          { title: "SMS & Email Events", href: "/settings/notification-events", permission: "nav_settings_system" },
          { title: "Package Settings", href: "/dashboard/settings", permission: "nav_settings_package" },
          { title: "Data Import Hub", href: "/import", permission: "nav_settings_import" },
          { title: "Temp Collection Import", href: "/import/temp-collection", permission: "nav_settings_import" },
        ],
      },
      {
        title: "Reports",
        icon: FileText,
        permission: ["nav_reports_invoices", "nav_reports_collection", "nav_reports_general"],
        submenu: [
          { title: "Billing Invoices Report", href: "/reports/invoices", permission: "nav_reports_invoices" },
          { title: "Collection & Recharge Report", href: "/reports/collection", permission: "nav_reports_collection" },
          { title: "General Reports", href: "/reports", permission: "nav_reports_general" },
        ],
      },
      {
        title: "Audit Logs",
        icon: Shield,
        permission: "nav_system_audit_logs",
        href: "/admin/audit-log",
      },
      {
        title: "Communications",
        icon: MessageSquare,
        permission: ["communication_messaging", "communication_webmail", "nav_comm_templates", "communication_notifications", "communication_notices", "nav_comm_push"],
        submenu: [
          { title: "Messaging", href: "/messages", permission: "communication_messaging" },
          { title: "Webmail", href: "/mail", permission: "communication_webmail" },
          { title: "Mail & SMS Templates", href: "/mail/templates", permission: "nav_comm_templates" },
          { title: "Notifications", href: "/notifications", permission: "communication_notifications" },
          { title: "Notices", href: "/notices", permission: "communication_notices" },
          { title: "Push Notifications", href: "/notifications/push", permission: "nav_comm_push" },
        ],
      },
    ],
  },
]






// Helper to get different icon colors for different modules
const getIconColorClass = (title: string): string => {
  const t = title.toLowerCase()
  if (t.includes("dashboard")) return "sidebar-icon-dashboard" // Blue
  if (t.includes("customer") || t.includes("user") || t.includes("role") || t.includes("branch") || t.includes("membership") || t.includes("department")) return "sidebar-icon-management" // Purple
  if (t.includes("lead") || t.includes("crm") || t.includes("existing isp") || t.includes("sms campaign")) return "sidebar-icon-marketing" // Teal
  if (t.includes("service") || t.includes("tariff") || t.includes("3rd party")) return "sidebar-icon-services" // Green
  if (t.includes("finance") || t.includes("billing") || t.includes("invoice") || t.includes("recharge")) return "sidebar-icon-finance" // Orange
  if (t.includes("ticket") || t.includes("support")) return "sidebar-icon-support" // Red
  if (t.includes("report") || t.includes("analytics")) return "sidebar-icon-analytics" // Cyan
  if (t.includes("network") || t.includes("fiber") || t.includes("olt") || t.includes("nas") || t.includes("tr-069") || t.includes("topology")) return "sidebar-icon-infrastructure" // Indigo
  if (t.includes("inventory") || t.includes("drum") || t.includes("stock")) return "sidebar-icon-resources" // Pink
  if (t.includes("voip") || t.includes("yeastar") || t.includes("asterisk") || t.includes("pbx")) return "sidebar-icon-voip" // Rose
  if (t.includes("communication") || t.includes("message") || t.includes("notification") || t.includes("notice")) return "sidebar-icon-communication" // Violet
  if (t.includes("task")) return "sidebar-icon-operations" // Amber
  if (t.includes("registration") || t.includes("onboarding")) return "sidebar-icon-registration" // Lime
  return "sidebar-icon-system" // Slate
}

export function Sidebar({ open, setOpen }: SidebarProps) {
  const pathname = usePathname()
  const [openMenus, setOpenMenus] = useState<string[]>([])
  const [hoveredMenu, setHoveredMenu] = useState<string | null>(null)
  const [submenuPosition, setSubmenuPosition] = useState({ top: 0, left: 0 })
  const submenuRef = useRef<HTMLDivElement>(null)
  const [isDarkMode, setIsDarkMode] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const [showTooltip, setShowTooltip] = useState(true)
  const [brand, setBrand] = useState<string>("ISP Manager")
  const [sidebarBranding, setSidebarBranding] = useState<SidebarBranding>({})
  const { user, hasPermission, isPlatformSuperAdmin } = useAuth()
  const { customization, isMenuHidden, isSubmenuHidden, getMenuLabel, getSubmenuLabel } = usePlatformCustomization()
  const { template, templateId, effectiveSidebarTone } = useThemeTemplate()
  const isDefaultTemplate = templateId === "simul-oss-bss"
  const isDarkSidebar = isDarkMode || effectiveSidebarTone === "dark" || effectiveSidebarTone === "brand"

  const filteredMenuCategories = useMemo(() => {
    if (!user) return []
    const canAccess = (permission?: string | string[]) => {
      if (!permission) return true
      return Array.isArray(permission)
        ? permission.some(item => hasPermission(item))
        : hasPermission(permission)
    }

    const roleName = typeof user?.role === 'string' ? user.role : (user?.role?.name || '');
    const roleClean = roleName.trim().toLowerCase();
    const isCustomer = roleClean === 'customer';
    const isFieldStaff = roleClean.includes('field staff');
    const isBranchScopedUser = Boolean(user?.branchId) || roleClean.includes('branch');
    const isCompanyWalletAdmin =
      isPlatformSuperAdmin ||
      (!isCustomer &&
        !isBranchScopedUser &&
        ([
          'administrator',
          'admin',
          'super admin',
          'superadmin',
          'isp_admin',
          'isp admin',
          'global manager',
          'global finance',
          'finance',
          'account',
          'accounts',
          'accountant',
        ].includes(roleClean) ||
          hasPermission('nav_finance_company_wallet')));

    // Role permissions are authoritative for all sidebar menu/sub-menu visibility.
    // Field staff additionally receive a safe, user-scoped My Assigned Items link when granted inventory_assigned.
    const roleMenuCategories = isFieldStaff
      ? menuCategories
          .map(category => ({
            ...category,
            items: category.items.map(item =>
              category.category === "Access Networks" && item.title === "Inventory Management"
                ? {
                    ...item,
                    submenu: [
                      ...(item.submenu || []),
                      { title: "My Assigned Items", href: "/inventory/assigned", permission: "inventory_assigned" }
                    ]
                  }
                : item
            )
          }))
      : menuCategories;

    const baseFiltered = roleMenuCategories.map(category => ({
      ...category,
      items: (category.category === "Customer Portal" && !isCustomer ? [] : category.items).map(item => {
        if (!isPlatformSuperAdmin && isMenuHidden(item.title)) return null
        if (!isPlatformSuperAdmin && item.href && isSubmenuHidden(item.href)) return null

        // Keep original sidebar item names intact across all UI themes (only Super Admin customization can rename)
        const resolvedTitle = getMenuLabel(item.title)
        if (item.submenu) {
          const filteredSubmenu = item.submenu
            .filter(sub => {
              const isCustomerView = sub.href.startsWith("/customer/")
              if (isCustomerView && !isCustomer) return false;
              if (!isCustomerView && isCustomer) return false;
              if (sub.href === "/finance/wallet/company" && !isCompanyWalletAdmin) return false;
              if (!isPlatformSuperAdmin && isSubmenuHidden(sub.href)) return false;
              return canAccess(sub.permission)
            })
            .map(sub => ({
              ...sub,
              title: getSubmenuLabel(sub.href, sub.title),
            }))
          if (filteredSubmenu.length === 0) return null

          return { ...item, title: resolvedTitle, submenu: filteredSubmenu }
        }

        const isCustomerPortalItem = item.href?.startsWith("/customer/")
        if (isCustomerPortalItem && !isCustomer) return null
        if (!isCustomerPortalItem && isCustomer) return null
        if (!canAccess(item.permission)) return null
        return { ...item, title: resolvedTitle }
      }).filter((item): item is MenuItem => item !== null)
    })).filter(category => category.items.length > 0)

    if (isPlatformSuperAdmin) {
      baseFiltered.push({
        category: "Software Team",
        items: [
          {
            title: "Support Dashboard",
            icon: MessageSquare,
            href: "/super-admin/software-support",
          },
          {
            title: "Platform Setup",
            icon: Crown,
            href: "/super-admin/customization",
          },
          {
            title: "Dynamic Report Builder",
            icon: Activity,
            href: "/super-admin/dynamic-reports",
          },
          {
            title: "Dynamic Custom Reports",
            icon: FileText,
            href: "/reports/custom",
          },
          {
            title: "Support Email Setup",
            icon: Mail,
            href: "/super-admin/software-email",
          },
          {
            title: "Secure Settings",
            icon: Shield,
            href: "/secure-settings",
          },
        ],
      })
    }
    return baseFiltered
  }, [user, hasPermission, isPlatformSuperAdmin, isMenuHidden, isSubmenuHidden, getMenuLabel, getSubmenuLabel])

  // Check for dark mode
  useEffect(() => {
    // Initial check
    setIsDarkMode(document.documentElement.classList.contains("dark"))

    // Set up observer for theme changes
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === "class") {
          setIsDarkMode(document.documentElement.classList.contains("dark"))
        }
      })
    })

    observer.observe(document.documentElement, { attributes: true })
    return () => observer.disconnect()
  }, [])


  const ispData = async () => {
    try {
      const response = await apiRequest<ActiveIspResponse>("/isp/active");
      const isp = response?.data || response?.isp || response;
      const companyName = isp?.companyName || isp?.name;
      if (companyName) {
        setBrand(companyName);
      }
      setSidebarBranding(isp?.sidebarBranding || {});
    } catch (error) {
      console.error("Error fetching ISP data:", error);
    }
  }

  useEffect(() => {
    ispData()
  }, [])

  useEffect(() => {
    const handleBrandingUpdate = (event: Event) => {
      const branding = (event as CustomEvent<SidebarBranding>).detail
      if (branding) setSidebarBranding(branding)
    }

    window.addEventListener("isp-sidebar-branding-updated", handleBrandingUpdate)
    return () => window.removeEventListener("isp-sidebar-branding-updated", handleBrandingUpdate)
  }, [])



  // 1. HELPER FUNCTION to generate initials
  const getBrandInitials = (name: string): string => {
    // Return a default if the brand name isn't loaded yet
    if (!name) return "SI";

    const words = name.split(" ").filter(Boolean); // Split by space and remove any empty items

    if (words.length === 1) {
      // If one word, take the first two letters
      return words[0].substring(0, 2).toUpperCase();
    } else {
      // If multiple words, take the first letter of the first two words
      return (words[0][0] + (words[1]?.[0] || "")).toUpperCase();
    }
  };


  const displayBrand = customization.serviceNameOverride || brand
  const brandInitials = useMemo(() => getBrandInitials(displayBrand), [displayBrand]);
  const activeLogoMeta = useMemo(() => {
    const preferredDark = open
      ? sidebarBranding.sidebarLogoExpandedDarkUrl
      : sidebarBranding.sidebarLogoCollapsedDarkUrl
    const preferredLight = open
      ? sidebarBranding.sidebarLogoExpandedLightUrl
      : sidebarBranding.sidebarLogoCollapsedLightUrl

    // When the sidebar surface itself is dark (either dark mode OR dark/brand sidebar theme like Skote/OneUI/Velzon),
    // always pick the dark-background (light-colored) logo. If only a light-mode logo exists, invert it cleanly so it stays crisp!
    if (isDarkSidebar) {
      if (preferredDark) {
        return { url: buildApiAssetUrl(preferredDark), needsInvert: false }
      }
      if (preferredLight) {
        return { url: buildApiAssetUrl(preferredLight), needsInvert: true }
      }
      return { url: "", needsInvert: false }
    }

    const fallbackPath = preferredLight || preferredDark
    return { url: buildApiAssetUrl(fallbackPath), needsInvert: false }
  }, [isDarkSidebar, open, sidebarBranding]);
  const activeLogoUrl = activeLogoMeta.url;


  // Add keyboard shortcut (Cmd/Ctrl + B)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "b") {
        e.preventDefault()
        setOpen(!open)
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, setOpen])

  // Set open submenu based on current path
  useEffect(() => {
    let foundMenuItem: MenuItem | undefined

    if (filteredMenuCategories) {
      filteredMenuCategories.forEach((category) => {
        const item = category.items.find(
          (item) => item.submenu?.some((subitem) => pathname === subitem.href) || pathname === item.href,
        )
        if (item) foundMenuItem = item
      })

      if (foundMenuItem) {
        setOpenMenus((prev) => (prev.includes(foundMenuItem!.title) ? prev : [...prev, foundMenuItem!.title]))
      }
    }
  }, [pathname, filteredMenuCategories])

  // Close submenu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      // For submenu handling (existing code)
      if (submenuRef.current && !submenuRef.current.contains(event.target as Node)) {
        setHoveredMenu(null)
        setShowTooltip(true)
      }

      // For sidebar in mobile view
      // Check if we're in mobile view (window width < 768px), sidebar is open, and click is outside sidebar
      if (window.innerWidth < 768 && open && sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open, setOpen])

  // Toggle menu open/closed
  const toggleMenu = (title: string) => {
    setOpenMenus((prev) => (prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]))
  }

  // Handle hover for collapsed sidebar
  const handleMenuHover = (
    e: React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>,
    title: string,
    hasSubmenu: boolean,
  ) => {
    if (!open && hasSubmenu) {
      const rect = e.currentTarget.getBoundingClientRect()
      setSubmenuPosition({
        top: rect.top,
        left: rect.right + 10,
      })
      setHoveredMenu(title)
      setShowTooltip(false) // Hide tooltip when showing submenu
    }
  }

  // Handle mouse leave for collapsed sidebar
  const handleMenuLeave = () => {
    // Small delay to allow moving mouse to submenu
    setTimeout(() => {
      if (!submenuRef.current?.matches(":hover")) {
        setHoveredMenu(null)
        setShowTooltip(true) // Show tooltip again when submenu is closed
      }
    }, 100)
  }

  // Function to determine if a menu item is active
  const isMenuItemActive = (item: MenuItem): boolean => {
    // For items with exactMatch property, check for exact path match
    if (item.exactMatch) {
      return pathname === item.href
    }

    // For items with submenu, check if any submenu item matches the current path
    if (item.submenu) {
      return item.submenu.some((subitem) => pathname === subitem.href)
    }

    // For regular items, check if the path starts with the item's href
    // This ensures parent routes stay active when on child routes
    return item.href ? pathname === item.href || (!item.exactMatch && pathname.startsWith(item.href)) : false
  }

  return (
    <TooltipProvider delayDuration={300}>
      <div
        ref={sidebarRef}
        className={cn(
          "app-sidebar fixed inset-y-0 left-0 z-50 flex w-64 flex-col transition-transform duration-300 ease-in-out",
          open ? "translate-x-0" : "-translate-x-full",
          "md:relative md:z-0 md:translate-x-0",
          !open && window.innerWidth >= 768 ? "md:w-16" : "md:w-64",
        )}
        style={
          isDefaultTemplate
            ? {
                background: isDarkMode ? "rgba(17, 25, 40, 0.95)" : "rgba(255, 255, 255, 0.95)",
                backdropFilter: "blur(16px)",
                WebkitBackdropFilter: "blur(16px)",
                borderRight: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "1px solid rgba(255, 255, 255, 0.2)",
                boxShadow: isDarkMode ? "4px 0 30px rgba(0, 0, 0, 0.1)" : "4px 0 30px rgba(0, 0, 0, 0.05)",
              }
            : undefined
        }
      >
        <div className={cn("h-full flex flex-col", !open && "md:items-center")}>
          {/* Sidebar header */}
          <div
            className={cn(
              "app-sidebar-header flex h-14 items-center border-b border-border/40 px-4",
              open ? "justify-start" : "md:justify-center",
            )}
            style={
              isDefaultTemplate
                ? {
                    borderBottom: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "1px solid rgba(255, 255, 255, 0.3)",
                  }
                : undefined
            }
          >
            {activeLogoUrl ? (
              <img
                src={activeLogoUrl}
                alt={displayBrand}
                className={cn(
                  "block object-contain transition-all",
                  open ? "h-9 max-w-[168px]" : "h-9 w-9",
                  activeLogoMeta.needsInvert && "brightness-0 invert opacity-95"
                )}
              />
            ) : open ? (
              <span className="truncate text-xl font-bold gradient-text">{displayBrand}</span>
            ) : (
              <span className="text-xl font-bold gradient-text">{brandInitials}</span>
            )}
            {open && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setOpen(false)}
                className="absolute right-2"
                aria-label="Close sidebar"
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
            )}
          </div>

          {/* Sidebar content */}
          <div className={cn("flex-1 overflow-auto py-4 scrollbar-thin hover:overflow-auto", open ? "px-2" : "px-0")}>
            <nav className="grid gap-1" aria-label="Main navigation">
              {filteredMenuCategories &&
                filteredMenuCategories.map((category, categoryIndex) => (
                  <div key={category.category} className="mb-4">
                    {/* Category header - only show when sidebar is open */}
                    {open && (
                      <div className="px-3 mb-1">
                        <h3 className="app-sidebar-category text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          {category.category}
                        </h3>
                      </div>
                    )}

                    {/* Category divider for collapsed sidebar */}
                    {!open && categoryIndex > 0 && <div className="my-2 mx-auto w-4 border-t border-border/40"></div>}

                    {/* Menu items */}
                    {category.items.map((item) => {
                      const isActive = isMenuItemActive(item)
                      const isOpen = openMenus.includes(item.title)
                      const hasSubmenu = item.submenu && item.submenu.length > 0

                      // Special styling for highlighted items
                      const highlightStyle = item.highlight ? "bg-primary/10 text-primary hover:bg-primary/20" : ""

                      if (hasSubmenu) {
                        return (
                          <div key={item.title} className={cn(!open && "md:w-10 md:mx-auto")}>
                            <div className="flex items-center">
                              {!open ? (
                                <div key={item.title} className="relative w-full">
                                  <button
                                    onMouseEnter={(e) => handleMenuHover(e, item.title, true)}
                                    onMouseLeave={handleMenuLeave}
                                    className={cn(
                                      "flex w-full items-center justify-center rounded-md p-2 text-sm font-medium transition-colors",
                                      isActive
                                        ? "bg-primary/10 text-primary"
                                        : "text-adaptive hover:bg-muted hover:text-foreground",
                                      highlightStyle,
                                    )}
                                  >
                                    <div
                                      className={cn(
                                        "sidebar-icon",
                                        getIconColorClass(item.title),
                                        isActive && "sidebar-icon-active",
                                      )}
                                    >
                                      <item.icon aria-hidden="true" />
                                    </div>
                                    <span className="sr-only">{item.title}</span>
                                  </button>
                                  {/* Only show tooltip when not showing submenu */}
                                  {showTooltip && hoveredMenu !== item.title && (
                                    <div className="absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2">
                                      <div className="rounded bg-popover px-2 py-1 text-sm text-popover-foreground shadow-md">
                                        {item.title}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <button
                                  onClick={() => toggleMenu(item.title)}
                                  className={cn(
                                    "flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
                                    isActive
                                      ? "bg-primary/10 text-primary app-sidebar-item-active"
                                      : "text-adaptive hover:bg-muted hover:text-foreground",
                                    highlightStyle,
                                  )}
                                >
                                  <div className="flex min-w-0 items-center gap-3 text-left">
                                    <div
                                      className={cn(
                                        "sidebar-icon",
                                        getIconColorClass(item.title),
                                        isActive && "sidebar-icon-active",
                                      )}
                                    >
                                      <item.icon aria-hidden="true" />
                                    </div>
                                    <span className="truncate text-left">{item.title}</span>
                                  </div>
                                  {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </button>
                              )}
                            </div>
                            {open && isOpen && (
                              <div className="pl-10 pr-2">
                                <div className="mt-1 space-y-1">
                                  {item.submenu?.map((subitem) => {
                                    const isSubActive = pathname === subitem.href
                                    return (
                                      <Link
                                        key={subitem.title}
                                        href={subitem.href}
                                        className={cn(
                                          "flex items-center justify-start rounded-md px-3 py-1.5 text-left text-sm transition-colors submenu-item",
                                          isSubActive
                                            ? "bg-primary/10 text-primary"
                                            : "text-adaptive hover:bg-muted hover:text-foreground",
                                        )}
                                        aria-current={isSubActive ? "page" : undefined}
                                      >
                                        <span className="submenu-bullet"></span>
                                        {subitem.title}
                                      </Link>
                                    )
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      }

                      return !open ? (
                        <div key={item.title} className="relative w-full">
                          <Link
                            href={item.href!}
                            className={cn(
                              "flex items-center justify-center rounded-md p-2 text-sm font-medium transition-colors",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-adaptive hover:bg-muted hover:text-foreground",
                              highlightStyle,
                            )}
                            aria-current={isActive ? "page" : undefined}
                            onMouseEnter={() => setShowTooltip(true)}
                          >
                            <div
                              className={cn(
                                "sidebar-icon",
                                getIconColorClass(item.title),
                                isActive && "sidebar-icon-active",
                              )}
                            >
                              <item.icon aria-hidden="true" />
                            </div>
                            <span className="sr-only">{item.title}</span>
                          </Link>
                          {/* Simple tooltip */}
                          {showTooltip && (
                            <div className="absolute left-full top-1/2 z-50 ml-2 -translate-y-1/2">
                              <div className="rounded bg-popover px-2 py-1 text-sm text-popover-foreground shadow-md">
                                {item.title}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <Link
                          key={item.title}
                          href={item.href!}
                          className={cn(
                            "flex items-center justify-start gap-3 rounded-md px-3 py-2 text-left text-sm font-medium transition-colors",
                            isActive
                              ? "bg-primary/10 text-primary"
                              : "text-adaptive hover:bg-muted hover:text-foreground",
                            highlightStyle,
                          )}
                          aria-current={isActive ? "page" : undefined}
                        >
                          <div
                            className={cn(
                              "sidebar-icon",
                              getIconColorClass(item.title),
                              isActive && "sidebar-icon-active",
                            )}
                          >
                            <item.icon aria-hidden="true" />
                          </div>
                          <span className="truncate text-left">{item.title}</span>
                        </Link>
                      )
                    })}
                  </div>
                ))}
            </nav>
          </div>

          {/* Sidebar footer */}
          <div
            className={cn("app-sidebar-footer border-t border-border/40 p-4", !open && "md:hidden", "hidden md:block")}
            style={
              isDefaultTemplate
                ? {
                    borderTop: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "1px solid rgba(255, 255, 255, 0.3)",
                  }
                : undefined
            }
          >
            <p className="text-xs opacity-80">{isDefaultTemplate ? "Simul ISP Admin v1.0" : `${template.footerBrandLabel} • v1.0`}</p>
            <p className="text-xs opacity-60 mt-1">Press Ctrl+B to toggle sidebar</p>
          </div>
        </div>
      </div>

      {/* Floating submenu for collapsed sidebar */}
      {hoveredMenu && !open && (
        <div
          ref={submenuRef}
          className="fixed sidebar-submenu"
          style={{
            top: `${submenuPosition.top}px`,
            left: `${submenuPosition.left}px`,
            zIndex: 50,
            minWidth: "200px",
            padding: "8px",
            background: isDarkMode ? "rgba(17, 25, 40, 0.25)" : "rgba(255, 255, 255, 0.25)",
            backdropFilter: "blur(16px)",
            WebkitBackdropFilter: "blur(16px)",
            border: isDarkMode ? "1px solid rgba(255, 255, 255, 0.05)" : "1px solid rgba(255, 255, 255, 0.3)",
            boxShadow: isDarkMode ? "0 8px 32px rgba(0, 0, 0, 0.2)" : "0 8px 32px rgba(31, 38, 135, 0.1)",
            borderRadius: "var(--radius)",
          }}
          onMouseEnter={() => {
            setHoveredMenu(hoveredMenu)
            setShowTooltip(false)
          }}
          onMouseLeave={() => {
            setHoveredMenu(null)
            setShowTooltip(true)
          }}
        >
          {/* Parent menu name */}
          <div className="px-3 py-2 font-medium text-sm">{hoveredMenu}</div>

          {/* Divider */}
          <div className="h-px bg-border/40 mx-2 my-1"></div>

          {/* Submenu items */}
          <div className="py-1">
            {filteredMenuCategories
              .flatMap((category) => category.items)
              .find((item) => item && item.title === hoveredMenu)
              ?.submenu?.map((subitem) => {
                const isSubActive = pathname === subitem.href
                return (
                  <Link
                    key={subitem.title}
                    href={subitem.href}
                    className={cn(
                      "flex items-center justify-start rounded-md px-3 py-1.5 text-left text-sm transition-colors submenu-item",
                      isSubActive ? "bg-primary/10 text-primary" : "text-adaptive hover:bg-muted hover:text-foreground",
                    )}
                    aria-current={isSubActive ? "page" : undefined}
                  >
                    <span className="submenu-bullet"></span>
                    {subitem.title}
                  </Link>
                )
              })}
          </div>
        </div>
      )}
    </TooltipProvider>
  )
}
