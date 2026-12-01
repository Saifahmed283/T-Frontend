import {
  useCallback,
  useEffect,
  useRef,
  useState,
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
import MorpheExperience from "@/components/morphe/MorpheExperience"
import { MorpheSiteGuide } from "@/components/morphe/MorpheSiteGuide"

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
  const onIntroReveal = useCallback(() => setExperienceVisible(true), [])

  const closeExperience = useCallback(() => {
    setExperienceVisible(false)
    setExperienceStartsInWorkspace(false)
    setExperiencePrompt("")
    window.requestAnimationFrame(() => {
      document.getElementById("main")?.focus()
    })
  }, [])

  useEffect(() => {
    if (!introEnabled || !introDone || !consentMounted || showBanner) return
    setExperienceStartsInWorkspace(false)
    setExperienceVisible(true)
  }, [consentMounted, introDone, introEnabled, showBanner])

  return (
    <div dir={props.lang === "ar" ? "rtl" : "ltr"}>
      <IntroSequence
        onDone={onIntroDone}
        onReveal={onIntroReveal}
        enabled={introEnabled}
        lang={props.lang}
      />
      <Header {...props} />
      <div style={{ height: "var(--tm-header-h)" }} aria-hidden />
      <main id="main" tabIndex={-1}>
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
      <SectionRail lang={props.lang} />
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
          onOpen={(prompt) => {
            setExperiencePrompt(prompt ?? "")
            setExperienceStartsInWorkspace(true)
            setExperienceVisible(true)
          }}
        />
      ) : null}
    </div>
  )
}
