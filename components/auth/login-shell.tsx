"use client"

import type React from "react"
import { Suspense } from "react"
import { ShieldCheck, Sparkles, Layers, Cpu, BarChart3, Lock } from "lucide-react"
import { LoginForm } from "@/components/auth/login-form"
import { LoginBranding } from "@/components/auth/login-branding"
import { useThemeTemplate } from "@/contexts/ThemeTemplateContext"

function LoginFormWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center p-8 bg-card rounded-xl shadow-lg border w-full max-w-[440px] h-[350px]">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  )
}

export function LoginShell() {
  const { template, templateId } = useThemeTemplate()

  // 1. Default: Exact original Simul OSS BSS Login Page
  if (templateId === "simul-oss-bss") {
    return (
      <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 overflow-hidden">
        <div className="fixed inset-0 z-0 bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950 dark:to-green-950">
          <div className="absolute inset-0 opacity-10 dark:opacity-20">
            <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <pattern id="network-pattern" x="0" y="0" width="100" height="100" patternUnits="userSpaceOnUse">
                  <path
                    d="M50 0 L100 50 L50 100 L0 50 Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1"
                    className="text-primary"
                  />
                  <circle cx="50" cy="50" r="3" fill="currentColor" className="text-primary" />
                  <circle cx="0" cy="50" r="2" fill="currentColor" className="text-primary" />
                  <circle cx="100" cy="50" r="2" fill="currentColor" className="text-primary" />
                  <circle cx="50" cy="0" r="2" fill="currentColor" className="text-primary" />
                  <circle cx="50" cy="100" r="2" fill="currentColor" className="text-primary" />
                </pattern>
              </defs>
              <rect width="100%" height="100%" fill="url(#network-pattern)" />
            </svg>
          </div>
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute top-[40%] left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-blue-500/30 to-transparent animate-pulse delay-100" />
            <div className="absolute top-[70%] left-0 w-full h-0.5 bg-gradient-to-r from-transparent via-primary/30 to-transparent animate-pulse delay-200" />
          </div>
        </div>
        <LoginBranding />
        <div className="relative z-10">
          <LoginFormWrapper />
        </div>
      </div>
    )
  }

  // 2. Skote: Classic centered card with cobalt soft banner header
  if (templateId === "skote") {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-[#f8f8fb] dark:bg-[#222736]">
        <div className="w-full max-w-[450px] space-y-5">
          <div className="flex justify-center">
            <LoginBranding />
          </div>
          <div className="rounded-md overflow-hidden shadow-[0_0.75rem_1.5rem_rgba(18,38,63,0.08)] bg-card border border-border">
            <div className="bg-[#556ee6]/20 dark:bg-[#556ee6]/25 px-6 py-5 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#556ee6]">{template.loginTitle}</h2>
                <p className="text-xs text-[#556ee6]/85 mt-0.5">{template.loginSubtitle}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-[#556ee6] text-white flex items-center justify-center shadow-md">
                <Lock className="h-5 w-5" />
              </div>
            </div>
            <div className="p-2">
              <LoginFormWrapper />
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} {template.footerBrandLabel}
          </p>
        </div>
      </div>
    )
  }

  // 3. Velzon: Royal Navy #405189 angled corporate hero banner + overlapping card
  if (templateId === "velzon") {
    return (
      <div className="relative min-h-screen w-full flex flex-col items-center bg-[#f3f3f9] dark:bg-[#1a1d21] overflow-hidden">
        <div
          className="w-full h-[300px] flex flex-col items-center justify-start pt-10 px-4 text-white relative"
          style={{
            background: "linear-gradient(135deg, #405189 0%, #2a3760 65%, #0ab39c 145%)",
          }}
        >
          <div className="relative z-10 text-center">
            <div className="brightness-0 invert">
              <LoginBranding />
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-white/75 mt-1">
              Enterprise Operations &amp; Subscriber Portal
            </p>
          </div>
          <svg
            className="absolute bottom-0 left-0 w-full h-14 text-[#f3f3f9] dark:text-[#1a1d21]"
            preserveAspectRatio="none"
            viewBox="0 0 1440 120"
            fill="currentColor"
          >
            <path d="M0,40 C360,120 1080,0 1440,80 L1440,120 L0,120 Z" />
          </svg>
        </div>

        <div className="relative z-10 -mt-28 w-full max-w-[450px] px-4 pb-10">
          <LoginFormWrapper />
          <p className="text-center text-xs text-muted-foreground mt-5">
            © {new Date().getFullYear()} {template.footerBrandLabel}
          </p>
        </div>
      </div>
    )
  }

  // 4. Metronic Tailwind Demo 1: Precision dot-grid centered card
  if (templateId === "metronic") {
    return (
      <div
        className="min-h-screen w-full flex flex-col items-center justify-center p-4 bg-[#fefefe] dark:bg-[#0f1014]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(27, 132, 255, 0.14) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="w-full max-w-[440px] space-y-5">
          <div className="flex flex-col items-center">
            <LoginBranding />
          </div>
          <LoginFormWrapper />
          <p className="text-center text-xs text-muted-foreground">
            Protected Enterprise Sign-In • {template.footerBrandLabel}
          </p>
        </div>
      </div>
    )
  }

  // 5. Split-Screen Layouts: OneUI, Isomorphic, Materialize, Vuexy
  const splitStyles: Record<string, { panelBg: string; panelText: string; badgeBg: string; icon: React.ReactNode; headline: string; desc: string }> = {
    oneui: {
      panelBg: "bg-[#1f2937] text-white",
      panelText: "text-slate-300",
      badgeBg: "bg-[#0665d0]/25 text-blue-200 border border-[#0665d0]/40",
      icon: <ShieldCheck className="h-5 w-5 text-blue-400" />,
      headline: "Unified ISP Control Panel",
      desc: "Structured subscriber provisioning, billing automation, OLT telemetry, and inventory control in one reliable workspace.",
    },
    isomorphic: {
      panelBg: "bg-[#f8f8f8] dark:bg-[#111111] text-foreground border-r border-border",
      panelText: "text-muted-foreground",
      badgeBg: "bg-foreground text-background",
      icon: <Layers className="h-5 w-5" />,
      headline: "Modern Operations, Zero Clutter.",
      desc: "Minimalist monochrome precision built for high-velocity subscriber, billing, and network teams.",
    },
    materialize: {
      panelBg: "bg-gradient-to-br from-[#666cff] via-[#5a5fe0] to-[#3c41b5] text-white",
      panelText: "text-indigo-100",
      badgeBg: "bg-white/15 text-white border border-white/25",
      icon: <BarChart3 className="h-5 w-5 text-white" />,
      headline: "Smart CRM & Telecom Billing",
      desc: "Manage leads, fiber subscribers, revenue pipelines, and support tickets with Material Design clarity.",
    },
    vuexy: {
      panelBg: "bg-[#f8f7fa] dark:bg-[#25293c] text-foreground border-r border-border",
      panelText: "text-muted-foreground",
      badgeBg: "bg-[#7367f0]/15 text-[#7367f0] border border-[#7367f0]/30",
      icon: <Sparkles className="h-5 w-5 text-[#7367f0]" />,
      headline: "Next-Gen SaaS Workspace",
      desc: "Real-time subscriber analytics, automated invoicing, stock dispatch, and multi-branch control.",
    },
  }

  const split = splitStyles[templateId] || splitStyles.oneui

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-background">
      {/* Left Showcase Panel */}
      <div className={`hidden lg:flex lg:col-span-7 flex-col justify-between p-12 relative overflow-hidden ${split.panelBg}`}>
        <div className="relative z-10 flex items-center gap-3">
          <span className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-xs font-semibold ${split.badgeBg}`}>
            {split.icon}
            {template.name} Workspace
          </span>
        </div>

        <div className="relative z-10 max-w-xl space-y-5 my-auto">
          <h1 className="text-4xl font-bold tracking-tight leading-tight">
            {split.headline}
          </h1>
          <p className={`text-base leading-relaxed ${split.panelText}`}>
            {split.desc}
          </p>
          <div className="grid grid-cols-3 gap-3 pt-4">
            {[
              { icon: Cpu, label: "Live OLT / ACS" },
              { icon: BarChart3, label: "Smart Billing" },
              { icon: ShieldCheck, label: "Branch Security" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-current/15 bg-current/[0.04] p-3.5 flex items-center gap-2.5 text-xs font-medium"
              >
                <item.icon className="h-4 w-4 shrink-0 opacity-80" />
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`relative z-10 text-xs ${split.panelText}`}>
          © {new Date().getFullYear()} {template.footerBrandLabel}
        </div>
      </div>

      {/* Right Sign-In Column */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center p-6 sm:p-10 bg-card">
        <div className="w-full max-w-[430px] space-y-6">
          <div className="flex justify-center">
            <LoginBranding />
          </div>
          <LoginFormWrapper />
        </div>
      </div>
    </div>
  )
}
