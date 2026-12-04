import type { PublicContentItem } from "../../api"
import { localized, titleOf, numberOf } from "../utils"

export type LiveTestimonial = {
  slug: string
  attribution: string
  attributionAr: string
  quote: string
  quoteAr: string
  order: number
}

export function mapTestimonial(item: PublicContentItem): LiveTestimonial {
  const data = item.data
  return {
    slug: item.slug,
    attribution: titleOf(item, "en"),
    attributionAr: titleOf(item, "ar"),
    quote: localized(data.quote, "en") ?? "",
    quoteAr: localized(data.quote, "ar") ?? localized(data.quote, "en") ?? "",
    order: numberOf(data.order) ?? 0,
  }
}