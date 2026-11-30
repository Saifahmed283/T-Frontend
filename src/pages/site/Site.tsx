import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react"

import IntroSequence from "./components/IntroSequence"

import { WhatsNew, CauseExhibition, WhoWeAre } from "@/pages/site/additions"

import {
  Evidence,
  Knowledge,
  Learning,
  Join,
  Conversation,
} from "@/pages/site/home"

import { Header } from "./components/Header"

import { Hero } from "./components/Hero"

import { Audiences } from "./components/Audiences"

import { Footer } from "./components/Footer"

import { Hub } from "./components/Hub"

import { DetailPage } from "./pages/DetailPage"

import { useCookieConsent } from "@/components/ui/CookieBanner"
import SectionRail from "@/components/ui/SectionRail"

import type { SectionId } from "@/lib/routes"

import type { Lang } from "./types"

export type { Lang } from "./types"

type Props = {
  lang: Lang

  setLang: (l: Lang) => void

  hub?: string

  section?: SectionId

  page?: string

  children?: React.ReactNode
}

export default function Site(props: Props) {
  const { section } = props
  const { showBanner, mounted: consentMounted } = useCookieConsent()

  /* The intro owns its own session gate; Site only needs to know when it has
     finished so the chatbot can come back. Starts true so prerendered HTML is
     stable — IntroSequence renders nothing until its mount effect decides. */
  const [introVisible, setIntroVisible] = useState(true)

  const mounted = useRef(false)

  useEffect(() => {
    if (section) {
      const scrollToSection = (attempt = 0) => {
        const el = document.getElementById(section)

        if (el) {
          const smooth =
            mounted.current &&
            !window.matchMedia("(prefers-reduced-motion: reduce)").matches

          el.scrollIntoView({
            behavior: smooth ? "smooth" : "auto",
            block: "start",
          })
        } else if (attempt < 3) {
          // Element may not be hydrated yet — retry on the next frame
          requestAnimationFrame(() => scrollToSection(attempt + 1))
        }
      }

      requestAnimationFrame(() => scrollToSection())
    } else {
      window.scrollTo({ top: 0, behavior: "auto" })
    }

    mounted.current = true
  }, [section, props.hub, props.page])

  const onIntroDone = useCallback(() => setIntroVisible(false), [])

  const introEnabled = !props.section && !props.hub && !props.page && !props.children

  // Only reveal the chatbot after the cookie banner has been dismissed
  // (consent given or already saved). While the banner is up, the widget
  // stays hidden so it never sits on top of the consent layer.
  const chatVisible = consentMounted && !showBanner && !introVisible

  /* Morphe pulls framer-motion and the whole chat UI. It is hidden until the
     intro and consent gate clear, so load it only then instead of shipping it
     in the initial marketing bundle. */
  const [MorpheWidget, setMorpheWidget] = useState<ComponentType<{ lang: Lang }> | null>(null)
  const morpheLoaded = useRef(false)

  useEffect(() => {
    if (!chatVisible || morpheLoaded.current) return
    let alive = true
    void import("@/components/morphe/MorpheWidget").then((mod) => {
      if (!alive) return
      morpheLoaded.current = true
      setMorpheWidget(() => mod.default)
    })
    return () => {
      alive = false
    }
  }, [chatVisible])

  return (
    <div dir={props.lang === "ar" ? "rtl" : "ltr"}>
      <IntroSequence
        onDone={onIntroDone}
        enabled={introEnabled}
        lang={props.lang}
      />
      <Header {...props} />
      <div style={{ height: "var(--tm-header-h)" }} aria-hidden />
      <main id="main">
        {props.children ? (
          props.children
        ) : props.page ? (
          <DetailPage slug={props.page} lang={props.lang} />
        ) : props.hub ? (
          <Hub slug={props.hub} lang={props.lang} />
        ) : (
          <>
            <Hero lang={props.lang} />
            <div className="tm-section scroll-mt-40" id="for">
              <Audiences lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="whats-new">
              <WhatsNew lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="evidence">
              <Evidence lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="cause">
              <CauseExhibition lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="knowledge">
              <Knowledge lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="learning">
              <Learning lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="about">
              <WhoWeAre lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="join">
              <Join lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="conversation">
              <Conversation lang={props.lang} />
            </div>
          </>
        )}
      </main>
      <Footer lang={props.lang} />
      {chatVisible && MorpheWidget && <MorpheWidget lang={props.lang} />}
      <SectionRail lang={props.lang} />
    </div>
  )
}
