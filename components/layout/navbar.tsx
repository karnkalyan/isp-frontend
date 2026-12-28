"use client";

import type React from "react";
import { useState, useEffect, useRef } from "react";
import { Menu, Search, X, Headset, QrCode } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserNav } from "@/components/layout/user-nav";
import { SearchModal } from "@/components/layout/search-modal";
import { MessagesDropdown } from "@/components/layout/messages-dropdown";
import { NotificationsDropdown } from "@/components/layout/notifications-dropdown";
import { TasksDropdown } from "@/components/layout/tasks-dropdown";
import { TicketsDropdown } from "@/components/layout/tickets-dropdown";
import { InquiryDialog } from "@/components/layout/inquery";
import { BranchSwitcher } from "@/components/layout/branch-switcher";
import { NavbarWalletBadge } from "@/components/layout/navbar-wallet-badge";
import { NavbarSmsCreditBadge } from "@/components/layout/navbar-sms-credit-badge";
import { NavbarLicenseBadge } from "@/components/layout/navbar-license-badge";
import { NepalPayQrModal, useNepalPayStatus } from "@/components/payments/nepalpay-qr-modal";
import { useAuth } from "@/contexts/AuthContext";
import { useBranch } from "@/contexts/BranchContext";
import { useThemeTemplate } from "@/contexts/ThemeTemplateContext";
import { apiRequest } from "@/lib/api";
import { getDefaultVoipProvider } from "@/lib/voip";
import { useWebSocket } from "@/contexts/WebSocketContext";

interface NavbarProps {
  onMenuClick: () => void;
}

