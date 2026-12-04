import type { FieldDefinition, Collection } from "../content-model"
import type { ContentStatus, LocalizedValue } from "@/lib/api"
import type { DashboardLang } from "../i18n"
import { contentTransitions, approverTargets } from "@/lib/api"
import { fieldLabel as sharedFieldLabel, fieldHint as sharedFieldHint, statusLabel as sharedStatusLabel } from "../shared"

export const statusTone: Record<ContentStatus, "neutral" | "warning" | "success" | "brand"> =
  {
    DRAFT: "neutral",
    REVIEW: "warning",
    APPROVED: "brand",
    SCHEDULED: "brand",
    PUBLISHED: "success",
    UNPUBLISHED: "warning",
    ARCHIVED: "neutral",
  }

/** A stored value looks like { en?: string, ar?: string }. Trim, drop empties. */
export function asLocalized(v: unknown): LocalizedValue {
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>
    return { en: String(o.en ?? ""), ar: String(o.ar ?? "") }
  }
  return { en: v == null ? "" : String(v), ar: "" }
}

/** A stored value looks like { en?: string, ar?: string }. Trim, drop empties. */
export function asSeo(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? { ...v as Record<string, unknown> } : {}
}

/** Create an empty data object with all fields initialized to empty values. */
export function emptyData(fields: FieldDefinition[]): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const f of fields) out[f.key] = f.localized ? { en: "", ar: "" } : ""
  return out
}

/** Derive the English/RTL title from a localized title field. */
export function deriveTitle(
  data: Record<string, unknown>,
  pick: (en: string, ar: string) => string,
): string {
  const title = asLocalized(data.title)
  return title.en || title.ar || pick("Untitled content", "عنوان المحتوى")
}

/** Validate that all required fields are present for the current language. */
export function validateRequired(
  collection: Collection,
  data: Record<string, unknown>,
  lang: "en" | "ar",
  t: (key: string, params?: Record<string, string | number>) => string,
  fieldLabel: (f: FieldDefinition, lang: DashboardLang) => string,
): string | null {
  for (const f of collection.fields) {
    if (!f.required) continue
    const value = data[f.key]
    if (f.localized) {
      const loc = asLocalized(value)
      if (!loc.en?.trim() && !loc.ar?.trim()) {
        return t("editor.fieldRequired", { field: fieldLabel(f, lang) })
      }
    } else {
      if (!String(value ?? "").trim()) {
        return t("editor.fieldRequired", { field: fieldLabel(f, lang) })
      }
    }
  }
  return null
}

/** Check if all required localized fields are filled for a given locale. */
export function languageComplete(
  collection: Collection,
  data: Record<string, unknown>,
  locale: "en" | "ar",
): boolean {
  const localizedRequired = collection.fields.filter((f) => f.localized && f.required)
  if (localizedRequired.length === 0) return false
  return localizedRequired.every((f) => asLocalized(data[f.key])[locale]?.trim() ?? false)
}

/** Get the allowed transitions for the current status. */
export function getTransitions(status: ContentStatus): ContentStatus[] {
  return contentTransitions[status] ?? []
}

/** Check if a transition target requires an approver role. */
export function isApproverAction(to: ContentStatus): boolean {
  return approverTargets.includes(to)
}

/** Format a date-time-local value to ISO string, or return null if empty. */
export function toIsoOrNull(value: string): string | null {
  if (!value) return null
  return new Date(value).toISOString()
}

// Re-export from shared module
export const fieldLabel = sharedFieldLabel
export const fieldHint = sharedFieldHint
export const statusLabel = sharedStatusLabel