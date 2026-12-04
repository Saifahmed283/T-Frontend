import type { Collection } from "../content-model"
import type { DashboardLang } from "../i18n"

export type Translate = (key: string, params?: Record<string, string | number>) => string

export const NAV_KEYS: Record<string, string> = {
  overview: "nav.overview",
  content: "nav.content",
  media: "nav.media",
  workflow: "nav.workflow",
  website: "nav.websiteSettings",
  audiences: "nav.audiences",
  submissions: "nav.submissions",
  "data-requests": "nav.dataRequests",
  users: "nav.users",
  activity: "nav.activity",
  settings: "nav.settings",
}

export const GROUP_KEYS: Record<string, string> = {
  Workspace: "nav.workspace",
  Website: "nav.website",
  Management: "nav.management",
}

export function navLabel(id: string, t: Translate, fallback: string) {
  return NAV_KEYS[id] ? t(NAV_KEYS[id]) : fallback
}

export function groupLabel(title: string, t: Translate) {
  return GROUP_KEYS[title] ? t(GROUP_KEYS[title]) : title
}

export function collectionName(collection: Collection, lang: DashboardLang): string {
  // `t` is provided by the caller via i18n context; we return the raw key here
  // and let the component resolve the translation.
  return `collection.${collection.id}`
}

export function collectionDescription(
  collection: Collection,
  t: Translate,
): string {
  return t(`collectionDesc.${collection.id}`)
}