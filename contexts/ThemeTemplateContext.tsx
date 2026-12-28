"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { apiRequest, getDynamicBaseUrl } from "@/lib/api"
import {
  DEFAULT_UI_LAYOUT_CONFIG,
  DEFAULT_UI_THEME_TEMPLATE_ID,
  getUiThemeTemplate,
  hexToHslTokens,
  normalizeUiLayoutConfig,
  normalizeUiThemeTemplateId,
  type UiLayoutConfig,
  type UiThemeTemplateConfig,
  type UiThemeTemplateId,
} from "@/lib/ui-theme-templates"

const STORAGE_TEMPLATE_KEY = "ui-theme-template"
const STORAGE_CONFIG_KEY = "ui-theme-config"

const INLINE_THEME_VARS = [
  "--theme-bg",
  "--theme-text",
  "--theme-card",
  "--theme-card-foreground",
  "--theme-border",
  "--theme-muted",
  "--theme-muted-foreground",
]

function applyTemplateAndLayoutToDom(templateId: UiThemeTemplateId, config: UiLayoutConfig) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.dataset.uiTemplate = templateId
  root.dataset.uiLayout = config.layoutMode
  root.dataset.uiWidth = config.contentWidth
  root.dataset.uiFontSize = config.fontSize
  root.dataset.uiDensity = config.density

  if (config.radiusScale && config.radiusScale !== "template") {
    root.dataset.uiRadius = config.radiusScale
  } else {
    delete root.dataset.uiRadius
  }

  if (config.sidebarTone && config.sidebarTone !== "template") {
    root.dataset.uiSidebarTone = config.sidebarTone
  } else {
    delete root.dataset.uiSidebarTone
  }

  if (config.cardStyle && config.cardStyle !== "template") {
    root.dataset.uiCardStyle = config.cardStyle
  } else {
    delete root.dataset.uiCardStyle
  }

  if (templateId === DEFAULT_UI_THEME_TEMPLATE_ID) {
    const isDark = root.classList.contains("dark")
    if (isDark) {
      root.style.setProperty("--theme-bg", "#0b1120")
      root.style.setProperty("--theme-text", "#f9fafb")
      root.style.setProperty("--theme-card", "#1e293b")
      root.style.setProperty("--theme-card-foreground", "#f9fafb")
      root.style.setProperty("--theme-border", "#334155")
      root.style.setProperty("--theme-muted", "#334155")
      root.style.setProperty("--theme-muted-foreground", "#94a3b8")
      document.body.style.backgroundColor = "#0b1120"
      document.body.style.color = "#f9fafb"
    } else {
      root.style.setProperty("--theme-bg", "#f9fafb")
      root.style.setProperty("--theme-text", "#111827")
      root.style.setProperty("--theme-card", "#ffffff")
      root.style.setProperty("--theme-card-foreground", "#111827")
      root.style.setProperty("--theme-border", "#e2e8f0")
      root.style.setProperty("--theme-muted", "#f1f5f9")
      root.style.setProperty("--theme-muted-foreground", "#64748b")
      document.body.style.backgroundColor = "#f9fafb"
      document.body.style.color = "#111827"
    }
  } else {
    for (const key of INLINE_THEME_VARS) {
      root.style.removeProperty(key)
    }
    document.body.style.backgroundColor = ""
    document.body.style.color = ""
  }

  // Optional custom Primary & Accent color overrides
  const primaryHsl = config.primaryColor ? hexToHslTokens(config.primaryColor) : null
  if (primaryHsl) {
    root.style.setProperty("--primary", primaryHsl)
    root.style.setProperty("--ring", primaryHsl)
  } else {
    root.style.removeProperty("--primary")
    root.style.removeProperty("--ring")
  }

  const accentHsl = config.accentColor ? hexToHslTokens(config.accentColor) : null
  if (accentHsl) {
    root.style.setProperty("--secondary", accentHsl)
  } else {
    root.style.removeProperty("--secondary")
  }

  // Optional custom Font Family override
  if (config.fontFamily && config.fontFamily !== "template") {
    document.body.style.setProperty("font-family", `"${config.fontFamily}", "Inter", sans-serif`, "important")
  } else {
    document.body.style.removeProperty("font-family")
  }
}

