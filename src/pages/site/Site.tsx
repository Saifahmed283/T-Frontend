import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"

import IntroSequence from "./components/IntroSequence"

import {
  HousesAndServices,
  WhatsNew,
  WhoWeAre,
} from "@/pages/site/additions"

import {
  Join,
  Conversation,
} from "@/pages/site/home"

import { Header } from "./components/Header"

import { Hero } from "./components/Hero"

import { Audiences } from "./components/Audiences"

import { Footer } from "./components/Footer"

import { useCookieConsent } from "@/components/ui/CookieBanner"
import SectionRail from "@/components/ui/SectionRail"

import type { SectionId } from "@/lib/routes"

import type { Lang } from "./types"

const MorpheExperience = lazy(
  () => import("@/components/morphe/MorpheExperience"),
)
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
  const [experienceVisible, setExperienceVisible] = useState(false)
  const [experienceStartsInWorkspace, setExperienceStartsInWorkspace] =
    useState(false)
  const [experiencePrompt, setExperiencePrompt] = useState("")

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

  const introEnabled = !props.section && !props.hub && !props.page && !props.children
  const showExperience =
    experienceVisible && consentMounted && !showBanner
  const showSiteGuide =
    introDone && consentMounted && !showBanner && !experienceVisible

  const onIntroDone = useCallback(() => setIntroDone(true), [])

  const openMorphe = useCallback((prompt?: string) => {
    setExperiencePrompt(
      prompt ?? "Help me identify the right TerraMorph service and next step.",
    )
    setExperienceStartsInWorkspace(true)
    setExperienceVisible(true)
  }, [])

  useEffect(() => {
    if (!introEnabled || !introDone || !consentMounted || showBanner) return
    setExperienceStartsInWorkspace(false)
    setExperienceVisible(true)
  }, [consentMounted, introDone, introEnabled, showBanner])

  const closeExperience = useCallback(() => {
    setExperienceVisible(false)
    setExperienceStartsInWorkspace(false)
    setExperiencePrompt("")
    window.requestAnimationFrame(() => {
      document.getElementById("main")?.focus()
    })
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
                {props.lang === "ar" ? "جارٍ تحميل الصفحة..." : "Loading page..."}
              </p>
            }
          >
            <DetailPage slug={props.page} lang={props.lang} />
          </Suspense>
        ) : props.hub ? (
          <Suspense
            fallback={
              <p className="mx-auto max-w-[1320px] px-5 py-16" role="status">
                {props.lang === "ar" ? "جارٍ تحميل الصفحة..." : "Loading page..."}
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
        {showExperience ? (
          <MorpheExperience
            lang={props.lang}
            setLang={props.setLang}
            initialEntered={experienceStartsInWorkspace}
            initialPrompt={experiencePrompt}
            onExplore={closeExperience}
          />
        ) : null}
        {showSiteGuide ? (
          <MorpheSiteGuide
            lang={props.lang}
            analyticsEnabled={consent?.analytics ?? false}
            onOpen={openMorphe}
          />
        ) : null}
      </Suspense>
    </div>
  )
}
