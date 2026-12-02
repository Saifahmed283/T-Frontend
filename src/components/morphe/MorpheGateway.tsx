import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react"
import {
  ArrowRight,
  ArrowUpRight,
  Compass,
  Ear,
  Library,
  Search,
} from "lucide-react"

import { Emblem } from "@/components/motion/fx"
import type { Lang } from "@/pages/site/types"

import { MorpheCharacter, type MorpheCharacterState } from "./MorpheCharacter"
import { MorpheOrb } from "./MorpheOrb"
import { ParticleConstellation } from "./ParticleConstellation"

import "./MorpheGateway.css"

type Destination = "morphe" | "site"

type Props = {
  lang: Lang
  t: (en: string, ar: string) => string
  onChoose: (destination: Destination) => void
  onToggleLang: () => void
  transitionTarget: Destination | null
  gatewayCharacterState: MorpheCharacterState
  onGatewayState: (state: MorpheCharacterState) => void
  motionPaused: boolean
}

const reduced = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

function useReveal<T extends HTMLElement>(threshold = 0.16) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    if (reduced() || typeof IntersectionObserver === "undefined") {
      setSeen(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        setSeen(true)
        observer.disconnect()
      },
      { threshold, rootMargin: "0px 0px -8% 0px" },
    )

    observer.observe(element)
    return () => observer.disconnect()
  }, [threshold])

  return [ref, seen] as const
}

function Word({
  children,
  index,
  brass = false,
}: {
  children: ReactNode
  index: number
  brass?: boolean
}) {
  return (
    <span className="morphe-gate__word-mask">
      <span
        className="morphe-gate__word"
        data-brass={brass || undefined}
        style={{ "--word-index": index } as CSSProperties}
      >
        {children}
      </span>
    </span>
  )
}

function MagneticAction({
  destination,
  selected,
  disabled,
  meta,
  title,
  body,
  action,
  variant,
  onChoose,
  onState,
}: {
  destination: Destination
  selected: boolean
  disabled: boolean
  meta: string
  title: string
  body: string
  action: string
  variant: "primary" | "secondary"
  onChoose: () => void
  onState: (state: MorpheCharacterState) => void
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const raf = useRef(0)

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType === "touch" || reduced() || raf.current) return
    const x = event.clientX
    const y = event.clientY
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const element = ref.current
      if (!element) return
      const rect = element.getBoundingClientRect()
      element.style.setProperty(
        "--magnet-x",
        `${(x - rect.left - rect.width / 2) * 0.12}px`,
      )
      element.style.setProperty(
        "--magnet-y",
        `${(y - rect.top - rect.height / 2) * 0.2}px`,
      )
      element.style.setProperty("--magnet-gx", `${x - rect.left}px`)
      element.style.setProperty("--magnet-gy", `${y - rect.top}px`)
    })
  }

  const leave = () => {
    const element = ref.current
    if (!element) return
    element.style.setProperty("--magnet-x", "0px")
    element.style.setProperty("--magnet-y", "0px")
    element.style.setProperty("--magnet-gx", "50%")
    element.style.setProperty("--magnet-gy", "50%")
  }

  return (
    <button
      ref={ref}
      type="button"
      className={`morphe-gate__action morphe-gate__action--${variant}`}
      data-destination={destination}
      data-selected={selected || undefined}
      disabled={disabled}
      onClick={onChoose}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerEnter={() =>
        onState(destination === "morphe" ? "listening" : "guiding")
      }
      onFocus={() =>
        onState(destination === "morphe" ? "listening" : "guiding")
      }
      onBlur={() => onState("idle")}
    >
      <span className="morphe-gate__action-meta">{meta}</span>
      <span className="morphe-gate__action-title">{title}</span>
      <span className="morphe-gate__action-body">{body}</span>
      <span className="morphe-gate__action-foot">
        {action}
        <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
      </span>
      <span className="morphe-gate__action-light" aria-hidden />
    </button>
  )
}

