import type { PublicContentItem } from "../../api"
import { localized, text, titleOf } from "../utils"

/* Initiative statuses are free text in the CMS; translate the common values and
   fall back to the source string so new statuses still read correctly. */
const INITIATIVE_STATUS_AR: Record<string, string> = {
  "in development": "قيد التطوير",
  active: "نشط",
  ongoing: "جارٍ",
  completed: "مكتمل",
  planned: "مخطط",
  paused: "متوقف مؤقتًا",
}

export type LiveInitiative = {
  slug: string
  title: string
  titleAr: string
  description: string
  descriptionAr: string
  status: string
  statusAr: string
  meta: string
  metaAr: string
  href: string
}

export function mapInitiative(item: PublicContentItem): LiveInitiative {
  const data = item.data

  const status = text(data.status) ?? ""

  return {
    slug: item.slug,
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    description: localized(data.description, "en") ?? "",
    descriptionAr:
      localized(data.description, "ar") ??
      localized(data.description, "en") ??
      "",
    status,
    statusAr: INITIATIVE_STATUS_AR[status.toLowerCase()] ?? status,
    meta: localized(data.meta, "en") ?? "",
    metaAr: localized(data.meta, "ar") ?? localized(data.meta, "en") ?? "",
    href: `/about/${item.slug}`,
  }
}