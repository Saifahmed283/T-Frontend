import type { PublicContentItem } from "../../api"
import { text, titleOf, numberOf } from "../utils"

export type LiveCourse = {
  id: string
  slug: string
  title: string
  titleAr: string
  fmt: string
  fmtAr: string
  price: string
  priceAr: string
  seats: number
  startDate: string | null
  booking: string | null
  href: string
}

export function mapCourse(item: PublicContentItem): LiveCourse {
  const data = item.data

  return {
    id: item.slug,
    slug: item.slug,
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    fmt: text(data.format) ?? "",
    fmtAr: text(data.formatAr) ?? text(data.format) ?? "",
    price: text(data.price) ?? "",
    priceAr: text(data.priceAr) ?? text(data.price) ?? "",
    seats: numberOf(data.seats) ?? 0,
    startDate: text(data.startDate) ?? null,
    booking: text(data.booking) ?? null,
    href: `/learning/${item.slug}`,
  }
}