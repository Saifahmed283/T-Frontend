import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"

import { morpheChatHref } from "@/lib/morpheRoutes"

import { HousesAndServices, WhatsNew, WhoWeAre } from "@/pages/site/additions"

import { Join, Conversation } from "@/pages/site/home"

import { Header } from "./components/Header"

import { Hero } from "./components/Hero"

import { Audiences } from "./components/Audiences"

import { Footer } from "./components/Footer"

import { useCookieConsent } from "@/components/ui/CookieBanner"
import SectionRail from "@/components/ui/SectionRail"

import type { SectionId } from "@/lib/routes"

import type { Lang } from "./types"

const IntroSequence = lazy(() => import("./components/IntroSequence"))
const MorpheSiteGuide = lazy(() =>
  import("@/components/morphe/MorpheSiteGuide").then((module) => ({
    default: module.MorpheSiteGuide,
  })),
)
/* The opening is only needed once the intro has played. Keeping it out of the
   initial bundle lets the hero paint first, and the chunk is warmed while the
   intro is still on screen. */
const MorpheOpening = lazy(() =>
  import("@/components/morphe/MorpheOpening").then((module) => ({
    default: module.MorpheOpening,
  })),
)
const Hub = lazy(() =>
  import("./components/Hub").then((module) => ({ default: module.Hub })),
)
const DetailPage = lazy(() =>
  import("./pages/DetailPage").then((module) => ({
    default: module.DetailPage,
  })),
)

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
  const { showBanner, mounted: consentMounted, consent } = useCookieConsent()

  const [introDone, setIntroDone] = useState(false)
  const [showMorpheChoice, setShowMorpheChoice] = useState(false)
  const [interactive, setInteractive] = useState(false)

  const mounted = useRef(false)
  const choiceTimer = useRef<number | null>(null)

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

  const introEnabled =
    !props.section && !props.hub && !props.page && !props.children
  const showSiteGuide = introDone && consentMounted && !showBanner

  useEffect(() => {
    setInteractive(true)
    if (!introEnabled) setIntroDone(true)
  }, [introEnabled])

  const onIntroDone = useCallback(
    (played: boolean) => {
      setIntroDone(true)
      /* Only the entry route's actual intro hands over to the two-experience
         choice. Returning visitors (intro already seen this session) and deep
         links go straight to content. */
      if (!played || !introEnabled) return
      choiceTimer.current = window.setTimeout(() => {
        choiceTimer.current = null
        setShowMorpheChoice(true)
      }, 500)
    },
    [introEnabled],
  )

  useEffect(
    () => () => {
      if (choiceTimer.current !== null) window.clearTimeout(choiceTimer.current)
    },
    [],
  )

  /* Warm the opening chunk while the brand intro is playing. */
  useEffect(() => {
    if (!introEnabled) return
    void import("@/components/morphe/MorpheOpening")
  }, [introEnabled])

  const closeChoice = useCallback(() => setShowMorpheChoice(false), [])

  /* The workspace is its own route now. Entry points navigate instead of
     mounting a full-screen overlay on top of the homepage, so the browser
     back button, deep links and prompt hand-off all behave normally. */
  const openMorphe = useCallback((prompt?: string) => {
    window.location.assign(
      morpheChatHref(
        prompt ??
          "Help me identify the right TerraMorph service and next step.",
      ),
    )
  }, [])

  return (
    <div dir={props.lang === "ar" ? "rtl" : "ltr"}>
      {interactive && introEnabled && (
        <Suspense fallback={null}>
          <IntroSequence onDone={onIntroDone} enabled lang={props.lang} />
        </Suspense>
      )}
      <Header {...props} onOpenMorphe={openMorphe} />
      <main id="main" tabIndex={-1}>
        {props.children ? (
          props.children
        ) : props.page ? (
          <Suspense
            fallback={
              <p className="mx-auto max-w-[1320px] px-5 py-16" role="status">
                {props.lang === "ar"
                  ? "جارٍ تحميل الصفحة..."
                  : "Loading page..."}
              </p>
            }
          >
            <DetailPage slug={props.page} lang={props.lang} />
          </Suspense>
        ) : props.hub ? (
          <Suspense
            fallback={
              <p className="mx-auto max-w-[1320px] px-5 py-16" role="status">
                {props.lang === "ar"
                  ? "جارٍ تحميل الصفحة..."
                  : "Loading page..."}
              </p>
            }
          >
            <Hub slug={props.hub} lang={props.lang} />
          </Suspense>
        ) : (
          <>
            <Hero lang={props.lang} onOpenMorphe={openMorphe} />
            <div className="tm-section scroll-mt-40" id="for">
              <Audiences lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="whats-new">
              <WhatsNew lang={props.lang} />
            </div>
            <div className="tm-section scroll-mt-40" id="cause">
              <HousesAndServices lang={props.lang} />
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
      <SectionRail lang={props.lang} />
      <Suspense fallback={null}>
        {showSiteGuide ? (
          <MorpheSiteGuide
            lang={props.lang}
            analyticsEnabled={consent?.analytics ?? false}
            onOpen={openMorphe}
          />
        ) : null}
      </Suspense>

      {showMorpheChoice ? (
        <Suspense fallback={null}>
          <MorpheOpening
            lang={props.lang}
            mode="overlay"
            siteHref="/"
            onExplore={closeChoice}
          />
        </Suspense>
      ) : null}
    </div>
  )
}
