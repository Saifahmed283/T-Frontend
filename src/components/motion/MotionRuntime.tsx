import { useEffect, type ReactNode } from "react"

import Lenis from "lenis"
import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"

gsap.registerPlugin(ScrollTrigger)

const reduceMotionQuery = "(prefers-reduced-motion: reduce)"

export function MotionRuntime({ children }: { children: ReactNode }) {
  useEffect(() => {
    const media = window.matchMedia(reduceMotionQuery)
    let lenis: Lenis | null = null
    let removeTicker: (() => void) | null = null

    const stop = () => {
      removeTicker?.()
      removeTicker = null
      lenis?.destroy()
      lenis = null
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
    }

    const start = () => {
      stop()
      if (media.matches) return

      lenis = new Lenis({
        autoRaf: false,
        lerp: 0.14,
        syncTouch: false,
        anchors: true,
      })
      lenis.on("scroll", ScrollTrigger.update)

      const tick = (time: number) => lenis?.raf(time * 1000)
      gsap.ticker.add(tick)
      gsap.ticker.lagSmoothing(0)
      removeTicker = () => gsap.ticker.remove(tick)
    }

    const refresh = () => {
      lenis?.scrollTo(0, { immediate: true })
      ScrollTrigger.refresh()
    }

    const onVisibility = () => {
      if (document.hidden) lenis?.stop()
      else lenis?.start()
    }

    start()
    media.addEventListener("change", start)
    window.addEventListener("popstate", refresh)
    document.addEventListener("visibilitychange", onVisibility)
    void document.fonts?.ready.then(() => ScrollTrigger.refresh())

    return () => {
      media.removeEventListener("change", start)
      window.removeEventListener("popstate", refresh)
      document.removeEventListener("visibilitychange", onVisibility)
      stop()
    }
  }, [])

  return <>{children}</>
}
