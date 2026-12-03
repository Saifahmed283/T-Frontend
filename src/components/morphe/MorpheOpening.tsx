import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react"
import { ArrowUpRight, X } from "lucide-react"

import { Emblem } from "@/components/motion/fx"
import type { Lang } from "@/pages/site/types"
import { morpheChatHref } from "@/lib/morpheRoutes"

import { MorpheCharacter, type MorpheCharacterState } from "./MorpheCharacter"
import { MorpheOrb } from "./MorpheOrb"
import { ParticleConstellation } from "./ParticleConstellation"

/* Character presence styles live with the workspace; the opening reuses the
   exact same Morphe so the guide never changes shape between surfaces. */
import "./MorpheExperience.css"
import "./MorpheOpening.css"

type Props = {
  lang: Lang
  /** `overlay` sits above the site after the brand intro; `page` fills /morphe. */
  mode?: "overlay" | "page"
  siteHref?: string
  /** Defaults to a workspace URL carrying the “where do I start?” prompt. */
  workspaceHref?: string
  /** Overlay dismissal / “Explore TerraMorph”. */
  onExplore?: () => void
  /** Rendered as a language switch in page mode. */
  onToggleLang?: () => void
}

const PRIMARY_PROMPT =
  "I am not sure where to start. Help me find the right TerraMorph next step."
const PRIMARY_PROMPT_AR =
  "لست متأكداً من أين أبدأ. ساعدني في العثور على الخطوة التالية المناسبة مع تيرامورف."

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)"

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return
    }
    const query = window.matchMedia(REDUCED_MOTION_QUERY)
    const update = () => setReduced(query.matches)
    update()
    query.addEventListener?.("change", update)
    return () => query.removeEventListener?.("change", update)
  }, [])

  return reduced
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
    <span className="morphe-opening__word-mask">
      <span
        className="morphe-opening__word"
        data-brass={brass || undefined}
        style={{ "--word-index": index } as CSSProperties}
      >
        {children}
      </span>
    </span>
  )
}

function Passage({
  destination,
  index,
  meta,
  title,
  body,
  action,
  href,
  onSelect,
  onState,
}: {
  destination: "morphe" | "site"
  index: string
  meta: string
  title: string
  body: string
  action: string
  href: string
  onSelect?: () => void
  onState: (state: MorpheCharacterState) => void
}) {
  const content = (
    <>
      <span className="morphe-opening__passage-index" aria-hidden>
        {index}
      </span>
      <span className="morphe-opening__passage-copy">
        <span className="morphe-opening__passage-meta">{meta}</span>
        <span className="morphe-opening__passage-title">{title}</span>
        <span className="morphe-opening__passage-body">{body}</span>
      </span>
      <span className="morphe-opening__passage-action">
        {action}
        <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden />
      </span>
      <span className="morphe-opening__passage-sweep" aria-hidden />
    </>
  )

  const shared = {
    className: "morphe-opening__passage",
    "data-destination": destination,
    onPointerEnter: () =>
      onState(destination === "morphe" ? "listening" : "guiding"),
    onPointerLeave: () => onState("idle"),
    onFocus: () => onState(destination === "morphe" ? "listening" : "guiding"),
    onBlur: () => onState("idle"),
  }

  return onSelect ? (
    <button type="button" {...shared} onClick={onSelect}>
      {content}
    </button>
  ) : (
    <a href={href} {...shared}>
      {content}
    </a>
  )
}

/**
 * The single two-experience opening.
 *
 * After the brand intro it overlays the site as a full-screen motion sequence;
 * on `/morphe` it renders as the page itself. One design, one component, so the
 * visitor never meets two competing “choose an experience” screens.
 */
