import { useEffect, useRef } from "react"

export type MorpheCharacterState = "idle" | "listening" | "thinking" | "speaking" | "guiding" | "happy" | "sad" | "exhausted" | "bored" | "angry" | "surprised" | "paused"

type Props = {
  state?: MorpheCharacterState
  compact?: boolean
  interactive?: boolean
  paused?: boolean
  className?: string
}

type MotionValues = {
  x: number
  y: number
  proximity: number
}

export function MorpheCharacter({
  state = "idle",
  compact = false,
  interactive = false,
  paused = false,
  className = "",
}: Props) {
  const rootRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    if (!interactive || compact || paused) return
    const root = rootRef.current
    if (!root) return

    if (typeof window.matchMedia !== "function") return

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    if (reducedMotion) return

    const target: MotionValues = { x: 0, y: 0, proximity: 0 }
    const current: MotionValues = { ...target }
    let frame = 0
    let engagedTimer = 0

    const render = () => {
      frame = 0
      const spring = 0.095
      current.x += (target.x - current.x) * spring
      current.y += (target.y - current.y) * spring
      current.proximity += (target.proximity - current.proximity) * 0.08

      root.style.setProperty("--morphe-gaze-x", `${current.x * 8}px`)
      root.style.setProperty("--morphe-gaze-y", `${current.y * 4.5}px`)
      root.style.setProperty("--morphe-turn", `${current.x * 4.2}deg`)
      root.style.setProperty("--morphe-parallax-x", `${current.x * 3.5}px`)
      root.style.setProperty("--morphe-parallax-y", `${current.y * 2.5}px`)
      root.style.setProperty(
        "--morphe-depth",
        `${1 + current.proximity * 0.018}`,
      )
      root.style.setProperty("--morphe-proximity", `${current.proximity}`)

      const settled =
        Math.abs(target.x - current.x) < 0.002 &&
        Math.abs(target.y - current.y) < 0.002 &&
        Math.abs(target.proximity - current.proximity) < 0.002
      if (!settled) scheduleFrame()
    }

    const scheduleFrame = () => {
      if (frame) return
      frame = window.requestAnimationFrame(render)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const rect = root.getBoundingClientRect()
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height * 0.48
      const dx = event.clientX - centerX
      const dy = event.clientY - centerY
      const distance = Math.hypot(dx, dy)
      const influence = Math.max(
        0,
        1 - distance / Math.max(rect.width * 2.8, 280),
      )
      target.x =
        Math.max(-1, Math.min(1, dx / Math.max(rect.width * 1.25, 1))) *
        influence
      target.y =
        Math.max(-1, Math.min(1, dy / Math.max(rect.height * 1.5, 1))) *
        influence
      target.proximity = influence
      scheduleFrame()
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !root.contains(event.target))
        return
      root.dataset.engaged = "true"
      window.clearTimeout(engagedTimer)
      engagedTimer = window.setTimeout(() => {
        delete root.dataset.engaged
      }, 520)
    }

    const resetGaze = () => {
      target.x = 0
      target.y = 0
      target.proximity = 0
      scheduleFrame()
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    window.addEventListener("blur", resetGaze)
    document.addEventListener("visibilitychange", resetGaze)

    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.clearTimeout(engagedTimer)
      delete root.dataset.engaged
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerdown", onPointerDown)
      window.removeEventListener("blur", resetGaze)
      document.removeEventListener("visibilitychange", resetGaze)
      root.style.setProperty("--morphe-gaze-x", "0px")
      root.style.setProperty("--morphe-gaze-y", "0px")
      root.style.setProperty("--morphe-turn", "0deg")
      root.style.setProperty("--morphe-parallax-x", "0px")
      root.style.setProperty("--morphe-parallax-y", "0px")
      root.style.setProperty("--morphe-depth", "1")
      root.style.setProperty("--morphe-proximity", "0")
    }
  }, [compact, interactive, paused])

  return (
    <span
      ref={rootRef}
      className={`morphe-character ${className}`.trim()}
      data-state={state}
      data-compact={compact || undefined}
      data-paused={paused || undefined}
      aria-hidden="true"
    >
      <svg viewBox="0 0 360 340" role="presentation">
        <ellipse
          className="morphe-character__ground"
          cx="180"
          cy="310"
          rx="78"
          ry="11"
          fill="#03111c"
          opacity="0.18"
        />

        <g className="morphe-character__float">
          <g className="morphe-character__presence">
            <ellipse
              className="morphe-character__aura"
              cx="180"
              cy="166"
              rx="139"
              ry="116"
              fill="none"
              stroke="#c8aa6d"
              strokeWidth="1.2"
              opacity="0.18"
            />

            <g className="morphe-character__orbit">
              <ellipse
                cx="180"
                cy="166"
                rx="153"
                ry="128"
                fill="none"
                stroke="#c8aa6d"
                strokeWidth="0.8"
                strokeDasharray="1 9"
                opacity="0.35"
              />
              <circle
                className="morphe-character__orbit-dot"
                cx="180"
                cy="38"
                r="3.2"
                fill="#ecd39b"
              />
            </g>

            <g className="morphe-character__arm morphe-character__arm--left">
              <path
                d="M30 137 C43 119 62 113 78 124 C90 132 94 148 86 163 L66 199 C57 215 38 218 26 205 C17 195 17 181 24 168 Z"
                fill="#eee7da"
                stroke="#c8aa6d"
                strokeWidth="2.8"
              />
            </g>

            <g className="morphe-character__arm morphe-character__arm--right">
              <path
                d="M330 137 C317 119 298 113 282 124 C270 132 266 148 274 163 L294 199 C303 215 322 218 334 205 C343 195 343 181 336 168 Z"
                fill="#eee7da"
                stroke="#c8aa6d"
                strokeWidth="2.8"
              />
            </g>

            <g className="morphe-character__body">
              <path
                className="morphe-character__shell"
                d="M104 49 C125 27 151 21 181 21 C211 21 239 29 257 52 C275 75 285 114 283 166 C281 222 257 263 218 280 C194 291 161 291 136 281 C94 265 71 225 72 169 C73 115 84 71 104 49 Z"
                fill="#eee7da"
                stroke="#c8aa6d"
                strokeWidth="3.4"
              />
              <path
                d="M181 22 V44"
                stroke="#c8aa6d"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <circle cx="181" cy="23" r="5" fill="#e8c46a" />

              <path
                className="morphe-character__visor"
                d="M108 78 C126 60 151 54 181 54 C214 54 239 62 255 82 C269 99 273 128 270 163 C267 202 250 227 221 239 C197 249 164 250 138 241 C107 230 90 206 88 169 C86 129 92 96 108 78 Z"
                fill="#0b1e31"
                stroke="#071625"
                strokeWidth="5.4"
              />

              <g className="morphe-character__expression">
                <g
                  className="morphe-character__eyes"
                  fill="none"
                  stroke="#f6dd98"
                  strokeWidth="8.5"
                  strokeLinecap="round"
                >
                  <path
                    className="morphe-character__eye morphe-character__eye--left"
                    d="M125 139 C137 132 149 132 160 139"
                  />
                  <path
                    className="morphe-character__eye morphe-character__eye--right"
                    d="M202 139 C214 132 226 132 237 139"
                  />
                </g>
                <g className="morphe-character__voice" fill="#e8c46a">
                  <rect x="170" y="184" width="5" height="15" rx="2.5" />
                  <rect x="179" y="179" width="5" height="25" rx="2.5" />
                  <rect x="188" y="184" width="5" height="15" rx="2.5" />
                </g>
              </g>

              <path
                className="morphe-character__intelligence-arc"
                d="M142 218 C165 229 195 230 220 216"
                fill="none"
                stroke="#c8aa6d"
                strokeWidth="1.5"
                opacity="0.56"
              />
              <circle
                className="morphe-character__signal"
                cx="251"
                cy="205"
                r="4.5"
                fill="#ecd39b"
              />
            </g>
          </g>
        </g>
      </svg>
    </span>
  )
}
