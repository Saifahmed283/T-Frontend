import { CookieConsentProvider } from "@/components/ui/CookieBanner"
import { MorpheGateway } from "@/components/morphe/MorpheGateway"
import { LiveHeadMeta } from "@/pages/site/LiveHeadMeta"
import { morpheChatHref } from "@/lib/morpheRoutes"

import { useMorphePageLang } from "./useMorphePageLang"

/**
 * `/morphe` — the guide.
 *
 * This is a normal document so the page scrolls with the window (and Lenis)
 * instead of trapping wheel input inside a fixed overlay. Every destination is
 * a real link: the workspace, the public site, and the per-capability
 * deep-links that prefill the chat composer.
 */
export default function MorpheGuidePage() {
  const { lang, setLang } = useMorphePageLang()

  return (
    <>
      <LiveHeadMeta />
      <CookieConsentProvider>
        <MorpheGateway
          lang={lang}
          onToggleLang={() => setLang(lang === "ar" ? "en" : "ar")}
          workspaceHref={morpheChatHref()}
          siteHref="/"
        />
      </CookieConsentProvider>
    </>
  )
}
