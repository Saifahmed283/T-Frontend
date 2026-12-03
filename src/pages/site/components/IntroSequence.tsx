import { useCallback, useEffect, useState } from "react"

import "@/styles/intro.css"

import type { Lang } from "../types"

const STORAGE_KEY = "tm_intro_seen"

type Phase = "undecided" | "playing" | "revealing" | "reduced" | "done"

const LETTERS = "TERRAMORPH".split("")

type Props = {
  /** `played` is false when the intro was skipped because it was already seen
      (or because it is disabled on a non-entry route). */
  onDone: (played: boolean) => void
  enabled: boolean
  lang: Lang
}

export default function IntroSequence({ onDone, enabled, lang }: Props) {
  const ar = lang === "ar"

  /* Start as `undecided` and render nothing. sessionStorage is only touched in
     an effect, so prerendered HTML stays stable and returning visitors never
     get a one-frame flash of the intro. */
  const [phase, setPhase] = useState<Phase>("undecided")
  const [skipEnabled, setSkipEnabled] = useState(false)

  const finish = useCallback(
    (played: boolean) => {
      setPhase("done")
      onDone(played)
    },
    [onDone],
  )

  const reveal = useCallback(() => {
    setPhase("revealing")
  }, [])

  useEffect(() => {
    let seen = false
    try {
      seen = sessionStorage.getItem(STORAGE_KEY) === "1"
    } catch {
      /* storage unavailable */
    }

    if (!enabled || seen) {
      finish(false)
      return
    }

    try {
      sessionStorage.setItem(STORAGE_KEY, "1")
    } catch {
      /* storage unavailable */
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    setPhase(reduced ? "reduced" : "playing")
  }, [enabled, finish])

  /* One timeline per phase. Changing phase re-renders the layer so its CSS
     animations (and the navy wipe after a skip) start from frame zero. */
  useEffect(() => {
    if (phase === "playing") {
      const skipTimer = window.setTimeout(() => setSkipEnabled(true), 1000)
      const revealTimer = window.setTimeout(reveal, 2900)
      return () => {
        window.clearTimeout(skipTimer)
        window.clearTimeout(revealTimer)
      }
    }

    if (phase === "revealing") {
      const doneTimer = window.setTimeout(() => finish(true), 1350)
      return () => window.clearTimeout(doneTimer)
    }

    if (phase === "reduced") {
      const doneTimer = window.setTimeout(() => finish(true), 500)
      return () => window.clearTimeout(doneTimer)
    }
  }, [phase, finish, reveal])

  useEffect(() => {
    if (phase !== "playing" && phase !== "revealing" && phase !== "reduced") {
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = previous
    }
  }, [phase])

  const skip = useCallback(() => {
    if (!skipEnabled || phase !== "playing") return
    reveal()
  }, [skipEnabled, phase, reveal])

  useEffect(() => {
    if (phase !== "playing") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") skip()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [phase, skip])

  if (phase === "undecided" || phase === "done") return null

  if (phase === "reduced") {
    return (
      <div className="tm-intro tm-intro--reduced" role="presentation">
        <div className="tm-intro__reduced">
          <img src="/emblem.svg" alt="" />
          <span aria-label="TERRAMORPH">TERRAMORPH</span>
        </div>
      </div>
    )
  }

  return (
    <div
      className="tm-intro"
      data-phase={phase}
      role="presentation"
      onClick={skip}
    >
      <div className="tm-intro__ivory" />

      <div className="tm-intro__scene">
        <span className="tm-intro__ground" aria-hidden="true" />

        {/* The mark is the real emblem, not a lookalike. These are the exact
            paths from public/emblem.svg, animated with the original intro's
            `intro-draw` / `intro-rise` classes and stagger. Every frame is a
            subset of the real logo, so the circle and column can never drift
            into the wrong shape. */}
        <div className="tm-intro__mark">
          <svg
            className="tm-intro__emblem-svg"
            viewBox="0 0 75 74"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            {/* outer roundel */}
            <path
              d="M37.3115 0.5C57.637 0.50001 74.1228 16.8119 74.123 36.9443C74.123 57.077 57.6371 73.3896 37.3115 73.3896C16.9859 73.3896 0.5 57.077 0.5 36.9443C0.50021 16.8119 16.986 0.5 37.3115 0.5Z"
              stroke="#0B1B2E"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: "0s" }}
            />
            {/* latitude bands */}
            <path
              d="M62.7072 60.8857C56.3182 67.5198 47.3045 71.6552 37.3116 71.6553C27.3186 71.6553 18.3041 67.5201 11.9152 60.8857H62.7072ZM72.3839 37.4443C72.329 41.2974 71.6416 44.9977 70.4171 48.4482C68.9083 52.7 66.585 56.5727 63.6339 59.8857H10.9884C8.03743 56.5728 5.7149 52.6999 4.20618 48.4482C2.9817 44.9976 2.29334 41.2974 2.2384 37.4443H72.3839ZM63.6349 14.0039C66.5856 17.3167 68.9085 21.1891 70.4171 25.4404C71.6415 28.8909 72.3289 32.5914 72.3839 36.4443H2.2384C2.29339 32.5914 2.98174 28.8909 4.20618 25.4404C5.71478 21.1893 8.03687 17.3166 10.9874 14.0039L63.6349 14.0039ZM37.3116 2.2334C47.3049 2.23345 56.3192 6.36937 62.7081 13.0039L11.9152 13.0039C18.3042 6.36943 27.3185 2.2334 37.3116 2.2334Z"
              stroke="#B6957A"
              strokeOpacity="0.7"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".07s" }}
            />
            {/* two meridian ellipses */}
            <path
              d="M37.3121 2.55078C43.7082 2.55093 49.4348 6.4948 53.5387 12.7383C57.6454 18.986 60.1686 27.5884 60.1686 37.0645C60.1685 46.5403 57.6452 55.142 53.5387 61.3896C49.4348 67.6331 43.7082 71.577 37.3121 71.5771C30.9159 71.5771 25.1895 67.6332 21.0856 61.3896C16.9789 55.142 14.4548 46.5403 14.4547 37.0645C14.4547 27.5884 16.9789 18.986 21.0856 12.7383C25.1895 6.49485 30.916 2.55078 37.3121 2.55078Z"
              stroke="#B6957A"
              strokeOpacity="0.6"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".11s" }}
            />
            <path
              d="M37.3113 2.55078C39.0653 2.55079 40.6525 3.64217 42.0212 5.41895C43.3954 7.2027 44.6117 9.75248 45.6238 12.8584C47.6497 19.0759 48.8943 27.6343 48.8943 37.0645C48.8943 46.4944 47.6496 55.0521 45.6238 61.2695C44.6117 64.3756 43.3954 66.9262 42.0212 68.71C40.6525 70.4866 39.0652 71.5771 37.3113 71.5771C35.5573 71.5771 33.9701 70.4866 32.6013 68.71C31.2271 66.9262 30.0109 64.3756 28.9988 61.2695C26.973 55.0521 25.7283 46.4944 25.7283 37.0645C25.7283 27.6342 26.9729 19.0759 28.9988 12.8584C30.0108 9.75247 31.2272 7.2027 32.6013 5.41895C33.9701 3.64216 35.5572 2.55078 37.3113 2.55078Z"
              stroke="#B6957A"
              strokeOpacity="0.4"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".14s" }}
            />
            {/* the column, built bottom-up from the five parts of the emblem */}
            <path
              d="M22.668 8.80371L52.1426 8.80371C52.3617 8.80368 52.5391 8.62538 52.5391 8.40625V5.09473C52.539 4.87565 52.3616 4.69827 52.1426 4.69824L22.668 4.69824C22.449 4.69824 22.2706 4.87563 22.2705 5.09473V8.40625C22.2705 8.62539 22.4488 8.80371 22.668 8.80371Z"
              fill="#0B1B2E"
              stroke="#E3DBD1"
              strokeWidth="0.2"
              className="intro-rise"
              style={{ animationDelay: ".18s" }}
            />
            <path
              d="M49.89 11.1216V9.33447L24.9203 9.33447V11.1216L49.89 11.1216Z"
              fill="#0B1B2E"
              stroke="#E3DBD1"
              strokeWidth="0.2"
              className="intro-rise"
              style={{ animationDelay: ".2s" }}
            />
            <path
              d="M47.2408 60.4673L47.2408 11.6528H27.5699L27.5699 60.4673H47.2408Z"
              fill="#0B1B2E"
              stroke="#E3DBD1"
              strokeWidth="0.2"
              className="intro-rise"
              style={{ animationDelay: ".22s" }}
            />
            <path
              d="M49.89 63.7788V60.6665H24.9203V63.7788H49.89Z"
              fill="#0B1B2E"
              stroke="#E3DBD1"
              strokeWidth="0.2"
              className="intro-rise"
              style={{ animationDelay: ".24s" }}
            />
            <path
              d="M22.0057 68.7466H52.8046C53.0237 68.7466 53.202 68.5683 53.202 68.3491V64.3755C53.202 64.1563 53.0237 63.979 52.8046 63.979H22.0057C21.7866 63.979 21.6083 64.1563 21.6083 64.3755V68.3491C21.6083 68.5683 21.7867 68.7466 22.0057 68.7466Z"
              fill="#0B1B2E"
              stroke="#E3DBD1"
              strokeWidth="0.2"
              className="intro-rise"
              style={{ animationDelay: ".26s" }}
            />
            {/* three ivory flutes, drawn last on top of the navy body */}
            <path
              d="M31.8096 14.938L31.8096 58.9519"
              stroke="#E3DBD1"
              strokeWidth="1.5"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".28s" }}
            />
            <path
              d="M37.6783 14.938L37.6783 58.9519"
              stroke="#E3DBD1"
              strokeWidth="1.5"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".3s" }}
            />
            <path
              d="M43.546 14.938L43.546 58.9519"
              stroke="#E3DBD1"
              strokeWidth="1.5"
              className="intro-draw"
              pathLength={1}
              style={{ animationDelay: ".32s" }}
            />
          </svg>
        </div>

        <div className="tm-intro__word" aria-label="TERRAMORPH">
          {LETTERS.map((letter, index) => (
            <span
              key={index}
              className="tm-intro__letter"
              aria-hidden="true"
              style={{ animationDelay: `${1.7 + index * 0.045}s` }}
            >
              {letter}
            </span>
          ))}
        </div>

        <div className="tm-intro__tagline">
          <span className="tm-intro__rule" />
          <span className="tm-intro__tagline-text">
            {ar ? "رافعة للخير" : "LEVERAGE FOR GOOD."}
          </span>
          <span className="tm-intro__rule" />
        </div>
      </div>

      <div className="tm-intro__navy" />

      <button
        type="button"
        className="tm-intro__skip"
        data-enabled={skipEnabled && phase === "playing"}
        onClick={(event) => {
          event.stopPropagation()
          skip()
        }}
      >
        {ar ? "تخطّي المقدمة" : "Skip intro"}
      </button>
    </div>
  )
}
