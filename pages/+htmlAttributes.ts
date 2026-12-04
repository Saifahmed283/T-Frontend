import type { PageContextServer } from "vike/types"
import { localePair } from "@/content/arabicRoutes"

export default function htmlAttributes({ urlPathname }: PageContextServer) {
  const pair = localePair(urlPathname)
  const attributes: Record<string, string> = { dir: pair?.isArabic ? "rtl" : "ltr" }
  if (pair) attributes["data-site-locale"] = pair.isArabic ? "ar" : "en"
  return attributes
}
