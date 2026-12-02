import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowRight, HelpCircle, MessageSquare, X } from "lucide-react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

import { MORPHE_GUIDE_PATH } from "@/lib/morpheRoutes"
import type { Lang } from "@/pages/site/types"
import { MorpheCharacter, type MorpheCharacterState } from "./MorpheCharacter"
import { useMorpheAmbientIntelligence } from "./useMorpheAmbientIntelligence"
import "./MorpheExperience.css"

type Props = {
  lang: Lang
  analyticsEnabled?: boolean
  onOpen: (prompt?: string) => void
}

type Topic = {
  id: string
  title: Record<Lang, string>
  brief: Record<Lang, string>
  prompt: Record<Lang, string>
}

type TutorialCard = {
  title: string
  body: string
}

const topics: Topic[] = [
  {
    id: "for",
    title: { en: "Who TerraMorph serves", ar: "من تخدم تيرامورف" },
    brief: {
      en: "Start with your role. TerraMorph adapts its evidence, methods and pathways to the institution making the decision.",
      ar: "ابدأ بدورك. تكيّف تيرامورف أدلتها ومنهجياتها ومساراتها مع المؤسسة التي تتخذ القرار.",
    },
    prompt: {
      en: "Help me find the TerraMorph pathway that best matches my role.",
      ar: "ساعدني في إيجاد مسار تيرامورف الأنسب لدوري.",
    },
  },
  {
    id: "cause",
    title: { en: "Three houses and services", ar: "البيوت والخدمات الثلاثة" },
    brief: {
      en: "TerraMorph works across Development, Business and Youth, with Consultancy, Trainings and Signals as its core services.",
      ar: "تعمل TerraMorph عبر التنمية والأعمال والشباب، وتقدّم الاستشارات والتدريبات والإشارات كخدمات أساسية.",
    },
    prompt: {
      en: "Explain TerraMorph's three houses and three services, and help me find the right next step.",
      ar: "اشرح بيوت TerraMorph الثلاثة وخدماتها الثلاث، وساعدني في تحديد الخطوة التالية المناسبة.",
    },
  },
  {
    id: "about",
    title: { en: "The people and practice", ar: "الأشخاص والممارسة" },
    brief: {
      en: "Meet the network behind the work and see how specialist expertise is assembled around each mandate.",
      ar: "تعرّف على الشبكة وراء العمل وكيف تُجمع الخبرات المتخصصة حول كل مهمة.",
    },
    prompt: {
      en: "Who should I know in the TerraMorph network for my area of work?",
      ar: "من ينبغي أن أعرفه في شبكة تيرامورف لمجال عملي؟",
    },
  },
  {
    id: "join",
    title: { en: "Ways to participate", ar: "طرق المشاركة" },
    brief: {
      en: "Explore expert, associate, career and partnership routes without committing before you understand the fit.",
      ar: "استكشف مسارات الخبراء والشركاء والوظائف والشراكات دون التزام قبل فهم مدى الملاءمة.",
    },
    prompt: {
      en: "Show me the most suitable way to participate in TerraMorph.",
      ar: "اعرض لي أنسب طريقة للمشاركة في تيرامورف.",
    },
  },
  {
    id: "conversation",
    title: { en: "Begin a conversation", ar: "ابدأ محادثة" },
    brief: {
      en: "If your question is still taking shape, Morphe can help turn it into a clear next step before you contact the team.",
      ar: "إذا كان سؤالك ما زال يتشكل، يمكن لمورفي مساعدتك في تحويله إلى خطوة تالية واضحة قبل التواصل مع الفريق.",
    },
    prompt: {
      en: "Help me turn my question into a clear next step for TerraMorph.",
      ar: "ساعدني في تحويل سؤالي إلى خطوة تالية واضحة مع تيرامورف.",
    },
  },
]

