import { useEffect, useState } from "react"

import { ensureArabicFonts } from "@/lib/fonts"
import { restoreLang, useLang } from "@/pages/site/langStore"

/**
 * Shared language bootstrap for the standalone Morphe routes.
 *
 * `SitePage` owns this for the marketing pages, but the guide and the workspace
 * live outside the site shell. The same rules apply: the server renders English
 * so hydration is stable, then the saved language is restored and the document
 * direction/fonts are updated in one pass.
 */
export function useMorphePageLang() {
  const { lang, setLang } = useLang()
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    let cancelled = false
    void restoreLang().then(() => {
      if (!cancelled) setRestored(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!restored) return
    const element = document.documentElement
    element.lang = lang
    element.dir = lang === "ar" ? "rtl" : "ltr"
    if (lang === "ar") ensureArabicFonts()
  }, [lang, restored])

  return { lang, setLang, restored }
}
