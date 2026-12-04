import type { PublicContentItem } from "../../api"
import { text, titleOf } from "../utils"

export type LivePublication = {
  slug: string
  type: string
  typeAr: string
  lang: string
  title: string
  titleAr: string
  meta: string
  metaAr: string
  free: boolean
  href: string
}

export function mapPublication(item: PublicContentItem): LivePublication {
  const data = item.data

  return {
    slug: item.slug,
    type: text(data.contentType) ?? "Publication",
    typeAr: text(data.contentTypeAr) ?? text(data.contentType) ?? "إصدار",
    lang: text(data.language) ?? "EN",
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    meta: text(data.meta) ?? "",
    metaAr: text(data.metaAr) ?? text(data.meta) ?? "",
    free: text(data.free) === "true",
    href: `/knowledge/${item.slug}`,
  }
}