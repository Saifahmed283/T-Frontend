import type { PublicContentItem } from "../../api"
import { localized, text, titleOf } from "../utils"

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

export function mapInstrument(item: PublicContentItem): LivePublication {
  const data = item.data

  return {
    slug: item.slug,
    type: "Toolkit",
    typeAr: "حزمة أدوات",
    lang: "AR/EN",
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    meta:
      localized(data.license, "en") ??
      (text(data.stage) ? `${text(data.stage)} · Toolkit` : "Open licence"),
    metaAr:
      localized(data.license, "ar") ??
      (localized(data.stage, "ar")
        ? `${localized(data.stage, "ar")} · حزمة أدوات`
        : "رخصة مفتوحة"),
    free: true,
    href: `/method/${item.slug}`,
  }
}