export function Navbar({ onMenuClick }: NavbarProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [inquiryDialogOpen, setInquiryDialogOpen] = useState(false);
  const [walletQrOpen, setWalletQrOpen] = useState(false);
  const { user } = useAuth();
  const { branches } = useBranch();
  const { template, templateId } = useThemeTemplate();
  const isDefaultTemplate = templateId === "simul-oss-bss";
  const nepalPayStatus = useNepalPayStatus(user?.branchId ?? null);
  const [activeCallsCount, setActiveCallsCount] = useState(0);
  const [voipConfigured, setVoipConfigured] = useState(false);
  const [voipProvider, setVoipProvider] = useState<"yeastar" | "asterisk" | null>(null);
  const activeAsteriskCallIdsRef = useRef<Set<string>>(new Set());
  const { on } = useWebSocket();
  const roleName = typeof user?.role === "string" ? user.role : user?.role?.name;
  const normalizedRole = String(roleName || "").toLowerCase();
  const isCustomer = normalizedRole === "customer";
  const isGlobalRole = Boolean(user?.isPlatformSuperAdmin) || [
    "administrator",
    "admin",
    "super admin",
    "superadmin",
    "isp_admin",
    "isp admin",
    "global manager",
    "global admin",
  ].includes(normalizedRole) || normalizedRole.startsWith("global ");
  const showMobileBranchSwitcher = Boolean(!isCustomer && !isGlobalRole && branches.length > 1);
  const assignedExtension = String(user?.yeastarExt || user?.extId || "").trim();

  useEffect(() => {
    setMounted(true);
  }, []);

  // Keyboard shortcut for search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setSearchModalOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Check active calls and open inquiry on realtime call events
  useEffect(() => {
    // Wait for auth hydration so a customer is never briefly treated as staff.
    if (!user) return;
    // Customer accounts never use the PBX controls. Avoid probing Yeastar from
    // every customer portal page (including the dashboard and chat).
    if (isCustomer) {
      setVoipConfigured(false);
      setActiveCallsCount(0);
      return;
    }
    let alive = true;
    const checkVoipStatus = async (): Promise<{ configured: boolean; provider: "yeastar" | "asterisk" | null }> => {
      try {
        const provider = await getDefaultVoipProvider().catch(() => null);
        const configured = Boolean(provider);

        if (alive) {
          setVoipConfigured(configured);
          setVoipProvider(provider);
        }
        return { configured, provider };
      } catch {
        if (alive) {
          setVoipConfigured(false);
          setVoipProvider(null);
        }
        return { configured: false, provider: null };
      }
    };

    const checkActiveCalls = async (configured: boolean, provider: "yeastar" | "asterisk" | null) => {
      if (!configured || !provider || !assignedExtension) {
        activeAsteriskCallIdsRef.current.clear();
        setActiveCallsCount(0);
        return;
      }
      try {
        const endpoint =
          provider === "asterisk"
            ? "/asterisk/calls/my-extension"
            : "/yeaster/calls/my-extension";
        const response = await apiRequest<any>(endpoint, { method: "GET", suppressToast: true }).catch(() => null);
        const callIds = (response?.data?.calllist || []).flatMap((item: any) =>
          (item.numbercalls || []).map((c: any) => String(c.callid || ""))
        ).filter(Boolean);
        activeAsteriskCallIdsRef.current = new Set(callIds);
        if (alive) setActiveCallsCount(callIds.length);
      } catch (error) {
        console.error("Failed to fetch active calls:", error);
        if (alive) setActiveCallsCount(0);
      }
    };

    checkVoipStatus().then(({ configured, provider }) => checkActiveCalls(configured, provider));

    const handleCallEvent = (event: any) => {
      const eventType = String(event?.eventType || event?.data?.event || "").toLowerCase();
      if (!["callstatus", "newcdr", "forward", "tranfer", "transfer", "callfailed"].includes(eventType)) return;

      const members = event?.data?.members || [];
      const isForMe = assignedExtension && members.some((member: any) =>
        String(member.ext?.number || "") === assignedExtension ||
        String(member.inbound?.to || "") === assignedExtension ||
        String(member.inbound?.callpath || "") === assignedExtension ||
        String(member.outbound?.from || "") === assignedExtension ||
        String(member.outbound?.to || "") === assignedExtension
      );
      if (!isForMe) return;

      const statuses = members.flatMap((member: any) => [
        member.ext?.memberstatus,
        member.inbound?.memberstatus,
        member.outbound?.memberstatus,
      ].filter(Boolean));
      const ended = eventType === "newcdr" || statuses.some((status: string) => String(status).toUpperCase() === "BYE");
      const callId = String(event?.data?.callid || "");
      if (callId) {
        if (ended) activeAsteriskCallIdsRef.current.delete(callId);
        else activeAsteriskCallIdsRef.current.add(callId);
        setActiveCallsCount(activeAsteriskCallIdsRef.current.size);
      } else {
        setActiveCallsCount(prev => ended ? Math.max(0, prev - 1) : Math.max(1, prev));
      }
      setVoipProvider("yeastar");
      setVoipConfigured(true);
      if (!ended) setInquiryDialogOpen(true);
    };

    const matchesAsteriskExtension = (payload: any) => {
      if (!assignedExtension) return false;
      const caller = String(payload?.caller || payload?.from || payload?.CallerIDNum || "").trim();
      const called = String(payload?.called || payload?.to || payload?.Exten || payload?.ConnectedLineNum || "").trim();
      const ext = String(payload?.extension || "").trim();
      const channel = String(payload?.channel || payload?.Channel || "").trim();
      const channel2 = String(payload?.channel2 || payload?.Channel2 || "").trim();
      const extRegex = new RegExp(`(^|[/:@-])${assignedExtension.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([@:-]|$)`);
      return (
        caller === assignedExtension ||
        called === assignedExtension ||
        ext === assignedExtension ||
        extRegex.test(channel) ||
        extRegex.test(channel2)
      );
    };

    const handleAsteriskCallEvent = (event: any, ended = false) => {
      const payload = event?.data || event || {};
      const callId = String(payload?.uniqueid || payload?.callid || payload?.channel || "").trim();

      if (ended) {
        const hadCall = callId && activeAsteriskCallIdsRef.current.has(callId);
        if (!hadCall && !matchesAsteriskExtension(payload)) return;
        if (callId) activeAsteriskCallIdsRef.current.delete(callId);
        setActiveCallsCount(activeAsteriskCallIdsRef.current.size);
        return;
      }

      if (!matchesAsteriskExtension(payload)) return;
      if (callId) activeAsteriskCallIdsRef.current.add(callId);
      setVoipProvider("asterisk");
      setVoipConfigured(true);
      setActiveCallsCount(Math.max(1, activeAsteriskCallIdsRef.current.size));
      setInquiryDialogOpen(true);
    };

    const unsubscribeStatus = on("yeastar.call.status", handleCallEvent);
    const unsubscribeEvent = on("yeastar.event", handleCallEvent);
    const unsubscribeAstStart = on("asterisk.call.start", (e: any) => handleAsteriskCallEvent(e, false));
    const unsubscribeAstAnswer = on("asterisk.call.answered", (e: any) => handleAsteriskCallEvent(e, false));
    const unsubscribeAstEnd = on("asterisk.call.end", (e: any) => handleAsteriskCallEvent(e, true));

    return () => {
      alive = false;
      unsubscribeStatus();
      unsubscribeEvent();
      unsubscribeAstStart();
      unsubscribeAstAnswer();
      unsubscribeAstEnd();
    };
  }, [on, assignedExtension, isCustomer, user?.id]);

  const handleOpenChange = (open: boolean) => {
    setSearchModalOpen(open);
    if (!open) setSearchQuery("");
  };

  // Derive styles from resolvedTheme — no MutationObserver needed.
  // During SSR / before mount, default to light so server & client match.
  const isDark = mounted && resolvedTheme === "dark";

  const headerStyle: React.CSSProperties = {
    background: isDark
      ? "linear-gradient(to right, rgba(13, 17, 31, 0.8), rgba(20, 24, 44, 0.8))"
      : "linear-gradient(to right, rgba(255, 255, 255, 0.8), rgba(240, 245, 255, 0.8))",
    backdropFilter: "blur(16px)",
    WebkitBackdropFilter: "blur(16px)",
    borderBottom: isDark
      ? "1px solid rgba(255, 255, 255, 0.05)"
      : "1px solid rgba(0, 0, 0, 0.05)",
    boxShadow: isDark
      ? "0 4px 30px rgba(0, 0, 0, 0.1)"
      : "0 4px 30px rgba(0, 0, 0, 0.05)",
  };

  return (
    <>
      <header
        className="app-navbar sticky top-0 z-40 w-full glass-navbar"
        style={isDefaultTemplate ? headerStyle : undefined}
        suppressHydrationWarning
      >
        <div className="flex h-14 items-center px-2.5 sm:px-4 gap-1.5">
          <div className="flex items-center gap-1.5 md:gap-4 shrink-0">
            <Button variant="ghost" size="icon" onClick={onMenuClick} aria-label="Toggle menu" className={isCustomer ? "hidden md:inline-flex" : ""}>
              <Menu className="h-5 w-5" />
            </Button>
          </div>

          {/* Search */}
          <div className={`${showSearch ? "flex" : "hidden md:flex"} flex-1 items-center px-1.5 md:px-4 max-w-md ml-1 md:ml-4`}>
            <div className="relative w-full group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors duration-200" />
              <Input
                type="search"
                placeholder={template.searchPlaceholder || "Search customers, invoices, devices..."}
                className="w-full h-9 rounded-full pl-10 pr-12 focus-visible:ring-primary/50 border-border/50 bg-background/30 backdrop-blur-sm transition-all duration-200 group-hover:bg-background/50 group-hover:border-primary/30"
                onClick={() => setSearchModalOpen(true)}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && setSearchModalOpen(true)}
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute right-10 top-1/2 -translate-y-1/2 h-7 w-7 opacity-70 hover:opacity-100"
                  onClick={() => setSearchQuery("")}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              )}
              <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 hidden md:inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                <span className="text-xs">⌘</span>K
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2 ml-auto min-w-0">
            {!isCustomer && <span className="hidden sm:inline-flex"><NavbarLicenseBadge /></span>}
            {!isCustomer && <NavbarWalletBadge />}
            {!isCustomer && nepalPayStatus.enabled && nepalPayStatus.configured && nepalPayStatus.showInBranch && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setWalletQrOpen(true)}
                  className="h-8 gap-1.5 border-red-200 bg-red-50/70 text-red-700 hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60"
                  title="Generate NEPALPAY QR & Top-Up Wallet"
                >
                  <QrCode className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline text-xs font-medium">QR Top-Up</span>
                </Button>
                <NepalPayQrModal
                  open={walletQrOpen}
                  onOpenChange={setWalletQrOpen}
                  purpose="WALLET_TOPUP"
                  branchId={nepalPayStatus.branchId ?? user?.branchId ?? null}
                  branchName={nepalPayStatus.branchName ?? null}
                  allowManualConfirm={false}
                  onSuccess={() => {
                    window.location.reload();
                  }}
                />
              </>
            )}
            {!isCustomer && <NavbarSmsCreditBadge />}
            {!isCustomer && !isGlobalRole && (
              <BranchSwitcher className="hidden lg:flex" />
            )}
            
            {/* Inquiry Button */}
            {(voipConfigured || Boolean(assignedExtension)) && (
              <Button
                variant="ghost"
                size="icon"
                className="hidden md:flex relative"
                onClick={() => setInquiryDialogOpen(true)}
                aria-label="Call Inquiry"
                title="Call Inquiry"
              >
                <Headset className="h-5 w-5" />
                {activeCallsCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-80" />
                    <span className="relative inline-flex rounded-full h-4 w-4 bg-red-600 text-[9px] text-white items-center justify-center">
                      {activeCallsCount > 9 ? "9+" : activeCallsCount}
                    </span>
                  </span>
                )}
              </Button>
            )}

            {/* Mobile search toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setShowSearch(!showSearch)}
              aria-label={showSearch ? "Close search" : "Open search"}
            >
              {showSearch ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </Button>

             {!isCustomer && <TasksDropdown className="hidden md:flex" />}
            {!isCustomer && <TicketsDropdown className="hidden md:flex" />}
            {!isCustomer && <MessagesDropdown className="hidden md:flex" />}
            {!isCustomer && <NotificationsDropdown className="hidden md:flex" />}
            <ThemeToggle />
            <UserNav />
          </div>
        </div>
        {showMobileBranchSwitcher && (
          <div className="flex lg:hidden items-center justify-between gap-2 px-3 py-1.5 border-t border-border/40 bg-background/50">
            <span className="text-[11px] font-medium text-muted-foreground shrink-0">Branch:</span>
            <BranchSwitcher className="flex-1 min-w-0" triggerClassName="w-full h-8 text-xs" />
          </div>
        )}
      </header>

      <SearchModal open={searchModalOpen} onOpenChange={handleOpenChange} initialQuery={searchQuery} />

      {(voipConfigured || Boolean(assignedExtension)) && (
        <InquiryDialog
          open={inquiryDialogOpen}
          onOpenChange={setInquiryDialogOpen}
          onCallsCountChange={setActiveCallsCount}
        />
      )}
    </>
  );
}
