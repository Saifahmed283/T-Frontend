import { useEffect, type RefObject } from "react"
import { mountTurnstileWidget, TURNSTILE_SITEKEY } from "@/lib/turnstile"

export function Turnstile({ containerRef, action = "contact", theme = "light" }: {
  containerRef: RefObject<HTMLDivElement | null>
  action?: string
  theme?: "light" | "dark"
}) {
  useEffect(() => mountTurnstileWidget(containerRef.current), [containerRef, action, theme])
  if (!TURNSTILE_SITEKEY) return null
  return <div ref={containerRef} className="mt-5" data-sitekey={TURNSTILE_SITEKEY} data-action={action} data-theme={theme} />
}
