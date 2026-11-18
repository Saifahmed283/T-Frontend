import {
  useEffect,
  useId,
  useRef,
  useState,
  createElement,
  type ReactNode,
  type MouseEvent,
  type CSSProperties,
} from "react"

const reduced = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches

/* One shared IntersectionObserver per distinct threshold instead of one per
   element. The homepage mounts hundreds of reveals, so a single observer per
   threshold keeps observer count constant and trims main-thread work. */
type SeenCallback = () => void
const observers = new Map<number, IntersectionObserver>()
const seenCallbacks = new WeakMap<Element, SeenCallback>()

function observeOnce(el: Element, threshold: number, cb: SeenCallback) {
  let io = observers.get(threshold)
  if (!io) {
    io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const fn = seenCallbacks.get(entry.target)
          if (!fn) continue
          seenCallbacks.delete(entry.target)
          io!.unobserve(entry.target)
          fn()
        }
      },
      { threshold },
    )
    observers.set(threshold, io)
  }
  seenCallbacks.set(el, cb)
  io.observe(el)
  return () => {
    seenCallbacks.delete(el)
    io?.unobserve(el)
  }
}

export function useInView<T extends Element>(threshold = 0.2, enabled = true) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!enabled || !el) return
    /* Reduced-motion users must still be "seen": consumers gate content and
       counters on `seen`, so bailing out here left CountUp stuck at 0 and
       GoldLine invisible forever for anyone with the preference set. */
    if (reduced()) {
      setSeen(true)
      return
    }
    return observeOnce(el, threshold, () => setSeen(true))
  }, [threshold, enabled])
  return [ref, seen] as const
}

/* Word-by-word rise, masked — after ReactBits SplitText */
export function SplitText({
  text,
  className = "",
  delay = 0,
  immediate = false,
}: {
  text: string
  className?: string
  delay?: number
  immediate?: boolean
}) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.1, !immediate)
  /* `immediate` renders the final state in the prerendered HTML so
     above-the-fold text (the LCP candidate) is painted without waiting for
     hydration + IntersectionObserver. */
  const settle = immediate || seen || reduced()
  /* Arabic is connected script — per-word overflow masks clip glyphs and the
     `&nbsp;` padding breaks joining. Fade the whole line instead. */
  if (/[\u0600-\u06FF]/.test(text)) {
    return (
      <span ref={ref} className={className} role="img" aria-label={text}>
        <span
          className="inline-block transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{
            transform: settle ? "none" : "translateY(16px)",
            opacity: settle ? 1 : 0,
            transitionDelay: `${delay}ms`,
          }}
        >
          {text}
        </span>
      </span>
    )
  }
  return (
    <span ref={ref} className={className} role="img" aria-label={text}>
      {text.split(" ").map((w, i) => (
        <span
          key={i}
          aria-hidden
          className="inline-block overflow-hidden align-bottom pb-[0.08em]"
        >
          <span
            className="inline-block transition-[transform,opacity] duration-[1100ms] ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{
              transform: settle ? "none" : "translateY(105%)",
              opacity: settle ? 1 : 0,
              transitionDelay: `${delay + i * 55}ms`,
              willChange: settle ? "auto" : "transform, opacity",
            }}
          >
            {w}&nbsp;
          </span>
        </span>
      ))}
    </span>
  )
}

export function Reveal({
  as = "div",
  children,
  className = "",
  delay = 0,
  immediate = false,
}: {
  as?: "div" | "li"
  children: ReactNode
  className?: string
  delay?: number
  immediate?: boolean
}) {
  const [ref, seen] = useInView<HTMLElement>(0.12, !immediate)
  const settle = immediate || seen || reduced()
  return createElement(
    as,
    {
      ref,
      className: `transition-[transform,opacity] duration-1000 ease-[cubic-bezier(.2,.8,.2,1)] ${className}`,
      style: {
        transform: settle ? "none" : "translateY(28px)",
        opacity: settle ? 1 : 0,
        transitionDelay: `${delay}ms`,
        willChange: settle ? "auto" : "transform, opacity",
      } as CSSProperties,
    },
    children,
  )
}