function Capability({
  index,
  title,
  body,
  detail,
  icon,
}: {
  index: string
  title: string
  body: string
  detail: string
  icon: ReactNode
}) {
  const [revealRef, seen] = useReveal<HTMLElement>()
  const tiltRef = useRef<HTMLDivElement>(null)
  const raf = useRef(0)

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const move = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || reduced() || raf.current) return
    const x = event.clientX
    const y = event.clientY
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const element = tiltRef.current
      if (!element) return
      const rect = element.getBoundingClientRect()
      const px = (x - rect.left) / rect.width
      const py = (y - rect.top) / rect.height
      element.style.setProperty("--tilt-x", `${(0.5 - py) * 5}deg`)
      element.style.setProperty("--tilt-y", `${(px - 0.5) * 5}deg`)
      element.style.setProperty("--tilt-gx", `${px * 100}%`)
      element.style.setProperty("--tilt-gy", `${py * 100}%`)
    })
  }

  const leave = () => {
    const element = tiltRef.current
    if (!element) return
    element.style.setProperty("--tilt-x", "0deg")
    element.style.setProperty("--tilt-y", "0deg")
    element.style.setProperty("--tilt-gx", "50%")
    element.style.setProperty("--tilt-gy", "50%")
  }

  return (
    <article
      ref={revealRef}
      className="morphe-gate__capability"
      data-seen={seen || undefined}
      onPointerMove={move}
      onPointerLeave={leave}
    >
      <div ref={tiltRef} className="morphe-gate__capability-tilt">
        <div className="morphe-gate__capability-head">
          <span>{index}</span>
          <i aria-hidden>{icon}</i>
        </div>
        <h3>{title}</h3>
        <p>{body}</p>
        <span className="morphe-gate__capability-detail">{detail}</span>
        <span className="morphe-gate__capability-light" aria-hidden />
      </div>
    </article>
  )
}

