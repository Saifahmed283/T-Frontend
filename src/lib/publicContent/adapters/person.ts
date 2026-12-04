import type { PublicContentItem } from "../../api"
import { localized, text, titleOf, numberOf } from "../utils"

export type LivePerson = {
  slug: string
  name: string
  nameAr: string
  role: string
  roleAr: string
  focus: string
  focusAr: string
  photo: string
  photoAlt: string
  group: string
  order: number
  href: string
}

export function mapPerson(item: PublicContentItem): LivePerson {
  const data = item.data
  return {
    slug: item.slug,
    name: titleOf(item, "en"),
    nameAr: titleOf(item, "ar"),
    role: localized(data.role, "en") ?? "",
    roleAr: localized(data.role, "ar") ?? localized(data.role, "en") ?? "",
    focus: localized(data.focus, "en") ?? "",
    focusAr: localized(data.focus, "ar") ?? localized(data.focus, "en") ?? "",
    photo: text(data.photo) ?? "",
    photoAlt: text(data.photoAlt) ?? "",
    group: (text(data.group) ?? "team").toLowerCase(),
    order: numberOf(data.order) ?? 0,
    href: `/about/${item.slug}`,
  }
}