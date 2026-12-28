// app/layout.tsx
import type React from "react";
import type { Metadata } from "next";
import "@/app/globals.css";
import "@/app/ui-theme-templates.css";
import { ThemeProvider } from "@/components/theme-provider";
import { ThemeTemplateProvider } from "@/contexts/ThemeTemplateContext";
import { Toaster } from "react-hot-toast";
import { WebSocketProvider } from "@/contexts/WebSocketContext";
import { BranchProvider } from "@/contexts/BranchContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { PlatformCustomizationProvider } from "@/contexts/PlatformCustomizationContext";
import { LicenseExpiredModal } from "@/components/license-expired-modal";
import { RootDashboardShell } from "@/components/layout/root-dashboard-shell";

export const metadata: Metadata = {
  title: "ISP Management Dashboard",
  description: "ISP Management Dashboard",
  generator: "Simulcast Technologies Pvt Ltd",
  applicationName: "ISP Manager",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* 
          Use a regular <script> tag via dangerouslySetInnerHTML instead of next/script.
          next/script with beforeInteractive inside <head> in the app router
          can cause SSR issues. A raw inline script is safe because it only
          runs in the browser when the HTML is parsed.
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (!theme) {
                    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                    localStorage.setItem('theme', theme);
                  }

                  var root = document.documentElement;
                  var uiTpl = localStorage.getItem('ui-theme-template') || 'simul-oss-bss';
                  root.dataset.uiTemplate = uiTpl;
                  try {
                    var cfgRaw = localStorage.getItem('ui-theme-config');
                    if (cfgRaw) {
                      var cfg = JSON.parse(cfgRaw);
                      if (cfg.layoutMode) root.dataset.uiLayout = cfg.layoutMode;
                      if (cfg.contentWidth) root.dataset.uiWidth = cfg.contentWidth;
                      if (cfg.fontSize) root.dataset.uiFontSize = cfg.fontSize;
                      if (cfg.density) root.dataset.uiDensity = cfg.density;
                      if (cfg.radiusScale && cfg.radiusScale !== 'template') root.dataset.uiRadius = cfg.radiusScale;
                      if (cfg.sidebarTone && cfg.sidebarTone !== 'template') root.dataset.uiSidebarTone = cfg.sidebarTone;
                      if (cfg.cardStyle && cfg.cardStyle !== 'template') root.dataset.uiCardStyle = cfg.cardStyle;
                    }
                  } catch (ce) {}
                  var isDefaultTpl = uiTpl === 'simul-oss-bss';
                  if (theme === 'dark') {
                    root.classList.add('dark');
                    root.style.colorScheme = 'dark';
                    if (isDefaultTpl) {
                      root.style.setProperty('--theme-bg', '#0b1120');
                      root.style.setProperty('--theme-text', '#f9fafb');
                      root.style.setProperty('--theme-card', '#1e293b');
                      root.style.setProperty('--theme-card-foreground', '#f9fafb');
                      root.style.setProperty('--theme-border', '#334155');
                      root.style.setProperty('--theme-muted', '#334155');
                      root.style.setProperty('--theme-muted-foreground', '#94a3b8');
                    }
                  } else {
                    root.classList.remove('dark');
                    root.style.colorScheme = 'light';
                    if (isDefaultTpl) {
                      root.style.setProperty('--theme-bg', '#f9fafb');
                      root.style.setProperty('--theme-text', '#111827');
                      root.style.setProperty('--theme-card', '#ffffff');
                      root.style.setProperty('--theme-card-foreground', '#111827');
                      root.style.setProperty('--theme-border', '#e2e8f0');
                      root.style.setProperty('--theme-muted', '#f1f5f9');
                      root.style.setProperty('--theme-muted-foreground', '#64748b');
                    }
                  }
                } catch (e) {
                  console.error('Theme detection failed:', e);
                }
              })();
            `,
          }}
        />
        <link
          rel="stylesheet"
          href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
          integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY="
          crossOrigin=""
        />
      </head>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <ThemeTemplateProvider>
          <AuthProvider>
            <PlatformCustomizationProvider>
            <WebSocketProvider>
              <BranchProvider>
                <RootDashboardShell>{children}</RootDashboardShell>
              </BranchProvider>
              <LicenseExpiredModal />
              <Toaster
                position="top-right"
                toastOptions={{
                  style: {
                    background: "var(--theme-card)",
                    color: "var(--theme-card-foreground)",
                    border: "1px solid var(--theme-border)",
                  },
                  success: {
                    iconTheme: {
                      primary: "#10b981",
                      secondary: "white",
                    },
                  },
                  error: {
                    iconTheme: {
                      primary: "#ef4444",
                      secondary: "white",
                    },
                  },
                }}
              />
            </WebSocketProvider>
            </PlatformCustomizationProvider>
          </AuthProvider>
          </ThemeTemplateProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