export function CountUp({
  to,
  decimals = 0,
  suffix = "",
  prefix = "",
}: {
  to: number
  decimals?: number
  suffix?: string
  prefix?: string
}) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.4)
  /* Start at the true value, not 0: the prerendered HTML (and the first client
     paint) must show the real figure so a slow connection, a failed script or a
     reduced-motion preference never leaves a credibility counter reading "0".
     When motion is allowed the first requestAnimationFrame tick — which runs
     before the browser paints — resets it and eases back up.

     The value is written straight to the DOM node rather than through state:
     setState here re-rendered a React component on every frame for 1.8s, and
     the hero runs four of these at once. */
  const fmt = (n: number) => `${prefix}${n.toFixed(decimals)}${suffix}`
  useEffect(() => {
    const el = ref.current
    if (!seen || !el) return
    if (reduced()) {
      el.textContent = fmt(to)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / 1800)
      el.textContent = fmt(to * (1 - Math.pow(1 - p, 4)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [seen, to, decimals, prefix, suffix])
  return (
    <span ref={ref} className="tabular-nums">
      {fmt(to)}
    </span>
  )
}

/* Cursor-following radial light — after ReactBits SpotlightCard.
   The handler is rAF-throttled and skipped outright for reduced-motion users:
   a raw mousemove does a getBoundingClientRect (layout read) plus two style
   writes, and on a card grid that fires for every pixel the cursor travels. */
export function Spotlight({
  children,
  className = "",
  color = "rgba(196,168,104,0.18)",
}: {
  children: ReactNode
  className?: string
  color?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const move = (e: MouseEvent) => {
    if (reduced() || raf.current) return
    const x = e.clientX
    const y = e.clientY
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.setProperty("--x", `${x - r.left}px`)
      el.style.setProperty("--y", `${y - r.top}px`)
    })
  }
  return (
    <div
      ref={ref}
      onMouseMove={move}
      className={`group relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
        style={
          {
            background: `radial-gradient(420px circle at var(--x) var(--y), ${color}, transparent 60%)`,
          } as CSSProperties
        }
      />
      <div className="relative">{children}</div>
    </div>
  )
}

/* Portrait — a photograph held in black and cream until it is looked at, after
   ReactBits' TiltedCard. Two stacked copies of the same file (one duotone, one
   full colour) crossfade on hover or keyboard focus, so the reveal is a GPU
   opacity change rather than a filter animation the browser cannot interpolate.
   The duotone is a real luminance map (black → cream), not a sepia wash, so
   skin tones and shadows keep their shape. The media area tilts a few degrees
   toward the cursor with a soft cream glare; both write CSS variables from a
   rAF-throttled handler, and reduced-motion users get the colour change only. */
export function Portrait({
  src,
  alt,
  className = "",
}: {
  src: string
  alt: string
  className?: string
}) {
  const filterId = `tm-duotone-${useId().replace(/[:]/g, "")}`
  const tilt = useRef<HTMLDivElement>(null)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const move = (e: MouseEvent) => {
    if (reduced() || raf.current) return
    const x = e.clientX
    const y = e.clientY
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const el = tilt.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const px = (x - r.left) / r.width
      const py = (y - r.top) / r.height
      el.style.setProperty("--tm-rx", `${(0.5 - py) * 7}deg`)
      el.style.setProperty("--tm-ry", `${(px - 0.5) * 7}deg`)
      el.style.setProperty("--tm-gx", `${px * 100}%`)
      el.style.setProperty("--tm-gy", `${py * 100}%`)
      el.style.setProperty("--tm-scale", "1.02")
    })
  }

  const leave = () => {
    const el = tilt.current
    if (!el) return
    el.style.setProperty("--tm-rx", "0deg")
    el.style.setProperty("--tm-ry", "0deg")
    el.style.setProperty("--tm-scale", "1")
  }

  return (
    <div className={`tm-portrait relative overflow-hidden ${className}`}>
      <svg className="pointer-events-none absolute h-0 w-0" aria-hidden focusable="false">
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.055 0.973" />
            <feFuncG type="table" tableValues="0.043 0.953" />
            <feFuncB type="table" tableValues="0.024 0.894" />
          </feComponentTransfer>
        </filter>
      </svg>
      <div
        ref={tilt}
        className="tm-portrait__tilt h-full w-full"
        onMouseMove={move}
        onMouseLeave={leave}
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="tm-portrait__mono absolute inset-0 h-full w-full object-cover"
          style={{ filter: `url(#${filterId})` }}
        />
        <img
          src={src}
          alt=""
          aria-hidden
          loading="lazy"
          decoding="async"
          className="tm-portrait__color absolute inset-0 h-full w-full object-cover"
        />
        <span className="tm-portrait__glare" aria-hidden />
        <span className="tm-portrait__rim" aria-hidden />
      </div>
    </div>
  )
}


export function Magnetic({
  children,
  className = "",
  onClick,
  href,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
  href?: string
}) {
  const ref = useRef<HTMLAnchorElement>(null)
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), [])
  const move = (e: MouseEvent) => {
    if (reduced() || raf.current) return
    const x = e.clientX
    const y = e.clientY
    raf.current = requestAnimationFrame(() => {
      raf.current = 0
      const el = ref.current
      if (!el) return
      const r = el.getBoundingClientRect()
      el.style.transform = `translate(${(x - r.left - r.width / 2) * 0.25}px, ${(y - r.top - r.height / 2) * 0.35}px)`
    })
  }
  const leave = () => {
    ref.current!.style.transform = ""
  }
  return (
    <a
      ref={ref}
      href={href}
      onClick={onClick}
      onMouseMove={move}
      onMouseLeave={leave}
      className={`inline-flex items-center gap-3 transition-transform duration-300 ease-out cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold ${className}`}
    >
      {children}
    </a>
  )
}

export function GoldLine({ className = "" }: { className?: string }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.5)
  return (
    <div
      ref={ref}
      className={`gold-rule origin-left transition-transform duration-[1600ms] ease-[cubic-bezier(.6,0,.2,1)] ${className}`}
      style={{ transform: seen ? "scaleX(1)" : "scaleX(0)" }}
    />
  )
}

