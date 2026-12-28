export type UiThemeTemplateId =
  | "simul-oss-bss"
  | "skote"
  | "oneui"
  | "isomorphic"
  | "materialize"
  | "velzon"
  | "vuexy"
  | "metronic"

export type LoginLayoutVariant =
  | "simul-default"
  | "skote-banner"
  | "oneui-split"
  | "isomorphic-split"
  | "materialize-split"
  | "velzon-hero"
  | "vuexy-split"
  | "metronic-centered"

export interface UiThemeTemplateConfig {
  id: UiThemeTemplateId
  name: string
  badge: string
  tagline: string
  description: string
  referenceUrl: string
  sidebarTone: "light" | "dark" | "brand"
  loginVariant: LoginLayoutVariant
  loginTitle: string
  loginSubtitle: string
  loginSubmitLabel: string
  loginEmailLabel: string
  loginPasswordLabel: string
  searchPlaceholder: string
  footerBrandLabel: string
  preview: {
    sidebar: string
    navbar: string
    canvas: string
    card: string
    primary: string
    accent: string
    text: string
  }
  /** Preferred order of sidebar category keys (unlisted categories follow in original order) */
  categoryOrder: string[]
  /** Template-specific display names for sidebar category headers */
  categoryLabels: Record<string, string>
  /** Template-specific display names for top-level sidebar menu titles */
  menuLabels: Record<string, string>
  /** Template-specific display names for submenu labels keyed by href */
  submenuLabels: Record<string, string>
}

export const DEFAULT_UI_THEME_TEMPLATE_ID: UiThemeTemplateId = "simul-oss-bss"

