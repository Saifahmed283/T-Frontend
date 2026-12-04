import type { PublicContentItem } from "../../api"
import { arabicField, text, titleOf, numberOf, SECTOR_AR, CLIENT_AR, TAG_AR } from "../utils"

export type LiveCase = {
  slug: string
  sector: string
  sectorAr: string
  year: string
  title: string
  titleAr: string
  client: string
  clientAr: string
  tag: string
  tagAr: string
  href: string
}

export function mapCase(item: PublicContentItem): LiveCase {
  const data = item.data

  return {
    slug: item.slug,
    sector: text(data.sector) ?? "",
    sectorAr: arabicField(data.sectorAr ?? data.sector, SECTOR_AR, "قطاع غير محدد"),
    year: String(
      numberOf(data.year) ?? new Date(item.publishedAt ?? 0).getFullYear(),
    ),
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    client: text(data.client) ?? "",
    clientAr: arabicField(data.clientAr ?? data.client, CLIENT_AR, "شريك غير محدد"),
    tag: text(data.tag) ?? "",
    tagAr: arabicField(data.tagAr ?? data.tag, TAG_AR, "غير مصنف"),
    href: `/evidence/${item.slug}`,
  }
}