/* Scrambles characters before settling — used for eyebrows */
export function Decrypt({
  text,
  className = "",
}: {
  text: string
  className?: string
}) {
  const [ref, seen] = useInView<HTMLSpanElement>(0.6)
  /* Scrambles straight into the DOM node: going through setState re-rendered
     the component 33×/s for the length of the effect. */
  useEffect(() => {
    const el = ref.current
    if (!seen || !el || reduced()) return
    const chars = "ΣΔΛΞΠΦΨΩ01·/—"
    let f = 0
    const id = setInterval(() => {
      f++
      el.textContent = text
        .split("")
        .map((c, i) =>
          c === " " || i < f / 1.5
            ? c
            : chars[Math.floor(Math.random() * chars.length)],
        )
        .join("")
      if (f / 1.5 > text.length) clearInterval(id)
    }, 30)
    return () => clearInterval(id)
  }, [seen, text])
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  )
}

/* Topographic contour field — terra being reshaped */
export function Contours({
  className = "",
  stroke = "#C4A868",
  opacity = 0.18,
}: {
  className?: string
  stroke?: string
  opacity?: number
}) {
  const paths = Array.from({ length: 22 }, (_, i) => {
    const r = 40 + i * 34
    const wob = 18 + i * 1.4
    return `M ${600 - r} 400 C ${600 - r} ${400 - r - wob}, ${600 + r + wob} ${400 - r}, ${600 + r} 400 S ${600 - r - wob} ${400 + r + wob}, ${600 - r} 400 Z`
  })
  return (
    <svg
      className={`pointer-events-none ${className}`}
      viewBox="0 0 1200 800"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <g
        className="contour-bg"
        fill="none"
        stroke={stroke}
        strokeWidth="0.8"
        opacity={opacity}
      >
        {paths.map((d, i) => (
          <path key={i} d={d} transform={`rotate(${i * 7} 600 400)`} />
        ))}
      </g>
    </svg>
  )
}

