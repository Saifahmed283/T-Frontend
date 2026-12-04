import type { PublicContentItem } from "../../api"
import { localized, text, titleOf, numberOf } from "../utils"

export type LiveClient = {
  slug: string
  name: string
  nameAr: string
  description: string
  descriptionAr: string
  order: number
}

export function mapClient(item: PublicContentItem): LiveClient {
  const data = item.data
  return {
    slug: item.slug,
    name: titleOf(item, "en"),
    nameAr: titleOf(item, "ar"),
    description: localized(data.description, "en") ?? "",
    descriptionAr:
      localized(data.description, "ar") ?? localized(data.description, "en") ?? "",
    order: numberOf(data.order) ?? 0,
  }
}