"use client"

import React, { useState } from "react"
import { Check, Eye, ExternalLink, Loader2, Palette, RotateCcw, Save, Sparkles } from "lucide-react"
import toast from "react-hot-toast"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CardContainer } from "@/components/ui/card-container"
import { useThemeTemplate } from "@/contexts/ThemeTemplateContext"
import {
  DEFAULT_UI_THEME_TEMPLATE_ID,
  UI_THEME_TEMPLATES,
  type UiThemeTemplateConfig,
  type UiThemeTemplateId,
} from "@/lib/ui-theme-templates"

function TemplateWireframePreview({ tpl }: { tpl: UiThemeTemplateConfig }) {
  const { sidebar, navbar, canvas, card, primary, accent } = tpl.preview
  const isDarkSidebar = tpl.sidebarTone !== "light"

  return (
    <div
      className="relative h-32 w-full overflow-hidden rounded-lg border border-border/70 select-none"
      style={{ backgroundColor: canvas }}
    >
      <div className="flex h-full w-full">
        {/* Mini Sidebar */}
        <div
          className="w-[26%] h-full p-2 flex flex-col gap-1.5 border-r"
          style={{
            backgroundColor: sidebar,
            borderColor: isDarkSidebar ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
          }}
        >
          <div
            className="h-2.5 w-10 rounded-sm"
            style={{ backgroundColor: isDarkSidebar ? "#ffffff" : primary, opacity: 0.9 }}
          />
          <div className="mt-1 space-y-1">
            <div
              className="h-2.5 w-full rounded-sm"
              style={{
                backgroundColor:
                  tpl.id === "vuexy" || tpl.id === "materialize"
                    ? primary
                    : isDarkSidebar
                      ? "rgba(255,255,255,0.18)"
                      : "rgba(0,0,0,0.08)",
              }}
            />
            <div
              className="h-2 w-4/5 rounded-sm"
              style={{ backgroundColor: isDarkSidebar ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" }}
            />
            <div
              className="h-2 w-3/4 rounded-sm"
              style={{ backgroundColor: isDarkSidebar ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" }}
            />
            <div
              className="h-2 w-4/5 rounded-sm"
              style={{ backgroundColor: isDarkSidebar ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)" }}
            />
          </div>
        </div>

        {/* Mini Main Area */}
        <div className="flex-1 flex flex-col">
          {/* Mini Navbar */}
          <div
            className="h-6 px-2.5 flex items-center justify-between border-b"
            style={{
              backgroundColor: navbar,
              borderColor: "rgba(0,0,0,0.06)",
            }}
          >
            <div className="h-2 w-16 rounded-full bg-slate-300/70" />
            <div className="flex items-center gap-1">
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: accent }} />
              <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: primary }} />
            </div>
          </div>

          {/* Mini Cards & Controls */}
          <div className="flex-1 p-2.5 space-y-2">
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-8 rounded p-1.5 border"
                  style={{
                    backgroundColor: card,
                    borderColor: "rgba(0,0,0,0.08)",
                  }}
                >
                  <div className="h-1.5 w-7 rounded bg-slate-300/70" />
                  <div
                    className="h-2 w-10 rounded mt-1"
                    style={{ backgroundColor: idx === 0 ? primary : idx === 1 ? accent : "#94a3b8", opacity: 0.8 }}
                  />
                </div>
              ))}
            </div>
            <div
              className="h-10 rounded p-1.5 border flex items-center justify-between gap-2"
              style={{
                backgroundColor: card,
                borderColor: "rgba(0,0,0,0.08)",
              }}
            >
              <div className="space-y-1 flex-1">
                <div className="h-1.5 w-20 rounded bg-slate-300/70" />
                <div className="h-1.5 w-28 rounded bg-slate-200/80" />
              </div>
              <div
                className="h-4 w-11 rounded-sm shrink-0"
                style={{ backgroundColor: primary }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function ThemeLayoutSelector() {
  const {
    templateId,
    savedTemplateId,
    isPreviewing,
    saving,
    previewTemplate,
    cancelPreview,
    saveTemplate,
  } = useThemeTemplate()

  const [savingId, setSavingId] = useState<UiThemeTemplateId | null>(null)

  const handleSave = async (id: UiThemeTemplateId) => {
    setSavingId(id)
    try {
      await saveTemplate(id)
      const label = UI_THEME_TEMPLATES.find((t) => t.id === id)?.name || id
      toast.success(`Default theme layout saved: ${label}. Applied across login and all pages.`)
    } catch (err: any) {
      toast.error(err?.message || "Failed to save theme layout")
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-5">
      <CardContainer
        title="Default UI Theme Layout & Design System"
        description="Select a complete application theme template saved to the database. Changes color schemes, sidebar layout, menu grouping & labels, inputs, buttons, cards, tables, and the Login page across all users."
        action={
          savedTemplateId !== DEFAULT_UI_THEME_TEMPLATE_ID ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={saving}
              onClick={() => handleSave(DEFAULT_UI_THEME_TEMPLATE_ID)}
              className="gap-1.5"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset to Simul OSS BSS
            </Button>
          ) : undefined
        }
      >
        <div className="space-y-5">
          {/* Active / Preview Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3.5">
            <div className="flex items-center gap-2.5 text-sm">
              <Palette className="h-4 w-4 text-primary shrink-0" />
              <div>
                <span className="text-muted-foreground">Saved Default Theme: </span>
                <span className="font-semibold">
                  {UI_THEME_TEMPLATES.find((t) => t.id === savedTemplateId)?.name || savedTemplateId}
                </span>
                {isPreviewing && (
                  <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                    <Sparkles className="h-3 w-3" />
                    Previewing: {UI_THEME_TEMPLATES.find((t) => t.id === templateId)?.name}
                  </span>
                )}
              </div>
            </div>

            {isPreviewing && (
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={cancelPreview} disabled={saving}>
                  Cancel Preview
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={saving}
                  onClick={() => handleSave(templateId)}
                  className="gap-1.5"
                >
                  {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Previewed Theme to Database
                </Button>
              </div>
            )}
          </div>

          {/* 8 Complete Theme Template Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {UI_THEME_TEMPLATES.map((tpl) => {
              const isSaved = savedTemplateId === tpl.id
              const isSelected = templateId === tpl.id
              const isSavingThis = savingId === tpl.id

              return (
                <div
                  key={tpl.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition-all ${
                    isSelected
                      ? "border-primary ring-2 ring-primary/25 bg-card"
                      : "border-border bg-card hover:border-primary/40"
                  }`}
                >
                  <div className="space-y-3">
                    <TemplateWireframePreview tpl={tpl} />

                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <h3 className="font-semibold text-sm">{tpl.name}</h3>
                          <Badge variant={isSaved ? "default" : "secondary"} className="text-[10px]">
                            {isSaved ? "Active (Saved)" : tpl.badge}
                          </Badge>
                        </div>
                        <p className="text-[11px] font-medium text-muted-foreground mt-0.5">
                          {tpl.tagline}
                        </p>
                      </div>
                      {tpl.referenceUrl && (
                        <a
                          href={tpl.referenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          title={`Reference: ${tpl.name}`}
                          className="text-muted-foreground hover:text-primary p-1 rounded"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>

                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {tpl.description}
                    </p>

                    {/* Color Palette Swatches */}
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {[
                        { label: "Sidebar", color: tpl.preview.sidebar },
                        { label: "Canvas", color: tpl.preview.canvas },
                        { label: "Primary", color: tpl.preview.primary },
                        { label: "Accent", color: tpl.preview.accent },
                      ].map((swatch) => (
                        <div
                          key={swatch.label}
                          title={`${swatch.label}: ${swatch.color}`}
                          className="flex items-center gap-1 rounded-full border border-border/70 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                        >
                          <span
                            className="h-2.5 w-2.5 rounded-full border border-black/15"
                            style={{ backgroundColor: swatch.color }}
                          />
                          <span>{swatch.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-4 pt-3 border-t border-border/60 flex items-center gap-2">
                    <Button
                      type="button"
                      variant={isSelected && !isSaved ? "secondary" : "outline"}
                      size="sm"
                      className="flex-1 gap-1.5 text-xs"
                      onClick={() => previewTemplate(tpl.id)}
                      disabled={saving}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {isSelected && !isSaved ? "Previewing" : "Live Preview"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1 gap-1.5 text-xs"
                      variant={isSaved ? "secondary" : "default"}
                      disabled={saving || isSaved}
                      onClick={() => handleSave(tpl.id)}
                    >
                      {isSavingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isSaved ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      {isSaved ? "Saved Default" : "Save Default"}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </CardContainer>
    </div>
  )
}
