"use client"

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react"
import { apiRequest, getDynamicBaseUrl } from "@/lib/api"
import {
  DEFAULT_UI_THEME_TEMPLATE_ID,
  getUiThemeTemplate,
  normalizeUiThemeTemplateId,
  type UiThemeTemplateConfig,
  type UiThemeTemplateId,
} from "@/lib/ui-theme-templates"

const STORAGE_KEY = "ui-theme-template"

const INLINE_THEME_VARS = [
  "--theme-bg",
  "--theme-text",
  "--theme-card",
  "--theme-card-foreground",
  "--theme-border",
  "--theme-muted",
  "--theme-muted-foreground",
]

function applyTemplateToDom(templateId: UiThemeTemplateId) {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.dataset.uiTemplate = templateId

  if (templateId === DEFAULT_UI_THEME_TEMPLATE_ID) {
    // Restore default Simul OSS BSS inline theme variables based on current light/dark class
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
    // Clear inline overrides so [data-ui-template="..."] CSS variables take full control
    for (const key of INLINE_THEME_VARS) {
      root.style.removeProperty(key)
    }
    document.body.style.backgroundColor = ""
    document.body.style.color = ""
  }
}

interface ThemeTemplateContextValue {
  templateId: UiThemeTemplateId
  savedTemplateId: UiThemeTemplateId
  template: UiThemeTemplateConfig
  isPreviewing: boolean
  loading: boolean
  saving: boolean
  previewTemplate: (id: UiThemeTemplateId) => void
  cancelPreview: () => void
  saveTemplate: (id: UiThemeTemplateId) => Promise<void>
  refreshTemplate: () => Promise<void>
}

const ThemeTemplateContext = createContext<ThemeTemplateContextValue>({
  templateId: DEFAULT_UI_THEME_TEMPLATE_ID,
  savedTemplateId: DEFAULT_UI_THEME_TEMPLATE_ID,
  template: getUiThemeTemplate(DEFAULT_UI_THEME_TEMPLATE_ID),
  isPreviewing: false,
  loading: false,
  saving: false,
  previewTemplate: () => {},
  cancelPreview: () => {},
  saveTemplate: async () => {},
  refreshTemplate: async () => {},
})

export function ThemeTemplateProvider({ children }: { children: React.ReactNode }) {
  const [savedTemplateId, setSavedTemplateId] = useState<UiThemeTemplateId>(DEFAULT_UI_THEME_TEMPLATE_ID)
  const [previewTemplateId, setPreviewTemplateId] = useState<UiThemeTemplateId | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const activeTemplateId = previewTemplateId ?? savedTemplateId

  const refreshTemplate = useCallback(async () => {
    try {
      const domain = typeof window !== "undefined" ? window.location.hostname : ""
      const qs = domain ? `?domain=${encodeURIComponent(domain)}` : ""
      const base = getDynamicBaseUrl().replace(/\/+$/, "")
      const urls = [`${base}/secure-settings/theme-template/public${qs}`, `/api/secure-settings/theme-template/public${qs}`]
      let resolved: UiThemeTemplateId | null = null

      for (const url of urls) {
        try {
          const res = await fetch(url, { credentials: "include" })
          if (res.ok) {
            const json = await res.json()
            if (json?.templateId) {
              resolved = normalizeUiThemeTemplateId(json.templateId)
              break
            }
          }
        } catch {
          // try next endpoint
        }
      }

      if (resolved) {
        setSavedTemplateId(resolved)
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_KEY, resolved)
        }
      }
    } finally {
      setLoading(false)
    }
  }, [])

  // Hydrate from localStorage immediately on mount, then fetch authoritative DB setting
  useEffect(() => {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem(STORAGE_KEY)
      if (cached) {
        const normalized = normalizeUiThemeTemplateId(cached)
        setSavedTemplateId(normalized)
        applyTemplateToDom(normalized)
      }
    }
    refreshTemplate()
  }, [refreshTemplate])

  // Apply active template to DOM whenever it changes or light/dark mode toggles
  useEffect(() => {
    applyTemplateToDom(activeTemplateId)

    const onThemeChange = () => applyTemplateToDom(activeTemplateId)
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        const next = normalizeUiThemeTemplateId(e.newValue)
        setSavedTemplateId(next)
        setPreviewTemplateId(null)
      }
    }

    window.addEventListener("themechange", onThemeChange)
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener("themechange", onThemeChange)
      window.removeEventListener("storage", onStorage)
    }
  }, [activeTemplateId])

  const previewTemplate = useCallback((id: UiThemeTemplateId) => {
    const normalized = normalizeUiThemeTemplateId(id)
    setPreviewTemplateId(normalized)
  }, [])

  const cancelPreview = useCallback(() => {
    setPreviewTemplateId(null)
  }, [])

  const saveTemplate = useCallback(async (id: UiThemeTemplateId) => {
    const normalized = normalizeUiThemeTemplateId(id)
    setSaving(true)
    try {
      await apiRequest("/secure-settings/theme-template", {
        method: "PUT",
        body: JSON.stringify({ templateId: normalized }),
      })
      setSavedTemplateId(normalized)
      setPreviewTemplateId(null)
      if (typeof window !== "undefined") {
        localStorage.setItem(STORAGE_KEY, normalized)
      }
      applyTemplateToDom(normalized)
    } finally {
      setSaving(false)
    }
  }, [])

  const value = useMemo<ThemeTemplateContextValue>(
    () => ({
      templateId: activeTemplateId,
      savedTemplateId,
      template: getUiThemeTemplate(activeTemplateId),
      isPreviewing: previewTemplateId !== null && previewTemplateId !== savedTemplateId,
      loading,
      saving,
      previewTemplate,
      cancelPreview,
      saveTemplate,
      refreshTemplate,
    }),
    [activeTemplateId, savedTemplateId, previewTemplateId, loading, saving, previewTemplate, cancelPreview, saveTemplate, refreshTemplate]
  )

  return <ThemeTemplateContext.Provider value={value}>{children}</ThemeTemplateContext.Provider>
}

export function useThemeTemplate() {
  return useContext(ThemeTemplateContext)
}
