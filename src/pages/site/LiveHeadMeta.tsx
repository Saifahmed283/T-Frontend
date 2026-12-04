import { useEffect } from "react"

import { resolve } from "@/lib/headMeta"
import { localePair } from "@/content/arabicRoutes"
import { useLang } from "./langStore"

/* vike-react renders the `+Head` setting only on the server — its client `Head`
   is a no-op, so the title/OG tags it emits never update after hydration. The
   language toggle is client-side, so we mirror the same resolver here and write
   the localized tags straight into document.head whenever the store language
   changes. This deliberately avoids Vike's hooks (which pull a second React
   instance into this module graph and trigger "Invalid hook call"): the site
   uses server routing, so window.location.pathname is authoritative per page. */

function setMeta(selector: string, content: string): void {
  const element = document.head.querySelector(selector)
  if (element) element.setAttribute("content", content)
}

export function LiveHeadMeta() {
  const { lang: preferredLang } = useLang()
  const pathname = typeof window === "undefined" ? "/" : window.location.pathname
  const pair = localePair(pathname)
  const lang = pair ? (pair.isArabic ? "ar" : "en") : preferredLang
  const { title, description } = resolve(pair?.base ?? pathname, lang)

  useEffect(() => {
    document.title = title
    setMeta('meta[name="description"]', description)
    setMeta('meta[property="og:locale"]', lang === "ar" ? "ar_EG" : "en_US")
    setMeta('meta[property="og:title"]', title)
    setMeta('meta[property="og:description"]', description)
    setMeta('meta[name="twitter:title"]', title)
    setMeta('meta[name="twitter:description"]', description)
  }, [title, description, lang])

  return null
}