const tutorial = {
  en: [
    {
      title: "I move with the page",
      body: "As you explore, I float smoothly around the page and recognise the section closest to you.",
    },
    {
      title: "Select me for a brief",
      body: "Click me—or focus me and press Enter—to get a short explanation of the section.",
    },
    {
      title: "Continue in the workspace",
      body: "Choose “Ask Morphe” from any brief and I will carry that context into the full workspace.",
    },
  ],
  ar: [
    {
      title: "أتحرك مع الصفحة",
      body: "أثناء الاستكشاف أطفو بسلاسة حول الصفحة وأتعرف على القسم الأقرب إليك.",
    },
    {
      title: "اخترني للحصول على موجز",
      body: "انقر عليّ — أو ركّز عليّ واضغط Enter — لتحصل على شرح قصير للقسم.",
    },
    {
      title: "تابع في مساحة العمل",
      body: "اختر «اسأل مورفي» من أي موجز وسأنقل السياق إلى مساحة العمل الكاملة.",
    },
  ],
} satisfies Record<Lang, TutorialCard[]>

export function MorpheSiteGuide({
  lang,
  analyticsEnabled = false,
  onOpen,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const hintTimerRef = useRef<number | null>(null)
  const vanishedRef = useRef(false)
  const hasDockedRef = useRef(false)
  const movingRef = useRef(false)
  const hoveredRef = useRef(false)
  const lastPositionRef = useRef({ x: 0, y: 0 })
  const showImmediatelyRef = useRef<() => void>(() => {})
  const seenTopicsRef = useRef(new Set<number>([0]))
  const panelOpenRef = useRef(false)
  const movementSequenceRef = useRef(0)
  const lastTravelAngleRef = useRef<number | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [side, setSide] = useState<"start" | "end">("end")
  const [moving, setMoving] = useState(false)
  const [vanished, setVanished] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [briefOpen, setBriefOpen] = useState(false)
  const [hintVisible, setHintVisible] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [tutorialStep, setTutorialStep] = useState(0)
  const topic = topics[activeIndex] ?? topics[0]
  const ar = lang === "ar"
  const ambient = useMorpheAmbientIntelligence({
    enabled: analyticsEnabled,
    activeTopicId: topic.id,
    lang,
  })

  const characterState: MorpheCharacterState = moving
    ? "guiding"
    : briefOpen || tutorialOpen || hintVisible
      ? "speaking"
      : hovered
        ? "listening"
        : ambient.reaction

  const activateTopic = useCallback((index: number) => {
    setActiveIndex((current) => {
      if (current === index) return current
      if (!panelOpenRef.current && !seenTopicsRef.current.has(index)) {
        seenTopicsRef.current.add(index)
        setHintVisible(true)
        if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current)
        hintTimerRef.current = window.setTimeout(
          () => setHintVisible(false),
          4200,
        )
      }
      return index
    })
  }, [])

  const dock = useCallback((index: number) => {
    const root = rootRef.current
    if (!root) return
    if (vanishedRef.current) showImmediatelyRef.current()
    const mobile = window.innerWidth < 720
    const width = mobile ? 82 : 154
    const height = mobile ? 114 : 200
    const minX = 12
    const minY = mobile ? 88 : 72
    const maxX = Math.max(12, window.innerWidth - width - (mobile ? 8 : 24))
    const maxY = Math.max(96, window.innerHeight - height - (mobile ? 12 : 28))
    if (!hasDockedRef.current) {
      hasDockedRef.current = true
      lastPositionRef.current = { x: maxX, y: maxY }
      setSide("end")
      gsap.set(root, {
        x: maxX,
        y: maxY,
        rotation: 0,
        scale: 1,
        autoAlpha: 1,
      })
      return
    }
    const currentXValue = Number(gsap.getProperty(root, "x"))
    const currentYValue = Number(gsap.getProperty(root, "y"))
    const currentX = Number.isFinite(currentXValue) ? currentXValue : maxX * 0.5
    const currentY = Number.isFinite(currentYValue) ? currentYValue : maxY * 0.5
    const sequence = ++movementSequenceRef.current
    const lastAngle = lastTravelAngleRef.current
    const horizontalTravel = Math.min(
      maxX * (mobile ? 0.72 : 0.52),
      mobile ? 210 : 520,
    )
    const verticalTravel = Math.min(
      (maxY - minY) * (mobile ? 0.58 : 0.48),
      mobile ? 190 : 360,
    )
    const minimumTravel = mobile ? 82 : 150
    let x = currentX
    let y = currentY
    let travelAngle = 0

    for (let attempt = 0; attempt < 6; attempt += 1) {
      let candidateAngle =
        index * 0.71 +
        sequence * 2.399963229728653 +
        attempt * 1.37 +
        Math.random() * 0.62

      if (lastAngle !== null) {
        const difference = Math.atan2(
          Math.sin(candidateAngle - lastAngle),
          Math.cos(candidateAngle - lastAngle),
        )
        if (Math.abs(difference) < 1.18) {
          candidateAngle += difference >= 0 ? 1.48 : -1.48
        }
      }

      const distanceScale = 0.66 + Math.random() * 0.34
      const candidateX = Math.max(
        minX,
        Math.min(
          maxX,
          currentX +
            Math.cos(candidateAngle) * horizontalTravel * distanceScale,
        ),
      )
      const candidateY = Math.max(
        minY,
        Math.min(
          maxY,
          currentY + Math.sin(candidateAngle) * verticalTravel * distanceScale,
        ),
      )
      const candidateDistance = Math.hypot(
        candidateX - currentX,
        candidateY - currentY,
      )

      x = candidateX
      y = candidateY
      travelAngle = Math.atan2(y - currentY, x - currentX)
      if (candidateDistance >= minimumTravel) break
    }

    lastTravelAngleRef.current = travelAngle
    const direction = Math.sign(x - currentX)
    const distance = Math.hypot(x - currentX, y - currentY)
    const duration = Math.max(0.9, Math.min(1.8, distance / 430 + 0.72))
    const arc = Math.max(26, Math.min(84, distance * 0.18))
    const controlX =
      currentX + (x - currentX) * 0.48 + Math.sign(y - currentY || 1) * arc
    const controlY =
      currentY +
      (y - currentY) * 0.42 -
      Math.sign(x - currentX || 1) * arc * 0.55
    const nextSide = x > window.innerWidth / 2 ? "end" : "start"
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    lastPositionRef.current = { x, y }
    setSide(nextSide)
    movingRef.current = !reducedMotion
    setMoving(!reducedMotion)
    gsap.to(
      root,
      reducedMotion
        ? {
            x,
            y,
            rotation: 0,
            duration: 0,
            overwrite: true,
            onComplete: () => {
              movingRef.current = false
              setMoving(false)
            },
          }
        : {
            keyframes: [
              {
                x: controlX,
                y: controlY,
                rotation: direction * 4.5,
                scale: 1.025,
                duration: duration * 0.52,
                ease: "power2.in",
              },
              {
                x,
                y,
                rotation: direction * -0.8,
                scale: 1,
                duration: duration * 0.48,
                ease: "power3.out",
              },
            ],
            overwrite: true,
            onComplete: () => {
              gsap.to(root, {
                rotation: 0,
                duration: 0.65,
                ease: "elastic.out(1, 0.62)",
                overwrite: "auto",
              })
              movingRef.current = false
              setMoving(false)
            },
          },
    )
  }, [])

  useEffect(() => {
    panelOpenRef.current = briefOpen || tutorialOpen
  }, [briefOpen, tutorialOpen])

  useEffect(() => {
    const root = rootRef.current
    if (
      !root ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return
    }

    let hideTimer = 0
    let returnTimer = 0
    let cancelled = false

    const scheduleHide = (delay = 15000) => {
      window.clearTimeout(hideTimer)
      hideTimer = window.setTimeout(hide, delay)
    }

    const showImmediately = () => {
      if (!vanishedRef.current) {
        scheduleHide()
        return
      }

      window.clearTimeout(hideTimer)
      window.clearTimeout(returnTimer)
      gsap.killTweensOf(root)
      vanishedRef.current = false
      movingRef.current = false
      setVanished(false)
      setMoving(false)
      gsap.set(root, {
        ...lastPositionRef.current,
        autoAlpha: 1,
        scale: 1,
        rotation: 0,
      })
      scheduleHide()
    }

    const hide = () => {
      if (cancelled) return
      if (
        panelOpenRef.current ||
        hoveredRef.current ||
        movingRef.current ||
        document.visibilityState !== "visible"
      ) {
        scheduleHide(5000)
        return
      }

      const currentX = Number(gsap.getProperty(root, "x")) || 0
      const currentY = Number(gsap.getProperty(root, "y")) || 0
      const direction = currentX < window.innerWidth / 2 ? -1 : 1
      const exitX = direction < 0 ? -180 : window.innerWidth + 180
      const exitControlX = currentX + (exitX - currentX) * 0.55
      const exitControlY = currentY - 58
      lastPositionRef.current = { x: currentX, y: currentY }
      vanishedRef.current = true
      movingRef.current = true
      setMoving(true)

      gsap.to(root, {
        keyframes: [
          {
            x: exitControlX,
            y: exitControlY,
            rotation: direction * 13,
            scale: 1.04,
            duration: 0.4,
            ease: "power2.in",
          },
          {
            x: exitX,
            y: currentY - 24,
            rotation: direction * 26,
            scale: 0.62,
            autoAlpha: 0,
            duration: 0.42,
            ease: "power3.in",
          },
        ],
        overwrite: true,
        onComplete: () => {
          if (cancelled) return
          movingRef.current = false
          setMoving(false)
          setVanished(true)
          returnTimer = window.setTimeout(() => {
            if (cancelled || !vanishedRef.current) return

            const enterX = direction < 0 ? window.innerWidth + 24 : -180
            const enterY = Math.max(
              72,
              Math.min(window.innerHeight - 120, currentY + 12),
            )
            gsap.set(root, {
              x: enterX,
              y: enterY,
              rotation: -direction * 16,
              scale: 0.68,
              autoAlpha: 1,
            })
            vanishedRef.current = false
            movingRef.current = true
            setVanished(false)
            setMoving(true)
            gsap.to(root, {
              keyframes: [
                {
                  x: (enterX + currentX) / 2,
                  y: enterY - 54,
                  rotation: -direction * 6,
                  scale: 1.04,
                  duration: 0.42,
                  ease: "power2.out",
                },
                {
                  x: currentX,
                  y: currentY,
                  rotation: 0,
                  scale: 1,
                  duration: 0.48,
                  ease: "back.out(1.4)",
                },
              ],
              overwrite: true,
              onComplete: () => {
                movingRef.current = false
                setMoving(false)
                scheduleHide()
              },
            })
          }, 900)
        },
      })
    }

    showImmediatelyRef.current = showImmediately
    const onUserActivity = () => showImmediately()
    window.addEventListener("pointerdown", onUserActivity, { passive: true })
    window.addEventListener("keydown", onUserActivity)
    window.addEventListener("scroll", onUserActivity, { passive: true })
    scheduleHide(12000)

    return () => {
      cancelled = true
      window.clearTimeout(hideTimer)
      window.clearTimeout(returnTimer)
      window.removeEventListener("pointerdown", onUserActivity)
      window.removeEventListener("keydown", onUserActivity)
      window.removeEventListener("scroll", onUserActivity)
      showImmediatelyRef.current = () => {}
      gsap.killTweensOf(root)
    }
  }, [])

  useEffect(() => {
    const triggers: ReturnType<typeof ScrollTrigger.create>[] = []
    topics.forEach((candidate, index) => {
      const element = document.getElementById(candidate.id)
      if (!element) return
      triggers.push(
        ScrollTrigger.create({
          trigger: element,
          start: "top 55%",
          end: "bottom 45%",
          onEnter: () => activateTopic(index),
          onEnterBack: () => activateTopic(index),
        }),
      )
    })
    return () => {
      triggers.forEach((trigger) => trigger.kill())
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current)
    }
  }, [activateTopic])

  useEffect(() => {
    dock(activeIndex)
  }, [activeIndex, briefOpen, dock, tutorialOpen, tutorialStep])

  const finishTutorial = () => {
    setTutorialOpen(false)
    setTutorialStep(0)
  }

  const tutorialContent = tutorial[lang][tutorialStep]

  const statusText = moving
    ? ar
      ? "أنتقل"
      : "Moving"
    : ambient.weather
      ? `${ambient.timeLabel} · ${ambient.weather.temperature}° ${ambient.weather.condition}`
      : ambient.timeLabel

  return (
    <div
      ref={rootRef}
      className="morphe-roaming-guide"
      data-side={side}
      data-panel-open={briefOpen || tutorialOpen || undefined}
      data-vanished={vanished || undefined}
      aria-hidden={vanished || undefined}
      dir={ar ? "rtl" : "ltr"}
    >
      <button
        type="button"
        className="morphe-roaming-guide__character"
        onClick={() => {
          setHintVisible(false)
          setBriefOpen((value) => !value)
        }}
        onPointerEnter={() => {
          hoveredRef.current = true
          setHovered(true)
        }}
        onPointerLeave={() => {
          hoveredRef.current = false
          setHovered(false)
        }}
        onFocus={() => {
          hoveredRef.current = true
          setHovered(true)
        }}
        onBlur={() => {
          hoveredRef.current = false
          setHovered(false)
        }}
        aria-expanded={briefOpen}
        aria-label={
          ar
            ? `موجز مورفي: ${topic.title.ar} — ${statusText}`
            : `Morphe briefing: ${topic.title.en} — ${statusText}`
        }
      >
        <MorpheCharacter state={characterState} interactive />
        <span className="morphe-roaming-guide__status">
          <strong>{topic.title[lang]}</strong> <small>{statusText}</small>
        </span>
      </button>

      {hintVisible && !briefOpen && !tutorialOpen ? (
        <button
          type="button"
          className="morphe-roaming-guide__hint"
          onClick={() => {
            setHintVisible(false)
            setBriefOpen(true)
          }}
        >
          <span>{topic.title[lang]}</span>
          <small>
            {ar ? "اضغط للحصول على موجز" : "Select for a short brief"}
          </small>
        </button>
      ) : null}

      {briefOpen ? (
        <section
          className="morphe-guide-card"
          aria-labelledby="morphe-brief-title"
        >
          <button
            type="button"
            className="morphe-guide-card__close"
            onClick={() => setBriefOpen(false)}
            aria-label={ar ? "إغلاق الموجز" : "Close briefing"}
          >
            <X size={17} />
          </button>
          <p>{ar ? "موجز سياقي" : "Context brief"}</p>
          <h2 id="morphe-brief-title">{topic.title[lang]}</h2>
          <div>{topic.brief[lang]}</div>
          <button
            type="button"
            className="morphe-guide-card__primary"
            onClick={() => onOpen(topic.prompt[lang])}
          >
            <MessageSquare size={16} />
            {ar ? "اسأل مورفي عن هذا" : "Ask Morphe about this"}
          </button>
          <button
            type="button"
            className="morphe-guide-card__secondary"
            onClick={() => {
              setBriefOpen(false)
              setTutorialStep(0)
              setTutorialOpen(true)
            }}
          >
            <HelpCircle size={15} />
            {ar ? "كيفية استخدام مورفي" : "How to use Morphe"}
          </button>
          <a
            className="morphe-guide-card__secondary"
            href={MORPHE_GUIDE_PATH}
          >
            {ar ? "تعرّف إلى مورفي" : "Meet Morphe"}
            <ArrowRight size={15} />
          </a>
        </section>
      ) : null}

      {tutorialOpen ? (
        <section
          className="morphe-guide-card morphe-guide-card--tutorial"
          aria-labelledby="morphe-tutorial-title"
        >
          <button
            type="button"
            className="morphe-guide-card__close"
            onClick={finishTutorial}
            aria-label={ar ? "إغلاق الدليل" : "Close tutorial"}
          >
            <X size={17} />
          </button>
          <p>
            {ar ? "دليل مورفي" : "Morphe guide"} · {tutorialStep + 1}/
            {tutorial[lang].length}
          </p>
          <h2 id="morphe-tutorial-title">{tutorialContent.title}</h2>
          <div>{tutorialContent.body}</div>
          <div className="morphe-guide-card__progress" aria-hidden="true">
            {tutorial[lang].map((_, index) => (
              <i key={index} data-active={index <= tutorialStep || undefined} />
            ))}
          </div>
          <button
            type="button"
            className="morphe-guide-card__primary"
            onClick={() => {
              if (tutorialStep === tutorial[lang].length - 1) {
                finishTutorial()
              } else {
                setTutorialStep((step) => step + 1)
              }
            }}
          >
            {tutorialStep === tutorial[lang].length - 1
              ? ar
                ? "ابدأ الاستكشاف"
                : "Start exploring"
              : ar
                ? "التالي"
                : "Next"}
            <ArrowRight size={16} />
          </button>
          <button
            type="button"
            className="morphe-guide-card__secondary"
            onClick={finishTutorial}
          >
            {ar ? "تخطي الدليل" : "Skip tutorial"}
          </button>
        </section>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {moving
          ? ar
            ? `مورفي ينتقل إلى ${topic.title.ar}`
            : `Morphe is moving to ${topic.title.en}`
          : ""}
      </span>
    </div>
  )
}
