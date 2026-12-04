import type { PublicContentItem } from "../../api"
import { localized, text, numberOf, titleOf } from "../utils"

export type LiveAward = {
  slug: string
  title: string
  description: string
  descriptionAr: string
  year: string
  order: number
}

export function mapAward(item: PublicContentItem): LiveAward {
  const data = item.data
  return {
    slug: item.slug,
    title: titleOf(item, "en"),
    description: localized(data.description, "en") ?? "",
    descriptionAr:
      localized(data.description, "ar") ?? localized(data.description, "en") ?? "",
    year: text(data.year) ?? "",
    order: numberOf(data.order) ?? 0,
  }
}