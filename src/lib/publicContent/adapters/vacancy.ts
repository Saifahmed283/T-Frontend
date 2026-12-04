import type { PublicContentItem } from "../../api"
import { localized, text, titleOf, numberOf } from "../utils"

export type LiveVacancy = {
  slug: string
  title: string
  titleAr: string
  description: string
  descriptionAr: string
  location: string
  salaryBand: string
  contractType: string
  deadline: string | null
  meta: string
  metaAr: string
  href: string
}

export function mapVacancy(item: PublicContentItem): LiveVacancy {
  const data = item.data

  const location = text(data.location) ?? ""
  const contractType = text(data.contractType) ?? ""

  const meta = [location, contractType].filter(Boolean).join(" · ")

  // CMS text fields may be localized objects; prefer the Arabic value where
  // one exists and translate the common English tokens so Arabic rows don't
  // fall back to English metadata.
  const LOCATION_AR: Record<string, string> = {
    cairo: "القاهرة",
    "new cairo": "القاهرة الجديدة",
    egypt: "مصر",
    remote: "عن بُعد",
  }
  const CONTRACT_AR: Record<string, string> = {
    "full-time": "دوام كامل",
    "part-time": "دوام جزئي",
    contract: "عقد",
    freelance: "عمل حر",
    remote: "عن بُعد",
  }
  const translate = (value: string, map: Record<string, string>) =>
    map[value.trim().toLowerCase()] ?? value

  const locationArRaw = localized(data.location, "ar") ?? location
  const contractTypeArRaw = localized(data.contractType, "ar") ?? contractType
  const metaAr = [
    translate(locationArRaw, LOCATION_AR),
    translate(contractTypeArRaw, CONTRACT_AR),
  ]
    .filter(Boolean)
    .join(" · ")

  return {
    slug: item.slug,
    title: titleOf(item, "en"),
    titleAr: titleOf(item, "ar"),
    description: localized(data.description, "en") ?? "",
    descriptionAr:
      localized(data.description, "ar") ??
      localized(data.description, "en") ??
      "",
    location,
    salaryBand: text(data.salaryBand) ?? "",
    contractType,
    deadline: text(data.deadline) ?? null,
    meta,
    metaAr,
    href: `/join/${item.slug}`,
  }
}