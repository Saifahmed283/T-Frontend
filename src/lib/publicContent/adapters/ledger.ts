import type { PublicContentItem } from "../../api"
import { arabicField, text, titleOf, numberOf, SECTOR_AR, CLIENT_AR } from "../utils"

export type LiveLedgerRow = {
  y: number
  sector: string
  sectorAr: string
  title: string
  titleAr: string
  client: string
  clientAr: string
  geo: string
  geoAr: string
  size: string
  href: string
}

export function mapLedgerRow(item: PublicContentItem): LiveLedgerRow {
  const data = item.data

  return {
    y: numberOf(data.year) ?? new Date(item.publishedAt ?? 0).getFullYear(),
    sector: text(data.sector) ?? "",
    sectorAr: arabicField(data.sectorAr ?? data.sector, SECTOR_AR, "قطاع غير محدد"),
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    client: text(data.client) ?? "",
    clientAr: arabicField(data.clientAr ?? data.client, CLIENT_AR, "شريك غير محدد"),
    geo: text(data.geography) ?? "",
    geoAr: arabicField(data.geographyAr ?? data.geography, {}, "موقع غير محدد"),
    size: text(data.size) ?? text(data.valueBand) ?? "",
    href: `/evidence/${item.slug}`,
  }
}