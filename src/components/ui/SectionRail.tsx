import { useCallback, useEffect, useRef, useState } from "react"

import { chatOpenStore } from "@/lib/chatOpen"
import "@/styles/section-rail.css"

/* Section navigator for the homepage. It replaces the thumb scrollbar with a
   long rail of labelled stops: hover reveals the section, a 10s dwell scrolls
   there, and click/Enter goes immediately. Hidden while nav/hero own the view. */

type Lang = "en" | "ar"

type Stop = {
  id: string
  target: string | null
  label: Record<Lang, string>
}

const HERO_SELECTOR = "[data-tm-hero]"
const DWELL_MS = 10_000

const STOPS: Stop[] = [
  { id: "top", target: null, label: { en: "Top", ar: "الأعلى" } },
  { id: "for", target: "for", label: { en: "For", ar: "لمن" } },
  {
    id: "whats-new",
    target: "whats-new",
    label: { en: "What's New", ar: "ما الجديد" },
  },
  { id: "evidence", target: "evidence", label: { en: "Evidence", ar: "الأدلة" } },
  { id: "cause", target: "cause", label: { en: "Cause", ar: "القضية" } },
  { id: "knowledge", target: "knowledge", label: { en: "Knowledge", ar: "المعرفة" } },
  { id: "learning", target: "learning", label: { en: "Learning", ar: "التعلّم" } },
  { id: "about", target: "about", label: { en: "About", ar: "من نحن" } },
  { id: "join", target: "join", label: { en: "Join", ar: "انضم إلينا" } },
  {
    id: "conversation",
    target: "conversation",
    label: { en: "Conversation", ar: "تواصل معنا" },
  },
]

const HINT: Record<Lang, string> = {
  en: "hold 10s",
  ar: "انتظر ١٠ ثوانٍ",
}

const NAV_LABEL: Record<Lang, string> = {
  en: "Section navigation",
  ar: "التنقل بين الأقسام",
}

export default function SectionRail({ lang = "en" }: { lang?: Lang }) {
  const dwellTimer = useRef<number | null>(null)
  const dwellSeq = useRef(0)
  const [visible, setVisible] = useState(false)
  const [chatOpen, setChatOpen] = useState(() => chatOpenStore.get())
  const [active, setActive] = useState(STOPS[0].id)
  const [dwell, setDwell] = useState<{ id: string; key: number } | null>(null)

  // The rail gives way completely while the Morphe chat is open.
  useEffect(() => chatOpenStore.subscribe(setChatOpen), [])
  const shown = visible && !chatOpen

  /* Visibility and active state share one rAF-throttled passive scroll listener.
     There is no hero on detail/hub pages, so the rail stays hidden there. */
  useEffect(() => {
    let frame = 0

    const read = () => {
      frame = 0
      const doc = document.documentElement
      const hero = document.querySelector(HERO_SELECTOR)
      if (!hero) {
        setVisible(false)
        return
      }

      const headerHeight =
        parseFloat(getComputedStyle(doc).getPropertyValue("--tm-header-h")) || 0
      const top = window.scrollY || doc.scrollTop || 0
      const viewport = window.innerHeight
      const rect = hero.getBoundingClientRect()
      const visibleTop = Math.max(rect.top, headerHeight)
      const visibleBottom = Math.min(rect.bottom, viewport)
      const visibleHero = Math.max(0, visibleBottom - visibleTop)
      const available = Math.max(1, Math.min(viewport - headerHeight, rect.height))
      setVisible(visibleHero / available <= 0.55)

      let nextActive = STOPS[0].id
      for (const stop of STOPS) {
        if (!stop.target) continue
        const el = document.getElementById(stop.target)
        if (!el) continue
        const scrollMargin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
        const threshold = Math.max(headerHeight + 28, scrollMargin + 24)
        if (el.getBoundingClientRect().top <= threshold) {
          nextActive = stop.id
        }
      }
      if (top + viewport >= doc.scrollHeight - 4) {
        nextActive = STOPS[STOPS.length - 1].id
      }
      setActive((prev) => (prev === nextActive ? prev : nextActive))
    }

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(read)
    }

    read()
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    return () => {
      if (frame) cancelAnimationFrame(frame)
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
    }
  }, [])

  const goTo = useCallback((stop: Stop) => {
    if (!stop.target) {
      window.scrollTo({ top: 0, behavior: "smooth" })
      return
    }
    document.getElementById(stop.target)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    })
  }, [])

  const cancelDwell = useCallback(() => {
    if (dwellTimer.current !== null) {
      window.clearTimeout(dwellTimer.current)
      dwellTimer.current = null
    }
    setDwell(null)
  }, [])

  const startDwell = useCallback(
    (stop: Stop) => {
      cancelDwell()
      dwellSeq.current += 1
      setDwell({ id: stop.id, key: dwellSeq.current })
      dwellTimer.current = window.setTimeout(() => {
        dwellTimer.current = null
        setDwell(null)
        goTo(stop)
      }, DWELL_MS)
    },
    [cancelDwell, goTo],
  )

  useEffect(() => {
    if (!shown) cancelDwell()
  }, [shown, cancelDwell])

  useEffect(
    () => () => {
      if (dwellTimer.current !== null) window.clearTimeout(dwellTimer.current)
    },
    [],
  )

  return (
    <nav
      className="tm-section-rail"
      data-visible={shown}
      aria-label={NAV_LABEL[lang]}
      aria-hidden={!shown}
      inert={!shown}
    >
      <span className="tm-section-rail__line" aria-hidden="true" />
      <div className="tm-section-rail__stops">
        {STOPS.map((stop) => {
          const label = stop.label[lang]
          const isActive = active === stop.id
          const isDwelling = dwell?.id === stop.id
          return (
            <button
              key={stop.id}
              type="button"
              className={`tm-section-rail__stop${isActive ? " is-active" : ""}${isDwelling ? " is-dwelling" : ""}`}
              tabIndex={shown ? 0 : -1}
              aria-label={`${label} — ${HINT[lang]}`}
              aria-current={isActive ? "location" : undefined}
              onPointerEnter={() => startDwell(stop)}
              onPointerLeave={cancelDwell}
              onPointerCancel={cancelDwell}
              onClick={() => {
                cancelDwell()
                goTo(stop)
              }}
            >
              <span className="tm-section-rail__tick" aria-hidden="true" />
              <span className="tm-section-rail__label" aria-hidden="true">
                <span className="tm-section-rail__name">{label}</span>
                <small>{HINT[lang]}</small>
                <span
                  key={isDwelling ? dwell.key : "idle"}
                  className="tm-section-rail__progress"
                />
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
