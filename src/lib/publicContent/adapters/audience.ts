import type { PublicContentItem } from "../../api"
import { localized, titleOf, numberOf } from "../utils"

export type LiveAudience = {
  slug: string
  order: number
  label: string
  ar: string
  kicker: string
  kickerAr: string
  line: string
  lineAr: string
  intro: string
  introAr: string
  meta: string
  metaAr: string
  short: string
  shortAr: string
  action: string
  actionAr: string
  q: string[]
  qAr: string[]
}

export function mapAudience(item: PublicContentItem): LiveAudience {
  const data = item.data

  const lines = (value: unknown) =>
    (localized(value, "en") ?? "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)

  const linesAr = (value: unknown) =>
    (localized(value, "ar") ?? "")
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)

  return {
    slug: item.slug,
    order: numberOf(data.order) ?? 99,
    label: localized(data.heading, "en") ?? titleOf(item, "en"),
    ar: localized(data.heading, "ar") ?? titleOf(item, "ar"),
    kicker: localized(data.kicker, "en") ?? "",
    kickerAr: localized(data.kicker, "ar") ?? localized(data.kicker, "en") ?? "",
    line: localized(data.heading, "en") ?? titleOf(item, "en"),
    lineAr:
      localized(data.heading, "ar") ??
      titleOf(item, "ar") ??
      localized(data.heading, "en") ??
      titleOf(item, "en"),
    intro: localized(data.intro, "en") ?? "",
    introAr: localized(data.intro, "ar") ?? localized(data.intro, "en") ?? "",
    meta: localized(data.meta, "en") ?? "",
    metaAr: localized(data.meta, "ar") ?? localized(data.meta, "en") ?? "",
    short: localized(data.short, "en") ?? "",
    shortAr: localized(data.short, "ar") ?? localized(data.short, "en") ?? "",
    action: localized(data.cta, "en") ?? "",
    actionAr: localized(data.cta, "ar") ?? localized(data.cta, "en") ?? "",
    q: lines(data.questions),
    qAr: linesAr(data.questions),
  }
}