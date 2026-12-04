import type { PublicContentItem } from "../../api"
import { localized, text, titleOf } from "../utils"

export type LivePartner = {
  slug: string
  title: string
  titleAr: string
  description: string
  descriptionAr: string
  country: string
  sectors: string
  languages: string
  capabilities: string
  photo: string
  photoAlt: string
  href: string
}

export function mapPartner(item: PublicContentItem): LivePartner {
  const data = item.data

  return {
    slug: item.slug,
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    description: localized(data.description, "en") ?? "",
    descriptionAr:
      localized(data.description, "ar") ??
      localized(data.description, "en") ??
      "",
    country: text(data.country) ?? "",
    sectors: text(data.sectors) ?? "",
    languages: text(data.languages) ?? "",
    capabilities: text(data.capabilities) ?? "",
    photo: text(data.photo) ?? "",
    photoAlt: text(data.photoAlt) ?? "",
    href: `/about/${item.slug}`,
  }
}