export function MorpheOpening({
  lang,
  mode = "page",
  siteHref = "/",
  workspaceHref,
  onExplore,
  onToggleLang,
}: Props) {
  const ar = lang === "ar"
  const t = (en: string, arText: string) => (ar ? arText : en)
  const reduced = usePrefersReducedMotion()
  const overlay = mode === "overlay"

  const rootRef = useRef<HTMLDivElement>(null)
  const [characterState, setCharacterState] =
    useState<MorpheCharacterState>("idle")

  const workspace =
    workspaceHref ?? morpheChatHref(ar ? PRIMARY_PROMPT_AR : PRIMARY_PROMPT)

  /* Overlay behaves as a modal: it owns the page behind it, starts focus on the
     panel (not on a control, so no ring flashes mid-animation), contains Tab,
     and gives focus back when it closes. */
  useEffect(() => {
    if (!overlay) return

    const root = rootRef.current
    const previousOverflow = document.body.style.overflow
    const previouslyFocused = document.activeElement as HTMLElement | null
    document.body.style.overflow = "hidden"
    root?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onExplore?.()
        return
      }
      if (event.key !== "Tab") return

      const dialog = rootRef.current
      if (!dialog) return

      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        ),
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [overlay, onExplore])

  return (
    <div
      ref={rootRef}
      className="morphe-opening"
      data-mode={mode}
      data-reduced={reduced || undefined}
      dir={ar ? "rtl" : "ltr"}
      {...(overlay
        ? {
            role: "dialog",
            "aria-modal": true,
            "aria-labelledby": "morphe-opening-title",
            "aria-describedby": "morphe-opening-lede",
            tabIndex: -1,
            onClick: (event: ReactMouseEvent<HTMLDivElement>) => {
              /* Clicking the empty field around the composition dismisses it. */
              if (event.target === event.currentTarget) onExplore?.()
            },
          }
        : {})}
    >
      <div className="morphe-opening__atmosphere" aria-hidden>
        <div className="morphe-opening__backdrop" />
        <div className="morphe-opening__aurora" />
        <div className="morphe-opening__grid" />
        <ParticleConstellation
          paused={reduced}
          className="morphe-opening__particles"
        />
      </div>

      <div className="morphe-opening__header">
        <div className="morphe-opening__brand">
          <Emblem tone="ivory" className="morphe-opening__emblem" />
          <span>
            <strong>TERRAMORPH</strong>
            <small>{t("Morphe intelligence", "ذكاء مورفي")}</small>
          </span>
        </div>

        <div className="morphe-opening__header-actions">
          {onToggleLang ? (
            <button
              type="button"
              className="morphe-opening__lang"
              onClick={onToggleLang}
              aria-label={
                ar
                  ? "EN — " + t("Switch to English", "التبديل إلى الإنجليزية")
                  : "AR — " + t("Switch to Arabic", "التبديل إلى العربية")
              }
            >
              {ar ? "EN" : "AR"}
            </button>
          ) : null}

          {overlay && onExplore ? (
            <button
              type="button"
              className="morphe-opening__close"
              onClick={onExplore}
              aria-label={t(
                "Close and continue to the website",
                "إغلاق ومتابعة إلى الموقع",
              )}
            >
              <X size={17} strokeWidth={1.5} />
            </button>
          ) : null}
        </div>
      </div>

      <div
        className="morphe-opening__stage"
        role={overlay ? undefined : "main"}
      >
        <section
          className="morphe-opening__hero"
          aria-labelledby="morphe-opening-title"
        >
          <div className="morphe-opening__copy">
            <p className="morphe-opening__eyebrow">
              <span aria-hidden>01</span>
              {t("TerraMorph intelligence", "ذكاء تيرامورف")}
            </p>

            <h1
              id="morphe-opening-title"
              aria-label={t(
                "Meet Morphe, your guide to TerraMorph.",
                "تعرّف إلى مورفي، دليلك إلى تيرامورف.",
              )}
            >
              <span aria-hidden>
                {ar ? (
                  <>
                    <span className="morphe-opening__line morphe-opening__line--ar">
                      تعرّف إلى <em>مورفي</em>،
                    </span>
                    <span className="morphe-opening__line morphe-opening__line--ar">
                      دليلك إلى <em>تيرامورف</em>.
                    </span>
                  </>
                ) : (
                  <>
                    <span className="morphe-opening__line">
                      <Word index={0}>Meet</Word>{" "}
                      <Word index={1} brass>
                        Morphe,
                      </Word>
                    </span>
                    <span className="morphe-opening__line">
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

            <p className="morphe-opening__lede" id="morphe-opening-lede">
              {t(
                "A calm intelligence for complex questions. Ask about our work, find the right service, and leave with a clear next step.",
                "ذكاء هادئ للأسئلة المعقدة. اسأل عن عملنا، واعثر على الخدمة المناسبة، واخرج بخطوة تالية واضحة.",
              )}
            </p>
          </div>

          <div className="morphe-opening__presence">
            <svg
              className="morphe-opening__rings"
              viewBox="0 0 800 800"
              fill="none"
              aria-hidden="true"
            >
              <g className="morphe-opening__rings-spin">
                <ellipse
                  className="morphe-opening__ring"
                  cx="400"
                  cy="400"
                  rx="344"
                  ry="344"
                  pathLength={1}
                />
                <ellipse
                  className="morphe-opening__ring"
                  cx="400"
                  cy="400"
                  rx="292"
                  ry="368"
                  pathLength={1}
                  transform="rotate(24 400 400)"
                />
                <ellipse
                  className="morphe-opening__ring"
                  cx="400"
                  cy="400"
                  rx="360"
                  ry="232"
                  pathLength={1}
                  transform="rotate(-18 400 400)"
                />
                <circle
                  className="morphe-opening__ring-dot"
                  cx="400"
                  cy="56"
                  r="4"
                />
              </g>
            </svg>

            <MorpheOrb
              state={characterState}
              paused={reduced}
              className="morphe-opening__orb"
            />
            <MorpheCharacter
              state={characterState}
              interactive={!reduced}
              paused={reduced}
              className="morphe-opening__character"
            />
            <span className="morphe-opening__presence-tag">
              <i aria-hidden />
              {t("Morphe / present", "مورفي / حاضر")}
            </span>
          </div>
        </section>

        <div className="morphe-opening__passages">
          <Passage
            destination="morphe"
            index="01"
            meta={t("Intelligence", "الذكاء")}
            title={t("Enter with Morphe", "ادخل مع مورفي")}
            body={t(
              "A private workspace for questions, research and guided discovery.",
              "مساحة خاصة للأسئلة والبحث والاستكشاف الموجّه.",
            )}
            action={t("Open Morphe", "افتح مورفي")}
            href={workspace}
            onState={setCharacterState}
          />
          <Passage
            destination="site"
            index="02"
            meta={t("Exploration", "الاستكشاف")}
            title={t("Explore TerraMorph", "استكشف تيرامورف")}
            body={t(
              "The work, the method, the services and the people behind them.",
              "الأعمال والمنهجية والخدمات والأشخاص الذين يقفون خلفها.",
            )}
            action={t("Open the website", "افتح الموقع")}
            href={siteHref}
            onSelect={overlay ? onExplore : undefined}
            onState={setCharacterState}
          />
        </div>
      </div>

      <div className="morphe-opening__footer">
        <span>{t("Morphe is ready", "مورفي جاهز")}</span>
        <i aria-hidden />
        <span>
          {t(
            "Calm, considered, always in your corner.",
            "هادئ ومتأنٍّ ودائماً إلى جانبك.",
          )}
        </span>
      </div>
    </div>
  )
}