interface ThemeTemplateContextValue {
  templateId: UiThemeTemplateId
  savedTemplateId: UiThemeTemplateId
  template: UiThemeTemplateConfig
  layoutConfig: UiLayoutConfig
  savedLayoutConfig: UiLayoutConfig
  effectiveSidebarTone: "light" | "dark" | "brand"
  isPreviewing: boolean
  loading: boolean
  saving: boolean
  previewTemplate: (id: UiThemeTemplateId) => void
  previewLayoutConfig: (patch: Partial<UiLayoutConfig>) => void
  resetLayoutOverrides: () => void
  cancelPreview: () => void
  saveTemplate: (id?: UiThemeTemplateId, configOverride?: UiLayoutConfig) => Promise<void>
  refreshTemplate: () => Promise<void>
}

const ThemeTemplateContext = createContext<ThemeTemplateContextValue>({
  templateId: DEFAULT_UI_THEME_TEMPLATE_ID,
  savedTemplateId: DEFAULT_UI_THEME_TEMPLATE_ID,
  template: getUiThemeTemplate(DEFAULT_UI_THEME_TEMPLATE_ID),
  layoutConfig: DEFAULT_UI_LAYOUT_CONFIG,
  savedLayoutConfig: DEFAULT_UI_LAYOUT_CONFIG,
  effectiveSidebarTone: "light",
  isPreviewing: false,
  loading: false,
  saving: false,
  previewTemplate: () => {},
  previewLayoutConfig: () => {},
  resetLayoutOverrides: () => {},
  cancelPreview: () => {},
  saveTemplate: async () => {},
  refreshTemplate: async () => {},
})