export function MorpheGateway({
  lang,
  t,
  onChoose,
  onToggleLang,
  transitionTarget,
  gatewayCharacterState,
  onGatewayState,
  motionPaused,
}: Props) {
  const ar = lang === "ar"
  const scrollRef = useRef<HTMLElement>(null)
  const heroRef = useRef<HTMLElement>(null)
  const lightRaf = useRef(0)

  useEffect(() => {
    const root = scrollRef.current
    if (!root) return

    let raf = 0

    const update = () => {
      raf = 0
      root.style.setProperty("--gate-scroll", `${root.scrollTop}px`)
      if (root.scrollTop > 28) root.dataset.scrolled = "true"
      else delete root.dataset.scrolled
    }

    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(update)
    }

    root.addEventListener("scroll", onScroll, { passive: true })
    update()

    return () => {
      root.removeEventListener("scroll", onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  useEffect(() => () => cancelAnimationFrame(lightRaf.current), [])

  const moveLight = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch" || reduced() || lightRaf.current) return
    const x = event.clientX
    const y = event.clientY
    lightRaf.current = requestAnimationFrame(() => {
      lightRaf.current = 0
      const element = heroRef.current
      if (!element) return
      const rect = element.getBoundingClientRect()
      element.style.setProperty(
        "--mx",
        `${((x - rect.left) / rect.width) * 100}%`,
      )
      element.style.setProperty(
        "--my",
        `${((y - rect.top) / rect.height) * 100}%`,
      )
    })
  }

  const scrollToCapabilities = () => {
    const target = scrollRef.current?.querySelector("#morphe-capabilities")
    if (target instanceof HTMLElement) {
      target.scrollIntoView({
        behavior: reduced() || motionPaused ? "auto" : "smooth",
        block: "start",
      })
    }
  }

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({
      top: 0,
      behavior: reduced() || motionPaused ? "auto" : "smooth",
    })
  }

  const capabilities = [
    {
      index: "01",
      title: t("Ask", "اسأل"),
      body: t(
        "Put a complex question into plain language and get a grounded, readable answer.",
        "اطرح سؤالاً معقداً بلغة واضحة واحصل على إجابة مدعومة وقابلة للقراءة.",
      ),
      detail: t("Grounded answers", "إجابات موثّقة"),
      icon: <Ear size={18} strokeWidth={1.4} />,
    },
    {
      index: "02",
      title: t("Research", "ابحث"),
      body: t(
        "Move from a broad challenge to the right method, service or next conversation.",
        "انتقل من التحدي العام إلى المنهجية أو الخدمة أو المحادثة التالية المناسبة.",
      ),
      detail: t("The right next step", "الخطوة التالية الصحيحة"),
      icon: <Search size={18} strokeWidth={1.4} />,
    },
    {
      index: "03",
      title: t("Remember", "تذكّر"),
      body: t(
        "Keep the thread. Morphe holds the context of this conversation so you never start over.",
        "احتفظ بخيط الحوار. يحفظ مورفي سياق هذه المحادثة حتى لا تبدأ من جديد.",
      ),
      detail: t("Browser-local memory", "ذاكرة محلية في المتصفح"),
      icon: <Library size={18} strokeWidth={1.4} />,
    },
    {
      index: "04",
      title: t("Guide", "أرشد"),
      body: t(
        "Find your way through the site, the method and the work without losing the thread.",
        "اعثر على طريقك في الموقع والمنهجية والعمل دون أن تفقد خيط الحوار.",
      ),
      detail: t("A guided path", "مسار موجّه"),
      icon: <Compass size={18} strokeWidth={1.4} />,
    },
  ]

  return (
    <main
      ref={scrollRef}
      className="morphe-gate"
      aria-busy={transitionTarget ? true : undefined}
    >
      <div className="morphe-gate__aurora" aria-hidden />
      <ParticleConstellation
        paused={motionPaused}
        className="morphe-gate__particles"
      />

      <header className="morphe-gate__nav">
        <div className="morphe-gate__brand">
          <Emblem tone="ivory" className="morphe-gate__brand-mark" />
          <span>
            <strong>TERRAMORPH</strong>
            <small>{t("Leverage for good", "رافعة من أجل الخير")}</small>
          </span>
        </div>

        <nav
          className="morphe-gate__nav-links"
          aria-label={t("Morphe sections", "أقسام مورفي")}
        >
          <button type="button" onClick={scrollToCapabilities}>
            {t("The guide", "الدليل")}
          </button>
          <button type="button" onClick={() => onChoose("morphe")}>
            {t("Workspace", "مساحة العمل")}
          </button>
          <button type="button" onClick={() => onChoose("site")}>
            {t("Main site", "الموقع الرئيسي")}
          </button>
        </nav>

        <div className="morphe-gate__nav-actions">
          <button
            type="button"
            className="morphe-gate__lang"
            onClick={onToggleLang}
            aria-label={
              ar
                ? "EN — " + t("Switch to English", "التبديل إلى الإنجليزية")
                : "AR — " + t("Switch to Arabic", "التبديل إلى العربية")
            }
          >
            {ar ? "EN" : "AR"}
          </button>
          <button
            type="button"
            className="morphe-gate__nav-cta"
            onClick={() => onChoose("site")}
          >
            {t("Explore", "استكشف")}
            <ArrowUpRight size={15} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </header>

      <section
        ref={heroRef}
        className="morphe-gate__hero"
        aria-labelledby="morphe-entry-title"
        onPointerMove={moveLight}
      >
        <div className="morphe-gate__spotlight" aria-hidden />
        <div className="morphe-gate__grid" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>

        <div className="morphe-gate__hero-copy">
          <p className="morphe-gate__eyebrow">
            <span aria-hidden>01</span>
            {t("TerraMorph intelligence", "ذكاء تيرامورف")}
          </p>

          <h1
            id="morphe-entry-title"
            aria-label={t(
              "Meet Morphe, your guide to TerraMorph.",
              "تعرّف إلى مورفي، دليلك إلى تيرامورف.",
            )}
          >
            <span aria-hidden>
              {ar ? (
                <>
                  <span className="morphe-gate__headline-line morphe-gate__headline-line--ar">
                    تعرّف إلى <em>مورفي</em>،
                  </span>
                  <span className="morphe-gate__headline-line morphe-gate__headline-line--ar">
                    دليلك إلى <em>تيرامورف</em>.
                  </span>
                </>
              ) : (
                <>
                  <span className="morphe-gate__headline-line">
                    <Word index={0}>Meet</Word>{" "}
                    <Word index={1} brass>
                      Morphe,
                    </Word>
                  </span>
                  <span className="morphe-gate__headline-line">
                    <Word index={2}>your</Word> <Word index={3}>guide</Word>{" "}
                    <Word index={4}>to</Word>{" "}
                    <Word index={5} brass>
                      TerraMorph.
                    </Word>
                  </span>
                </>
              )}
            </span>
          </h1>

          <p className="morphe-gate__lede">
            {t(
              "A calm intelligence for complex questions. Ask about our work, find the right service, and leave with a clear next step.",
              "ذكاء هادئ للأسئلة المعقدة. اسأل عن عملنا، واعثر على الخدمة المناسبة، واخرج بخطوة تالية واضحة.",
            )}
          </p>

          <div className="morphe-gate__actions">
            <MagneticAction
              destination="morphe"
              selected={transitionTarget === "morphe"}
              disabled={Boolean(transitionTarget)}
              meta={`01 / ${t("Intelligence", "الذكاء")}`}
              title={t("Enter with Morphe", "ادخل مع مورفي")}
              body={t(
                "A private workspace for questions, research and guided discovery.",
                "مساحة خاصة للأسئلة والبحث والاستكشاف الموجّه.",
              )}
              action={t("Open Morphe", "افتح مورفي")}
              variant="primary"
              onChoose={() => onChoose("morphe")}
              onState={onGatewayState}
            />
            <MagneticAction
              destination="site"
              selected={transitionTarget === "site"}
              disabled={Boolean(transitionTarget)}
              meta={`02 / ${t("Exploration", "الاستكشاف")}`}
              title={t("Explore TerraMorph", "استكشف تيرامورف")}
              body={t(
                "The work, the method, the services and the people behind them.",
                "الأعمال والمنهجية والخدمات والأشخاص الذين يقفون خلفها.",
              )}
              action={t("Open the website", "افتح الموقع")}
              variant="secondary"
              onChoose={() => onChoose("site")}
              onState={onGatewayState}
            />
          </div>

          <div className="morphe-gate__ready" role="status">
            <i aria-hidden />
            <span>
              <strong>{t("Morphe is ready", "مورفي جاهز")}</strong>
              <small>
                {t(
                  "Calm, considered, and always in your corner.",
                  "هادئ ومتأنٍّ ودائماً إلى جانبك.",
                )}
              </small>
            </span>
          </div>
        </div>

        <div className="morphe-gate__presence">
          <span className="morphe-gate__presence-label morphe-gate__presence-label--top">
            {t("Morphe / 01", "مورفي / ٠١")}
          </span>
          <MorpheOrb
            state={gatewayCharacterState}
            paused={motionPaused}
            className="morphe-gate__orb"
          />
          <div className="morphe-gate__companion">
            <MorpheCharacter
              state={gatewayCharacterState}
              interactive
              paused={motionPaused}
            />
            <span>
              <i aria-hidden />
              {t("Present", "حاضر")}
            </span>
          </div>
          <span className="morphe-gate__presence-label morphe-gate__presence-label--bottom">
            {t("TerraMorph · intelligence", "تيرامورف · ذكاء")}
          </span>
        </div>

        <button
          type="button"
          className="morphe-gate__scroll"
          onClick={scrollToCapabilities}
        >
          <span>{t("See what Morphe does", "اكتشف ما يفعله مورفي")}</span>
          <i aria-hidden />
        </button>
      </section>

      <section
        id="morphe-capabilities"
        className="morphe-gate__capabilities"
        aria-labelledby="morphe-capabilities-title"
      >
        <header className="morphe-gate__section-head">
          <p className="morphe-gate__eyebrow">
            <span aria-hidden>02</span>
            {t("Capabilities", "القدرات")}
          </p>
          <h2 id="morphe-capabilities-title">
            {t(
              "One intelligence. Four ways forward.",
              "ذكاء واحد. أربع طرق للمضي قدماً.",
            )}
          </h2>
          <p>
            {t(
              "Morphe is designed to reduce distance — between a hard question and a useful answer, between a visitor and the right next step.",
              "صُمّم مورفي لتقليص المسافة — بين سؤال صعب وإجابة مفيدة، وبين الزائر والخطوة التالية الصحيحة.",
            )}
          </p>
        </header>

        <div className="morphe-gate__capability-grid">
          {capabilities.map((capability) => (
            <Capability key={capability.index} {...capability} />
          ))}
        </div>

        <div className="morphe-gate__capability-cta">
          <p>
            {t(
              "Start with a question. Morphe will help you shape the rest.",
              "ابدأ بسؤال. سيساعدك مورفي في تشكيل ما تبقّى.",
            )}
          </p>
          <button
            type="button"
            onClick={() => onChoose("morphe")}
            disabled={Boolean(transitionTarget)}
          >
            {t("Enter the workspace", "ادخل مساحة العمل")}
            <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
          </button>
        </div>
      </section>

      <footer className="morphe-gate__footer">
        <div>
          <Emblem tone="ivory" className="morphe-gate__footer-mark" />
          <span>
            <strong>TERRAMORPH</strong>
            <small>
              {t("One TerraMorph · Two experiences", "تيرامورف واحد · تجربتان")}
            </small>
          </span>
        </div>
        <p>{t("Morphe · TerraMorph intelligence", "مورفي · ذكاء تيرامورف")}</p>
        <button type="button" onClick={scrollToTop}>
          {t("Back to top", "إلى الأعلى")}
          <ArrowUpRight size={14} strokeWidth={1.5} aria-hidden />
        </button>
      </footer>
    </main>
  )
}
