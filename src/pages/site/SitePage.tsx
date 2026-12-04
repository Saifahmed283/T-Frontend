import { useEffect, useState } from "react"
import Site, { type Lang } from "./Site"
import { ensureArabicFonts } from "@/lib/fonts"
import { restoreLang, useLang } from "./langStore"
import { LiveHeadMeta } from "./LiveHeadMeta"
import { CookieConsentProvider } from "@/components/ui/CookieBanner"
import type { SectionId } from "@/lib/routes"
import type { ReactNode } from "react"

export { useLang } from "./langStore"

type Props = {
  section?: SectionId
  page?: string
  hub?: string
  children?: ReactNode
  lang?: Lang
}

/* The language is owned by a module-level store (see langStore.ts) so that
   pages calling useLang() before SitePage renders — the legal pages, the data
   request form, the cookie banner — all see the same live preference. The
   Arabic pilot pages also set an explicit language in the route. */

export default function SitePage(props: Props) {
  const { lang, setLang } = useLang()
  const activeLang = props.lang ?? lang
  const [restored, setRestored] = useState(false)

  // Restore the visitor's saved choice after hydration. The server always
  // renders English so SSR markup and the first client paint stay identical.
  // Wait for the stored language (and its copy chunks) before letting the
  // lang/dir effect run — otherwise the SSR "en" snapshot momentarily
  // overwrites the RTL that the pre-hydration script already applied.
  useEffect(() => {
    if (props.lang) {
      setLang(props.lang)
      setRestored(true)
      return
    }
    let cancelled = false
    void restoreLang().then(() => {
      if (!cancelled) setRestored(true)
    })
    return () => {
      cancelled = true
    }
  }, [props.lang, setLang])

  useEffect(() => {
    if (!restored) return
    const el = document.documentElement
    el.lang = activeLang
    el.dir = activeLang === "ar" ? "rtl" : "ltr"
    if (activeLang === "ar") ensureArabicFonts()
  }, [activeLang, restored])

  return (
    <>
      <LiveHeadMeta />
      <CookieConsentProvider>
        <Site {...props} lang={activeLang} setLang={setLang}>
          {props.children}
        </Site>
      </CookieConsentProvider>
    </>
  )
}