export const UI_THEME_TEMPLATES: UiThemeTemplateConfig[] = [
  {
    id: "simul-oss-bss",
    name: "Simul OSS BSS",
    badge: "Default",
    tagline: "Original Glassmorphic Emerald Workspace",
    description:
      "The standard Simul OSS BSS design system with emerald accents, glassmorphic navigation, rounded cards, and classic menu hierarchy.",
    referenceUrl: "",
    sidebarTone: "light",
    loginVariant: "simul-default",
    loginTitle: "Sign In",
    loginSubtitle: "Sign in to manage your ISP operations",
    loginSubmitLabel: "Sign in",
    loginEmailLabel: "Email, username, or phone",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search customers, invoices, devices...",
    footerBrandLabel: "Simul OSS BSS",
    preview: {
      sidebar: "#ffffff",
      navbar: "#f8fafc",
      canvas: "#f9fafb",
      card: "#ffffff",
      primary: "#10b981",
      accent: "#0d9488",
      text: "#111827",
    },
    categoryOrder: [],
    categoryLabels: {},
    menuLabels: {},
    submenuLabels: {},
  },
  {
    id: "skote",
    name: "Skote",
    badge: "Classic Navy",
    tagline: "Dark Navy Sidebar • Cobalt Blue • Crisp Boxed UI",
    description:
      "Inspired by Skote Admin: deep #2a3042 vertical sidebar, soft #f8f8fb canvas, cobalt #556ee6 CTAs, crisp 6px cards, and classic boxed inputs.",
    referenceUrl: "https://skote-v-light.react.themesbrand.com/dashboard",
    sidebarTone: "dark",
    loginVariant: "skote-banner",
    loginTitle: "Welcome Back !",
    loginSubtitle: "Sign in to continue to your workspace.",
    loginSubmitLabel: "Log In",
    loginEmailLabel: "Username / Email",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search...",
    footerBrandLabel: "Skote Workspace",
    preview: {
      sidebar: "#2a3042",
      navbar: "#ffffff",
      canvas: "#f8f8fb",
      card: "#ffffff",
      primary: "#556ee6",
      accent: "#34c38f",
      text: "#495057",
    },
    categoryOrder: [
      "Main",
      "Management",
      "Sales & Marketing",
      "Finance",
      "Network Infrastructure",
      "Access Networks",
      "Operations",
      "Support",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "MENU",
      Management: "SUBSCRIBERS & USERS",
      "Sales & Marketing": "CRM & GROWTH",
      Finance: "INVOICES & FINANCE",
      "Network Infrastructure": "CORE NETWORK",
      "Access Networks": "FIBER & STOCK",
      Operations: "OPERATIONS",
      Support: "HELPDESK",
      Services: "INTEGRATIONS",
      System: "UTILITY & SETTINGS",
      "Customer Portal": "PORTAL",
    },
    menuLabels: {
      Dashboards: "Dashboards",
      "Administrative Management": "Authentication & Roles",
      "Customer Management": "Subscribers",
      "Branch Management": "Branches",
      "Lead Management (CRM)": "CRM Leads",
      Billing: "Invoices & Billing",
      "Wallet & Transfers": "Wallets & Ledger",
      "Inventory Management": "Stock & Inventory",
      "Support Tickets": "Tickets Desk",
      Settings: "System Config",
    },
    submenuLabels: {
      "/customers/all": "Subscriber Directory",
      "/finance/invoices": "Invoice List",
      "/inventory": "Stock Inventory",
      "/inventory/requisitions": "Stock Requisitions",
      "/master-settings": "General Settings",
    },
  },
  {
    id: "oneui",
    name: "OneUI",
    badge: "Structured Pro",
    tagline: "Slate #1f2937 Sidebar • Royal #0665d0 • Sharp 4px Blocks",
    description:
      "Inspired by Pixelcave OneUI: disciplined slate navigation with blue left-accent indicators, structured #ebeef2 canvas, sharp 4px cards, and crisp utility controls.",
    referenceUrl: "https://demo.pixelcave.com/oneui/be_pages_dashboard.html",
    sidebarTone: "dark",
    loginVariant: "oneui-split",
    loginTitle: "Sign In",
    loginSubtitle: "Welcome, please login to access the control panel.",
    loginSubmitLabel: "Sign In",
    loginEmailLabel: "Account Identifier",
    loginPasswordLabel: "Secret Password",
    searchPlaceholder: "Search or hit ESC...",
    footerBrandLabel: "OneUI Operations",
    preview: {
      sidebar: "#1f2937",
      navbar: "#ffffff",
      canvas: "#ebeef2",
      card: "#ffffff",
      primary: "#0665d0",
      accent: "#3b82f6",
      text: "#1f2937",
    },
    categoryOrder: [
      "Main",
      "Network Infrastructure",
      "Access Networks",
      "Management",
      "Finance",
      "Support",
      "Operations",
      "Sales & Marketing",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "DASHBOARD",
      "Network Infrastructure": "INFRASTRUCTURE",
      "Access Networks": "ACCESS & INVENTORY",
      Management: "DIRECTORY",
      Finance: "BILLING & ACCOUNTS",
      Support: "SERVICE DESK",
      Operations: "WORKFLOWS",
      "Sales & Marketing": "ACQUISITION",
      Services: "CONNECTORS",
      System: "ADMINISTRATION",
      "Customer Portal": "SELF SERVICE",
    },
    menuLabels: {
      Dashboards: "Control Center",
      "Administrative Management": "Access Control",
      "Customer Management": "Client Directory",
      "Fiber Management": "Optical Fiber",
      "Inventory Management": "Asset Control",
      "Support Tickets": "Helpdesk Tickets",
      "Task Management": "Work Orders",
      Settings: "Configuration",
    },
    submenuLabels: {
      "/customers/all": "All Clients",
      "/customers/new": "Register Client",
      "/tickets": "All Tickets",
      "/master-settings": "Core Preferences",
    },
  },
  {
    id: "isomorphic",
    name: "Isomorphic",
    badge: "Minimalist",
    tagline: "Pure White Canvas • Monochrome #111 • Editorial Airy UI",
    description:
      "Inspired by Isomorphic Furyroad: ultra-clean white sidebar and canvas, hairline borders, monochrome jet-black primary CTAs, and modern pill/rounded inputs.",
    referenceUrl: "https://isomorphic-furyroad.vercel.app/",
    sidebarTone: "light",
    loginVariant: "isomorphic-split",
    loginTitle: "Welcome back!",
    loginSubtitle: "Sign in to continue to your modern workspace.",
    loginSubmitLabel: "Sign in →",
    loginEmailLabel: "Email or Username",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search your page...",
    footerBrandLabel: "Isomorphic Suite",
    preview: {
      sidebar: "#ffffff",
      navbar: "#ffffff",
      canvas: "#ffffff",
      card: "#ffffff",
      primary: "#111111",
      accent: "#3872fa",
      text: "#111111",
    },
    categoryOrder: [
      "Main",
      "Finance",
      "Management",
      "Sales & Marketing",
      "Access Networks",
      "Network Infrastructure",
      "Support",
      "Operations",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "OVERVIEW",
      Finance: "COMMERCE & BILLING",
      Management: "CUSTOMERS & TEAM",
      "Sales & Marketing": "CRM & CAMPAIGNS",
      "Access Networks": "STOCK & FIBER",
      "Network Infrastructure": "NETWORK CORE",
      Support: "SUPPORT CENTER",
      Operations: "TASKS",
      Services: "INTEGRATIONS",
      System: "WORKSPACE",
      "Customer Portal": "ACCOUNT",
    },
    menuLabels: {
      Dashboards: "Analytics",
      "Customer Management": "Accounts",
      "Administrative Management": "Team & Access",
      "Wallet & Transfers": "Treasury & Wallets",
      "Inventory Management": "Catalog & Stock",
      "Lead Management (CRM)": "Sales Pipeline",
      "3rd Party Services": "Connected Apps",
      Reports: "Insights & Reports",
    },
    submenuLabels: {
      "/customers/all": "All Accounts",
      "/finance/invoices": "Invoices & Orders",
      "/inventory": "Inventory Catalog",
      "/reports": "Analytics Reports",
    },
  },
  {
    id: "materialize",
    name: "Materialize",
    badge: "Material M3",
    tagline: "Electric Indigo #666cff • Elevated Cards • Material Outlined Inputs",
    description:
      "Inspired by Pixinvent Materialize CRM: Material Design 3 violet-indigo accents, elevated paper cards, pill active navigation, underlined ink tabs, and crisp Material inputs.",
    referenceUrl:
      "https://demos.pixinvent.com/materialize-html-admin-template/html/vertical-menu-template/dashboards-crm.html",
    sidebarTone: "light",
    loginVariant: "materialize-split",
    loginTitle: "Welcome! 👋",
    loginSubtitle: "Please sign-in to your account and start the adventure.",
    loginSubmitLabel: "LOGIN",
    loginEmailLabel: "Email or Username",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search (Ctrl+K)",
    footerBrandLabel: "Materialize CRM",
    preview: {
      sidebar: "#ffffff",
      navbar: "#f7f7f9",
      canvas: "#f7f7f9",
      card: "#ffffff",
      primary: "#666cff",
      accent: "#26c6f9",
      text: "#3b3a4a",
    },
    categoryOrder: [
      "Main",
      "Sales & Marketing",
      "Management",
      "Finance",
      "Support",
      "Operations",
      "Access Networks",
      "Network Infrastructure",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "DASHBOARDS",
      "Sales & Marketing": "CRM & LEADS",
      Management: "SUBSCRIBER HUB",
      Finance: "REVENUE & BILLING",
      Support: "CUSTOMER CARE",
      Operations: "FIELD OPS",
      "Access Networks": "FIBER & STOCK",
      "Network Infrastructure": "NETWORK INFRA",
      Services: "APP SERVICES",
      System: "SETTINGS & LOGS",
      "Customer Portal": "MY PORTAL",
    },
    menuLabels: {
      Dashboards: "CRM Dashboards",
      "Lead Management (CRM)": "CRM Pipeline",
      "Customer Management": "Customer CRM",
      Billing: "Revenue & Billing",
      "Support Tickets": "Support Desk",
      "Inventory Management": "Stock & Devices",
      Communications: "Communication Hub",
    },
    submenuLabels: {
      "/leads": "Pipeline Board",
      "/customers/all": "Customer List",
      "/finance/invoices": "Sales & Invoices",
      "/tickets": "Active Tickets",
    },
  },
  {
    id: "velzon",
    name: "Velzon",
    badge: "Enterprise",
    tagline: "Royal Navy #405189 Sidebar • Velzon Teal #0ab39c • Corporate Cards",
    description:
      "Inspired by Themesbrand Velzon Master: deep royal navy #405189 vertical sidebar, #f3f3f9 corporate backdrop, teal accents, sharp 4px cards, and structured data tables.",
    referenceUrl: "https://themesbrand.com/velzon/html/master/index.html",
    sidebarTone: "brand",
    loginVariant: "velzon-hero",
    loginTitle: "Welcome Back !",
    loginSubtitle: "Sign in to continue to your enterprise dashboard.",
    loginSubmitLabel: "Sign In",
    loginEmailLabel: "Username or Email",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search...",
    footerBrandLabel: "Velzon Enterprise",
    preview: {
      sidebar: "#405189",
      navbar: "#ffffff",
      canvas: "#f3f3f9",
      card: "#ffffff",
      primary: "#405189",
      accent: "#0ab39c",
      text: "#212529",
    },
    categoryOrder: [
      "Main",
      "Management",
      "Finance",
      "Access Networks",
      "Network Infrastructure",
      "Sales & Marketing",
      "Operations",
      "Support",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "MENU",
      Management: "SUBSCRIBER OPS",
      Finance: "FINANCE & LEDGER",
      "Access Networks": "FTTH & WAREHOUSE",
      "Network Infrastructure": "CORE NETWORK",
      "Sales & Marketing": "CRM & MARKETING",
      Operations: "WORK ORDERS",
      Support: "HELPDESK",
      Services: "APPS & GATEWAYS",
      System: "PAGES & SYSTEM",
      "Customer Portal": "CLIENT AREA",
    },
    menuLabels: {
      Dashboards: "Executive Dashboards",
      "Customer Management": "Subscribers",
      "Wallet & Transfers": "Ledger & Wallets",
      "Fiber Management": "FTTH & OLT",
      "Inventory Management": "Warehouse Stock",
      "Task Management": "Field Tasks",
      "3rd Party Services": "Gateways & APIs",
    },
    submenuLabels: {
      "/finance/wallet/company": "Master Ledger",
      "/inventory/requisitions": "Material Requisitions",
      "/inventory/stock-out": "Stock Dispatch",
      "/inventory/stock-receive": "Goods Receive",
    },
  },
  {
    id: "vuexy",
    name: "Vuexy",
    badge: "SaaS Glow",
    tagline: "Vibrant #7367f0 Purple Gradient Nav • Floating Soft SaaS Cards",
    description:
      "Inspired by Pixinvent Vuexy: iconic purple gradient glowing active menu pills, floating light sidebar over #f8f7fa lavender canvas, plush 8px SaaS cards, and luminous buttons.",
    referenceUrl:
      "https://demos.pixinvent.com/vuexy-html-admin-template/html/vertical-menu-template/",
    sidebarTone: "light",
    loginVariant: "vuexy-split",
    loginTitle: "Welcome Back! 👋",
    loginSubtitle: "Please sign-in to your account to manage your workspace.",
    loginSubmitLabel: "Sign in",
    loginEmailLabel: "Email or Username",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Search ⌘K",
    footerBrandLabel: "Vuexy SaaS",
    preview: {
      sidebar: "#ffffff",
      navbar: "#ffffff",
      canvas: "#f8f7fa",
      card: "#ffffff",
      primary: "#7367f0",
      accent: "#28c76f",
      text: "#444050",
    },
    categoryOrder: [
      "Main",
      "Management",
      "Support",
      "Operations",
      "Sales & Marketing",
      "Finance",
      "Access Networks",
      "Network Infrastructure",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "DASHBOARDS",
      Management: "APPS & USERS",
      Support: "HELP CENTER",
      Operations: "TASK BOARD",
      "Sales & Marketing": "CRM & LEADS",
      Finance: "INVOICE & WALLET",
      "Access Networks": "FIBER & INVENTORY",
      "Network Infrastructure": "INFRASTRUCTURE",
      Services: "INTEGRATIONS",
      System: "MISC & SETTINGS",
      "Customer Portal": "PORTAL",
    },
    menuLabels: {
      Dashboards: "Dashboards",
      "Customer Management": "Subscribers",
      "Support Tickets": "Help Center",
      "Task Management": "Task Board",
      Billing: "Invoice App",
      Communications: "Chat & Mail",
      "Inventory Management": "Stock Manager",
    },
    submenuLabels: {
      "/customers/all": "Subscriber List",
      "/tickets": "Ticket Queue",
      "/tasks": "Kanban & Tasks",
      "/finance/invoices": "Invoice Preview & List",
    },
  },
  {
    id: "metronic",
    name: "Metronic Tailwind",
    badge: "Tailwind Pro",
    tagline: "Crisp #fefefe Surface • Electric #1b84ff Blue • Demo 1 Precision",
    description:
      "Inspired by Keenthemes Metronic Tailwind React Demo 1: crisp light/dark precision surfaces, hairline #f1f1f4 borders, electric #1b84ff blue primary accents, and sleek Tailwind cards & inputs.",
    referenceUrl: "https://keenthemes.com/metronic/tailwind/react/demo1/",
    sidebarTone: "light",
    loginVariant: "metronic-centered",
    loginTitle: "Sign in",
    loginSubtitle: "Enter your credentials to access your Metronic workspace.",
    loginSubmitLabel: "Sign In",
    loginEmailLabel: "Email / Username",
    loginPasswordLabel: "Password",
    searchPlaceholder: "Quick search...",
    footerBrandLabel: "Metronic Tailwind",
    preview: {
      sidebar: "#ffffff",
      navbar: "#fefefe",
      canvas: "#f9f9f9",
      card: "#ffffff",
      primary: "#1b84ff",
      accent: "#17c653",
      text: "#071437",
    },
    categoryOrder: [
      "Main",
      "Management",
      "Finance",
      "Network Infrastructure",
      "Access Networks",
      "Sales & Marketing",
      "Support",
      "Operations",
      "Services",
      "System",
      "Customer Portal",
    ],
    categoryLabels: {
      Main: "DASHBOARDS",
      Management: "USER & ACCOUNT",
      Finance: "FINANCE & BILLING",
      "Network Infrastructure": "NETWORK CORE",
      "Access Networks": "FIBER & ASSETS",
      "Sales & Marketing": "CRM & GROWTH",
      Support: "SUPPORT DESK",
      Operations: "OPERATIONS",
      Services: "APPS & APIS",
      System: "SYSTEM",
      "Customer Portal": "ACCOUNT",
    },
    menuLabels: {
      Dashboards: "Dashboards",
      "Administrative Management": "Identity & Access",
      "Customer Management": "Subscriber Accounts",
      Billing: "Billing & Invoices",
      "Wallet & Transfers": "Wallets & Settlement",
      "Inventory Management": "Assets & Stock",
      Settings: "Workspace Settings",
    },
    submenuLabels: {
      "/admin/users": "User Directory",
      "/admin/roles": "Roles & Permissions",
      "/customers/all": "Subscribers Overview",
      "/master-settings": "System Preferences",
    },
  },
]

export const UI_THEME_TEMPLATE_MAP: Record<UiThemeTemplateId, UiThemeTemplateConfig> =
  UI_THEME_TEMPLATES.reduce((acc, item) => {
    acc[item.id] = item
    return acc
  }, {} as Record<UiThemeTemplateId, UiThemeTemplateConfig>)

export function normalizeUiThemeTemplateId(raw?: string | null): UiThemeTemplateId {
  const val = String(raw || "").trim().toLowerCase() as UiThemeTemplateId
  if (val && UI_THEME_TEMPLATE_MAP[val]) return val
  return DEFAULT_UI_THEME_TEMPLATE_ID
}

export function getUiThemeTemplate(id?: string | null): UiThemeTemplateConfig {
  return UI_THEME_TEMPLATE_MAP[normalizeUiThemeTemplateId(id)]
}