export function ThemeTemplateProvider({ children }: { children: React.ReactNode }) {
  const [savedTemplateId, setSavedTemplateId] = useState<UiThemeTemplateId>(DEFAULT_UI_THEME_TEMPLATE_ID)
  const [savedLayoutConfig, setSavedLayoutConfig] = useState<UiLayoutConfig>(DEFAULT_UI_LAYOUT_CONFIG)
  const [previewTemplateId, setPreviewTemplateId] = useState<UiThemeTemplateId | null>(null)
  const [previewConfig, setPreviewConfig] = useState<UiLayoutConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const activeTemplateId = previewTemplateId ?? savedTemplateId
  const activeLayoutConfig = previewConfig ?? savedLayoutConfig
  const activeTemplate = useMemo(() => getUiThemeTemplate(activeTemplateId), [activeTemplateId])

  const effectiveSidebarTone: "light" | "dark" | "brand" =
    activeLayoutConfig.sidebarTone !== "template"
      ? activeLayoutConfig.sidebarTone
      : activeTemplate.sidebarTone

  const refreshTemplate = useCallback(async () => {
    try {
      const domain = typeof window !== "undefined" ? window.location.hostname : ""
      const qs = domain ? `?domain=${encodeURIComponent(domain)}` : ""
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const urls = [
        `${base}/secure-settings/theme-template/public${qs}`,
        `/api/secure-settings/theme-template/public${qs}`,
      ]
      let resolvedId: UiThemeTemplateId | null = null
      let resolvedCfg: UiLayoutConfig | null = null

      for (const url of urls) {
        try {
          const res = await fetch(url, { credentials: "include" })
          if (res.ok) {
            const json = await res.json()
            if (json?.templateId) {
              resolvedId = normalizeUiThemeTemplateId(json.templateId)
              resolvedCfg = normalizeUiLayoutConfig(json.layoutConfig)
              break
            }
          }
        } catch {
          // try next endpoint
        }
      }

      if (resolvedId) {
        setSavedTemplateId(resolvedId)
        const cfg = resolvedCfg || DEFAULT_UI_LAYOUT_CONFIG
        setSavedLayoutConfig(cfg)
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_TEMPLATE_KEY, resolvedId)
          localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(cfg))
        }
      }
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const cachedTpl = localStorage.getItem(STORAGE_TEMPLATE_KEY)
      const cachedCfgRaw = localStorage.getItem(STORAGE_CONFIG_KEY)
      const normalizedTpl = cachedTpl ? normalizeUiThemeTemplateId(cachedTpl) : DEFAULT_UI_THEME_TEMPLATE_ID
      let normalizedCfg = DEFAULT_UI_LAYOUT_CONFIG
      if (cachedCfgRaw) {
        try {
          normalizedCfg = normalizeUiLayoutConfig(JSON.parse(cachedCfgRaw))
        } catch {
          // ignore
        }
      }
      setSavedTemplateId(normalizedTpl)
      setSavedLayoutConfig(normalizedCfg)
      applyTemplateAndLayoutToDom(normalizedTpl, normalizedCfg)
    }
    refreshTemplate()
  }, [refreshTemplate])

  useEffect(() => {
    applyTemplateAndLayoutToDom(activeTemplateId, activeLayoutConfig)

    const onThemeChange = () => applyTemplateAndLayoutToDom(activeTemplateId, activeLayoutConfig)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_TEMPLATE_KEY && e.newValue) {
        setSavedTemplateId(normalizeUiThemeTemplateId(e.newValue))
        setPreviewTemplateId(null)
      }
      if (e.key === STORAGE_CONFIG_KEY && e.newValue) {
        try {
          setSavedLayoutConfig(normalizeUiLayoutConfig(JSON.parse(e.newValue)))
          setPreviewConfig(null)
        } catch {
          // ignore
        }
      }
    }

    window.addEventListener("themechange", onThemeChange)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener("themechange", onThemeChange)
      window.removeEventListener("storage", onStorage)
    }
  }, [activeTemplateId, activeLayoutConfig])

  const previewTemplate = useCallback((id: UiThemeTemplateId) => {
    setPreviewTemplateId(normalizeUiThemeTemplateId(id))
  }, [])

  const previewLayoutConfig = useCallback(
    (patch: Partial<UiLayoutConfig>) => {
      setPreviewConfig((prev) => normalizeUiLayoutConfig({ ...(prev ?? savedLayoutConfig), ...patch }))
    },
    [savedLayoutConfig]
  )

  const resetLayoutOverrides = useCallback(() => {
    setPreviewConfig({ ...DEFAULT_UI_LAYOUT_CONFIG })
  }, [])

  const cancelPreview = useCallback(() => {
    setPreviewTemplateId(null)
    setPreviewConfig(null)
  }, [])

  const saveTemplate = useCallback(
    async (id?: UiThemeTemplateId, configOverride?: UiLayoutConfig) => {
      const targetId = normalizeUiThemeTemplateId(id ?? activeTemplateId)
      const targetConfig = normalizeUiLayoutConfig(configOverride ?? activeLayoutConfig)
      setSaving(true)
      try {
        await apiRequest("/secure-settings/theme-template", {
          method: "PUT",
          body: JSON.stringify({ templateId: targetId, layoutConfig: targetConfig }),
        })
        setSavedTemplateId(targetId)
        setSavedLayoutConfig(targetConfig)
        setPreviewTemplateId(null)
        setPreviewConfig(null)
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_TEMPLATE_KEY, targetId)
          localStorage.setItem(STORAGE_CONFIG_KEY, JSON.stringify(targetConfig))
        }
        applyTemplateAndLayoutToDom(targetId, targetConfig)
      } finally {
        setSaving(false)
      }
    },
    [activeTemplateId, activeLayoutConfig]
  )

  const isPreviewing = useMemo(() => {
    if (previewTemplateId !== null && previewTemplateId !== savedTemplateId) return true
    if (previewConfig !== null && JSON.stringify(previewConfig) !== JSON.stringify(savedLayoutConfig)) return true
    return false
  }, [previewTemplateId, savedTemplateId, previewConfig, savedLayoutConfig])

  const value = useMemo<ThemeTemplateContextValue>(
    () => ({
      templateId: activeTemplateId,
      savedTemplateId,
      template: activeTemplate,
      layoutConfig: activeLayoutConfig,
      savedLayoutConfig,
      effectiveSidebarTone,
      isPreviewing,
      loading,
      saving,
      previewTemplate,
      previewLayoutConfig,
      resetLayoutOverrides,
      cancelPreview,
      saveTemplate,
      refreshTemplate,
    }),
    [
      activeTemplateId,
      savedTemplateId,
      activeTemplate,
      activeLayoutConfig,
      savedLayoutConfig,
      effectiveSidebarTone,
      isPreviewing,
      loading,
      saving,
      previewTemplate,
      previewLayoutConfig,
      resetLayoutOverrides,
      cancelPreview,
      saveTemplate,
      refreshTemplate,
    ]
  )

  return <ThemeTemplateContext.Provider value={value}>{children}</ThemeTemplateContext.Provider>
}

export function useThemeTemplate() {
  return useContext(ThemeTemplateContext)
}
