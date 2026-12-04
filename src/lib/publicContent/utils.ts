import type { LocalizedValue } from "../api"
import { cases as staticCases } from "../../content/data"
import type { PublicContentItem } from "../api"
import type { Lang } from "./types"

/**
 * Extract a localized value from a CMS field.
 *
 * CMS fields are stored as { en?: string, ar?: string } objects. This helper
 * prefers the requested language, falls back to the other language, then to
 * the raw string if it's not an object.
 */
export function localized(value: unknown, lang: Lang): string | undefined {
  if (typeof value === "string") return value || undefined

  if (!value || typeof value !== "object") return undefined

  const source = value as LocalizedValue

  const preferred =
    lang === "ar" ? (source.ar ?? source.en) : (source.en ?? source.ar)

  return typeof preferred === "string" && preferred.trim()
    ? preferred
    : typeof source.en === "string" && source.en.trim()
      ? source.en
      : typeof source.ar === "string" && source.ar.trim()
        ? source.ar
        : undefined
}

export function text(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined
}

export function numberOf(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value)

    if (Number.isFinite(parsed)) return parsed
  }

  return undefined
}

export function titleOf(item: PublicContentItem, lang: Lang): string {
  return localized(item.data.title, lang) ?? item.title
}

/**
 * Arabic script regex — used to detect whether a value is already Arabic so
 * the UI never displays raw English as a fallback for Arabic readers.
 */
const ARABIC_SCRIPT = /[\u0600-\u06FF]/

const fromStatic = (key: "client" | "sector" | "tag") =>
  Object.fromEntries(
    staticCases
      .filter(
        (entry: Record<string, unknown>) =>
          entry[key] && entry[`${key}Ar` as const],
      )
      .map(
        (entry: Record<string, unknown>) => [
          String(entry[key]).trim().toLowerCase(),
          String(entry[`${key}Ar` as const]),
        ],
      ),
  ) as Record<string, string>

export const CLIENT_AR: Record<string, string> = fromStatic("client")
export const SECTOR_AR: Record<string, string> = fromStatic("sector")
export const TAG_AR: Record<string, string> = fromStatic("tag")

export function arabicField(
  value: unknown,
  dictionary: Record<string, string>,
  fallback: string,
): string {
  const raw = text(value)
  if (!raw) return fallback
  if (ARABIC_SCRIPT.test(raw)) return raw
  return dictionary[raw.trim().toLowerCase()] ?? fallback
}