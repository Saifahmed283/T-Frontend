import { CookieConsentProvider } from "@/components/ui/CookieBanner"
import { MorpheOpening } from "@/components/morphe/MorpheOpening"
import { LiveHeadMeta } from "@/pages/site/LiveHeadMeta"

import { useMorphePageLang } from "./useMorphePageLang"

/**
 * `/morphe` — the guide.
 *
 * This is the same motion composition that opens over the site after the brand
 * intro, rendered as a normal document so it can be linked, bookmarked and
 * scrolled with Lenis. Both destinations are real links: the workspace
 * (prefilled with a “where do I start?” prompt) and the public site.
 */
export default function MorpheGuidePage() {
  const { lang, setLang } = useMorphePageLang()

  return (
    <>
      <LiveHeadMeta />
      <CookieConsentProvider>
        <MorpheOpening
          lang={lang}
          mode="page"
          siteHref="/"
          onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")}
        />
      </CookieConsentProvider>
    </>
  )
}