/* The master column-and-globe roundel — the exact paths from public/emblem.svg
   (same geometry as the reversed public/logo.svg). This used to be a hand-drawn
   lookalike with four flutes and invented globe lines; the Brand Manual requires
   the master artwork, so every call site now renders the real mark. `tone="ivory"`
   mirrors logo.svg: cream body with gold detail on dark grounds. */
const EMBLEM_PATHS = {
  roundel:
    "M37.3115 0.5C57.637 0.50001 74.1228 16.8119 74.123 36.9443C74.123 57.077 57.6371 73.3896 37.3115 73.3896C16.9859 73.3896 0.5 57.077 0.5 36.9443C0.50021 16.8119 16.986 0.5 37.3115 0.5Z",
  latitudes:
    "M62.7072 60.8857C56.3182 67.5198 47.3045 71.6552 37.3116 71.6553C27.3186 71.6553 18.3041 67.5201 11.9152 60.8857H62.7072ZM72.3839 37.4443C72.329 41.2974 71.6416 44.9977 70.4171 48.4482C68.9083 52.7 66.585 56.5727 63.6339 59.8857H10.9884C8.03743 56.5728 5.7149 52.6999 4.20618 48.4482C2.9817 44.9976 2.29334 41.2974 2.2384 37.4443H72.3839ZM63.6349 14.0039C66.5856 17.3167 68.9085 21.1891 70.4171 25.4404C71.6415 28.8909 72.3289 32.5914 72.3839 36.4443H2.2384C2.29339 32.5914 2.98174 28.8909 4.20618 25.4404C5.71478 21.1893 8.03687 17.3166 10.9874 14.0039L63.6349 14.0039ZM37.3116 2.2334C47.3049 2.23345 56.3192 6.36937 62.7081 13.0039L11.9152 13.0039C18.3042 6.36943 27.3185 2.2334 37.3116 2.2334Z",
  meridianWide:
    "M37.3121 2.55078C43.7082 2.55093 49.4348 6.4948 53.5387 12.7383C57.6454 18.986 60.1686 27.5884 60.1686 37.0645C60.1685 46.5403 57.6452 55.142 53.5387 61.3896C49.4348 67.6331 43.7082 71.577 37.3121 71.5771C30.9159 71.5771 25.1895 67.6332 21.0856 61.3896C16.9789 55.142 14.4548 46.5403 14.4547 37.0645C14.4547 27.5884 16.9789 18.986 21.0856 12.7383C25.1895 6.49485 30.916 2.55078 37.3121 2.55078Z",
  meridianNarrow:
    "M37.3113 2.55078C39.0653 2.55079 40.6525 3.64217 42.0212 5.41895C43.3954 7.2027 44.6117 9.75248 45.6238 12.8584C47.6497 19.0759 48.8943 27.6343 48.8943 37.0645C48.8943 46.4944 47.6496 55.0521 45.6238 61.2695C44.6117 64.3756 43.3954 66.9262 42.0212 68.71C40.6525 70.4866 39.0652 71.5771 37.3113 71.5771C35.5573 71.5771 33.9701 70.4866 32.6013 68.71C31.2271 66.9262 30.0109 64.3756 28.9988 61.2695C26.973 55.0521 25.7283 46.4944 25.7283 37.0645C25.7283 27.6342 26.9729 19.0759 28.9988 12.8584C30.0108 9.75247 31.2272 7.2027 32.6013 5.41895C33.9701 3.64216 35.5572 2.55078 37.3113 2.55078Z",
  column: [
    "M22.668 8.80371L52.1426 8.80371C52.3617 8.80368 52.5391 8.62538 52.5391 8.40625V5.09473C52.539 4.87565 52.3616 4.69827 52.1426 4.69824L22.668 4.69824C22.449 4.69824 22.2706 4.87563 22.2705 5.09473V8.40625C22.2705 8.62539 22.4488 8.80371 22.668 8.80371Z",
    "M49.89 11.1216V9.33447L24.9203 9.33447V11.1216L49.89 11.1216Z",
    "M47.2408 60.4673L47.2408 11.6528H27.5699L27.5699 60.4673H47.2408Z",
    "M49.89 63.7788V60.6665H24.9203V63.7788H49.89Z",
    "M22.0057 68.7466H52.8046C53.0237 68.7466 53.202 68.5683 53.202 68.3491V64.3755C53.202 64.1563 53.0237 63.979 52.8046 63.979H22.0057C21.7866 63.979 21.6083 64.1563 21.6083 64.3755V68.3491C21.6083 68.5683 21.7867 68.7466 22.0057 68.7466Z",
  ],
  flutes: [
    "M31.8096 14.938L31.8096 58.9519",
    "M37.6783 14.938L37.6783 58.9519",
    "M43.546 14.938L43.546 58.9519",
  ],
} as const

