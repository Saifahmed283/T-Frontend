import { useCallback, useEffect, useState } from "react"

import { CookieConsentProvider } from "@/components/ui/CookieBanner"
import MorpheExperience from "@/components/morphe/MorpheExperience"
import { LiveHeadMeta } from "@/pages/site/LiveHeadMeta"
import { MORPHE_GUIDE_PATH } from "@/lib/morpheRoutes"

import { useMorphePageLang } from "./useMorphePageLang"

/**
 * `/morphe/chat` — the workspace.
 *
 * The query string carries an optional prompt from the guide
 * (`/morphe/chat?prompt=…`). It is read after hydration so server markup and
 * the first client paint stay identical.
 */
export default function MorpheWorkspacePage() {
  const { lang, setLang } = useMorphePageLang()
  const [prompt, setPrompt] = useState("")

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("prompt")
    if (value?.trim()) setPrompt(value.trim())
  }, [])

  const leaveWorkspace = useCallback(() => {
    window.location.assign(MORPHE_GUIDE_PATH)
  }, [])

  return (
    <>
      <LiveHeadMeta />
      <CookieConsentProvider>
        <MorpheExperience
          lang={lang}
          setLang={setLang}
          initialPrompt={prompt}
          onExplore={leaveWorkspace}
        />
      </CookieConsentProvider>
    </>
  )
}
