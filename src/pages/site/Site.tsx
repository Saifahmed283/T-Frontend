import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react"

import { ArrowRight, ArrowUpRight, Compass } from "lucide-react"

import { morpheChatHref } from "@/lib/morpheRoutes"

import IntroSequence from "./components/IntroSequence"

import "@/components/morphe/MorpheExperience.css"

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

const MorpheSiteGuide = lazy(() =>
  import("@/components/morphe/MorpheSiteGuide").then((module) => ({
    default: module.MorpheSiteGuide,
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

  const mounted = useRef(false)
  const ar = props.lang === "ar"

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

  const onIntroDone = useCallback(() => {
    setIntroDone(true)
    /* After the intro animation settles, present the two choices smoothly. */
    setTimeout(() => setShowMorpheChoice(true), 500)
  }, [])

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
      <IntroSequence
        onDone={onIntroDone}
        enabled={introEnabled}
        lang={props.lang}
      />
      <Header {...props} onOpenMorphe={openMorphe} />
      <div style={{ height: "var(--tm-header-h)" }} aria-hidden />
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
        <div
          className="morphe-choice-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="morphe-choice-title"
        >
          <div className="morphe-choice__backdrop" aria-hidden />
          <div className="morphe-choice__panel">
            <div className="morphe-choice__orb" aria-hidden />
            <h2 id="morphe-choice-title">
              {ar
                ? "ماذا تريد أن تفعل بعد ذلك؟"
                : "What would you like to do next?"}
            </h2>
            <p className="morphe-choice__lede">
              {ar
                ? "استكمل تصفح الموقع، أو افتح مساحة مورفي للبدء بسؤال."
                : "Keep browsing the site, or open Morphe to start with a question."}
            </p>
            <div className="morphe-choice__actions">
              <button
                type="button"
                onClick={() => setShowMorpheChoice(false)}
                className="morphe-choice__button morphe-choice__button--website"
              >
                <ArrowUpRight size={17} strokeWidth={1.5} aria-hidden />
                {ar ? "استكمل استكشاف الموقع" : "Go to website"}
              </button>
              <button
                type="button"
                onClick={() =>
                  openMorphe(
                    ar
                      ? "ساعدني في اختيار الخدمة المناسبة وتحديد الخطوة التالية."
                      : "Help me choose the right TerraMorph service and identify a next step.",
                  )
                }
                className="morphe-choice__button morphe-choice__button--morphe"
              >
                <Compass size={17} strokeWidth={1.5} aria-hidden />
                {ar ? "افتح مساحة مورفي" : "Use Morphe"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
