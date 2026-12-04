import type { PublicContentItem } from "../api"

/**
 * Public-site content types.
 *
 * The marketing site is prerendered, so the static TypeScript content stays as
 * the build-time fallback. These types describe the CMS-driven content shapes
 * that upgrade a section in the browser: if the API is unavailable the static
 * copy keeps rendering unchanged.
 */

export type Lang = "en" | "ar"

export type PublicCollectionState = {
  items: PublicContentItem[]
  total: number
  live: boolean
  loading: boolean
}

export type PublicSettingsState = {
  settings: Record<string, unknown> | null
  updatedAt: string | null
  live: boolean
  loading: boolean
}

export const EMPTY: PublicCollectionState = {
  items: [],
  total: 0,
  live: false,
  loading: true,
}

export const EMPTY_SETTINGS: PublicSettingsState = {
  settings: null,
  updatedAt: null,
  live: false,
  loading: true,
}