export function Emblem({
  className = "",
  tone = "navy",
}: {
  className?: string
  tone?: "navy" | "ivory"
}) {
  const body = tone === "navy" ? "#0B1B2E" : "#FFFFFF"
  const detail = tone === "navy" ? "#E3DBD1" : "#C7AE7F"
  return (
    <svg viewBox="0 0 75 74" fill="none" className={className} aria-hidden>
      <path d={EMBLEM_PATHS.roundel} stroke={body} />
      <path d={EMBLEM_PATHS.latitudes} stroke={body} />
      <path d={EMBLEM_PATHS.meridianWide} stroke={body} />
      <path d={EMBLEM_PATHS.meridianNarrow} stroke={body} />
      {EMBLEM_PATHS.column.map((d, i) => (
        <path key={i} d={d} fill={body} stroke={detail} strokeWidth="0.2" />
      ))}
      {EMBLEM_PATHS.flutes.map((d, i) => (
        <path key={i} d={d} stroke={detail} strokeWidth="1.5" />
      ))}
    </svg>
  )
}

export function Logo({
  tone = "navy",
  className = "",
  wordmark = "sm",
}: {
  tone?: "navy" | "ivory"
  className?: string
  /** "sm" hides the wordmark on phones (footer, 404); "always" keeps it visible. */
  wordmark?: "sm" | "always"
}) {
  const always = wordmark === "always"
  return (
    <span className={`inline-flex items-center gap-2 sm:gap-3 ${className}`}>
      {tone === "ivory" ? (
        <img src="/logo.svg" alt="" aria-hidden className="h-9 w-9 shrink-0" />
      ) : (
        <Emblem className="h-9 w-9 shrink-0" tone={tone} />
      )}
      {/* The wordmark is visually hidden below `sm` so the header reflows at
          320px (WCAG 1.4.10) but still names the logo link for screen readers;
          the emblem alone stays as the brand mark. The header opts into
          `wordmark="always"` and uses a tighter mobile size that still fits. */}
      <span
        className={
          always
            ? "block min-w-0 leading-none"
            : "sr-only leading-none sm:not-sr-only sm:block"
        }
      >
        <span
          className={`block whitespace-nowrap font-display font-semibold ${
            always
              ? "text-lg tracking-[0.12em] sm:text-xl sm:tracking-cta"
              : "text-xl tracking-cta"
          } ${tone === "navy" ? "text-navy" : "text-ivory"}`}
        >
          TERRAMORPH
        </span>
        {/* The header opts into `wordmark="always"`, so the tagline has to fit
            the ~150px column left beside the controls at 320px. Tighter tracking
            below `sm` keeps it on one line without truncating the phrase. */}
        <span
          className={`mt-1 block text-micro font-medium ${
            always ? "tracking-[0.14em] sm:tracking-[0.42em]" : "tracking-[0.42em]"
          } ${tone === "navy" ? "text-gold-strong" : "text-gold-light"}`}
        >
          LEVERAGE FOR GOOD.
        </span>
      </span>
    </span>
  )
}
