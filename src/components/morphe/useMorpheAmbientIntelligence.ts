import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import type { Lang } from "@/pages/site/types"
import type { MorpheCharacterState } from "./MorpheCharacter"

type AmbientSignals = {
  enabled: boolean
  now: number
  sessionStartedAt: number
  lastActivityAt: number
  interactions: number
  currentSectionDwellMs: number
  scrollVelocity: number
}

type WeatherContext = {
  temperature: number
  condition: string
} | null

type AmbientSnapshot = {
  reaction: AmbientReaction
  status: string
}

type AmbientReaction = Exclude<
  MorpheCharacterState,
  "guiding" | "speaking" | "paused"
>

const REACTION_COPY: Record<
  AmbientReaction,
  Record<Lang, string>
> = {
  idle: { en: "Observing quietly", ar: "أراقب بهدوء" },
  listening: { en: "Learning your direction", ar: "أتعرّف على اتجاهك" },
  thinking: { en: "Following your focus", ar: "أتابع مجال تركيزك" },
  happy: { en: "A clear pattern is forming", ar: "بدأ نمط واضح في الظهور" },
  sad: { en: "A path may be missing", ar: "قد يكون هناك مسار مفقود" },
  exhausted: { en: "A pause may help", ar: "قد تساعدك استراحة قصيرة" },
  bored: { en: "Ready when you are", ar: "أنا مستعد عندما تكون جاهزاً" },
  angry: { en: "Something needs attention", ar: "هناك ما يحتاج إلى الانتباه" },
  surprised: { en: "A new direction appeared", ar: "ظهر اتجاه جديد" },
}

export function deriveAmbientReaction(signals: AmbientSignals): AmbientReaction {
  if (!signals.enabled) return "idle"

  const idleMs = signals.now - signals.lastActivityAt
  const sessionMs = signals.now - signals.sessionStartedAt

  if (idleMs > 75_000) return "bored"
  if (sessionMs > 15 * 60_000 && signals.interactions > 10) return "exhausted"
  if (signals.scrollVelocity > 2_400) return "surprised"
  if (signals.currentSectionDwellMs > 55_000) return "thinking"
  if (signals.interactions >= 7) return "happy"
  if (signals.interactions > 0) return "listening"
  return "idle"
}

function weatherCondition(code: number, lang: Lang) {
  if (code === 0) return lang === "ar" ? "صافٍ" : "Clear"
  if (code <= 3) return lang === "ar" ? "غائم جزئياً" : "Partly cloudy"
  if (code <= 48) return lang === "ar" ? "ضبابي" : "Misty"
  if (code <= 67) return lang === "ar" ? "ممطر" : "Rain"
  if (code <= 77) return lang === "ar" ? "ثلجي" : "Snow"
  if (code <= 82) return lang === "ar" ? "زخات مطر" : "Showers"
  return lang === "ar" ? "عواصف محتملة" : "Possible storms"
}

export function useMorpheAmbientIntelligence({
  enabled,
  activeTopicId,
  lang,
}: {
  enabled: boolean
  activeTopicId: string
  lang: Lang
}) {
  const sessionStartedAt = useRef(Date.now())
  const lastActivityAt = useRef(Date.now())
  const interactions = useRef(0)
  const scrollVelocity = useRef(0)
  const sectionStartedAt = useRef(Date.now())
  const previousSection = useRef(activeTopicId)
  const lastScroll = useRef({ at: Date.now(), y: 0 })
  const [clock, setClock] = useState(() => new Date())
  const [weather, setWeather] = useState<WeatherContext>(null)
  const [snapshot, setSnapshot] = useState<AmbientSnapshot>({
    reaction: "idle",
    status: REACTION_COPY.idle[lang],
  })

  useEffect(() => {
    if (previousSection.current !== activeTopicId) {
      previousSection.current = activeTopicId
      sectionStartedAt.current = Date.now()
    }
  }, [activeTopicId])

  useEffect(() => {
    const update = () => {
      const now = Date.now()
      const reaction = deriveAmbientReaction({
        enabled,
        now,
        sessionStartedAt: sessionStartedAt.current,
        lastActivityAt: lastActivityAt.current,
        interactions: interactions.current,
        currentSectionDwellMs: now - sectionStartedAt.current,
        scrollVelocity: scrollVelocity.current,
      })
      setClock(new Date(now))
      setSnapshot({ reaction, status: REACTION_COPY[reaction][lang] })
      scrollVelocity.current *= 0.42
    }

    update()
    const timer = window.setInterval(update, 10_000)
    if (!enabled) return () => window.clearInterval(timer)

    const activity = () => {
      lastActivityAt.current = Date.now()
    }
    const click = () => {
      activity()
      interactions.current += 1
      update()
    }
    const scroll = () => {
      const now = Date.now()
      const elapsed = Math.max(16, now - lastScroll.current.at)
      scrollVelocity.current =
        (Math.abs(window.scrollY - lastScroll.current.y) / elapsed) * 1_000
      lastScroll.current = { at: now, y: window.scrollY }
      activity()
    }

    window.addEventListener("pointerdown", activity, { passive: true })
    window.addEventListener("keydown", activity)
    window.addEventListener("click", click, { capture: true })
    window.addEventListener("scroll", scroll, { passive: true })
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("pointerdown", activity)
      window.removeEventListener("keydown", activity)
      window.removeEventListener("click", click, { capture: true })
      window.removeEventListener("scroll", scroll)
    }
  }, [enabled, lang])

  const loadPreviouslyGrantedWeather = useCallback(() => {
    if (!navigator.geolocation) return
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const query = new URLSearchParams({
            latitude: coords.latitude.toFixed(3),
            longitude: coords.longitude.toFixed(3),
            current: "temperature_2m,weather_code",
            timezone: "auto",
          })
          const response = await fetch(`https://api.open-meteo.com/v1/forecast?${query}`)
          if (!response.ok) throw new Error("Weather unavailable")
          const data = (await response.json()) as {
            current?: { temperature_2m?: number; weather_code?: number }
          }
          const temperature = data.current?.temperature_2m
          const code = data.current?.weather_code
          if (typeof temperature !== "number" || typeof code !== "number") {
            throw new Error("Weather response incomplete")
          }
          setWeather({
            temperature: Math.round(temperature),
            condition: weatherCondition(code, lang),
          })
        } catch {
          // Weather context is optional; Morphe remains quiet when it is unavailable.
        }
      },
      () => {
        // A previously granted permission can still become unavailable.
      },
      { enableHighAccuracy: false, timeout: 8_000, maximumAge: 30 * 60_000 },
    )
  }, [lang])

  useEffect(() => {
    if (!enabled || !navigator.permissions || !navigator.geolocation) return
    let active = true
    navigator.permissions
      .query({ name: "geolocation" })
      .then((permission) => {
        if (active && permission.state === "granted") {
          loadPreviouslyGrantedWeather()
        }
      })
      .catch(() => {
        // Unsupported permission APIs must never trigger a location prompt.
      })
    return () => {
      active = false
    }
  }, [enabled, loadPreviouslyGrantedWeather])

  const timeLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === "ar" ? "ar" : "en", {
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(clock),
    [clock, lang],
  )

  return {
    ...snapshot,
    timeLabel,
    weather,
  }
}
