import { useEffect, useRef } from "react"

type Props = {
  paused?: boolean
  className?: string
}

type Node = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  depth: number
}

const BRASS = "196, 168, 104"
const IVORY = "247, 240, 223"

function makeNodes(width: number, height: number): Node[] {
  const area = width * height
  const count = Math.max(22, Math.min(64, Math.round(area / 26_000)))

  return Array.from({ length: count }, (_, index) => {
    const depth = 0.35 + (((index * 37) % 100) / 100) * 0.65
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.16 * depth,
      vy: (Math.random() - 0.5) * 0.16 * depth,
      r: 0.65 + depth * 1.05,
      depth,
    }
  })
}

/**
 * A fine constellation, not a starfield. Nodes drift slowly, link when they
 * come close, and lean toward the pointer. Everything is drawn on one canvas
 * with no per-frame React state; offscreen or hidden documents stop the loop.
 */
export function ParticleConstellation({
  paused = false,
  className = "",
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    /* jsdom has no canvas backend. Skipping here also keeps unit tests free of
       "not implemented" noise; the decorative field is irrelevant to semantics. */
    if (import.meta.env.MODE === "test") return

    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext("2d")
    if (!context) return

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    let reduced = motionQuery.matches
    let width = 1
    let height = 1
    let dpr = 1
    let nodes: Node[] = []
    let frame = 0
    let visible = true
    let pointerX = -9999
    let pointerY = -9999
    let pointerActive = false
    let last = performance.now()

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      width = Math.max(1, rect.width)
      height = Math.max(1, rect.height)
      dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      context.setTransform(dpr, 0, 0, dpr, 0, 0)
      nodes = makeNodes(width, height)
      draw(0, true)
    }

    const draw = (dt: number, still = false) => {
      context.clearRect(0, 0, width, height)

      const linkDistance = Math.min(148, Math.max(96, width * 0.11))

      if (!still && !reduced) {
        for (const node of nodes) {
          if (pointerActive) {
            const dx = pointerX - node.x
            const dy = pointerY - node.y
            const distance = Math.hypot(dx, dy)
            if (distance > 0 && distance < 190) {
              const pull = (1 - distance / 190) * 0.045 * node.depth
              node.vx += (dx / distance) * pull
              node.vy += (dy / distance) * pull
            }
          }

          node.vx *= 0.985
          node.vy *= 0.985
          node.x += node.vx * dt * 0.06
          node.y += node.vy * dt * 0.06

          if (node.x < -20) node.x = width + 20
          if (node.x > width + 20) node.x = -20
          if (node.y < -20) node.y = height + 20
          if (node.y > height + 20) node.y = -20
        }
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]
          const b = nodes[j]
          const distance = Math.hypot(a.x - b.x, a.y - b.y)
          if (distance >= linkDistance) continue

          const alpha =
            (1 - distance / linkDistance) * 0.22 * Math.min(a.depth, b.depth)
          context.beginPath()
          context.moveTo(a.x, a.y)
          context.lineTo(b.x, b.y)
          context.strokeStyle = `rgba(${BRASS}, ${alpha.toFixed(3)})`
          context.lineWidth = 0.55
          context.stroke()
        }
      }

      for (const node of nodes) {
        const tint = node.depth > 0.7 ? IVORY : BRASS
        context.beginPath()
        context.arc(node.x, node.y, node.r * 3.4, 0, Math.PI * 2)
        context.fillStyle = `rgba(${tint}, ${0.035 + node.depth * 0.03})`
        context.fill()

        context.beginPath()
        context.arc(node.x, node.y, node.r, 0, Math.PI * 2)
        context.fillStyle = `rgba(${tint}, ${0.24 + node.depth * 0.5})`
        context.fill()
      }
    }

    const loop = (now: number) => {
      frame = 0
      if (!visible || document.hidden || paused) return
      const dt = Math.min(40, now - last)
      last = now
      draw(dt)
      frame = requestAnimationFrame(loop)
    }

    const start = () => {
      if (frame || paused) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }

    const onPointerMove = (event: PointerEvent) => {
      if (reduced || event.pointerType === "touch") return
      const rect = canvas.getBoundingClientRect()
      pointerX = event.clientX - rect.left
      pointerY = event.clientY - rect.top
      pointerActive =
        pointerX >= -40 &&
        pointerY >= -40 &&
        pointerX <= rect.width + 40 &&
        pointerY <= rect.height + 40
    }

    const onPointerLeave = () => {
      pointerActive = false
    }

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
      } else {
        start()
      }
    }

    const onMotionChange = () => {
      reduced = motionQuery.matches
      cancelAnimationFrame(frame)
      frame = 0
      if (reduced) {
        draw(0, true)
        return
      }
      start()
    }

    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize)
    observer?.observe(canvas)

    let intersection: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== "undefined") {
      intersection = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting)
        if (visible) start()
        else {
          cancelAnimationFrame(frame)
          frame = 0
        }
      })
      intersection.observe(canvas)
    }

    resize()
    if (reduced || paused) draw(0, true)
    else start()

    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("blur", onPointerLeave)
    document.addEventListener("visibilitychange", onVisibility)
    motionQuery.addEventListener?.("change", onMotionChange)

    return () => {
      cancelAnimationFrame(frame)
      frame = 0
      observer?.disconnect()
      intersection?.disconnect()
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("blur", onPointerLeave)
      document.removeEventListener("visibilitychange", onVisibility)
      motionQuery.removeEventListener?.("change", onMotionChange)
    }
  }, [paused])

  return (
    <span className={`morphe-particles ${className}`.trim()} aria-hidden="true">
      <canvas ref={canvasRef} />
    </span>
  )
}
