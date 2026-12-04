/** Public Turnstile site key. The corresponding secret must never be exposed to the browser. */
export const TURNSTILE_SITEKEY = import.meta.env.VITE_TURNSTILE_SITEKEY

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: { sitekey: string; action: string; theme: "light" | "dark" | "auto" },
  ) => string
  remove: (widgetId: string) => void
  getResponse: (widgetId: string) => string
  reset: (widgetId: string) => void
}

/** Consume each token once, including failed submissions: siteverify tokens
 * cannot be reused after the server has checked them. */
export function consumeTurnstileToken(container: HTMLDivElement | null, lang = "en"): string | undefined {
  if (!TURNSTILE_SITEKEY) return undefined
  const id = container?.dataset.widgetId
  const token = id ? window.turnstile?.getResponse(id) : undefined
  if (!token) throw new Error(lang === "ar" ? "يرجى إكمال التحقق قبل الإرسال." : "Please complete the verification before submitting.")
  window.turnstile?.reset(id!)
  return token
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

/** Explicit rendering is needed because Vike hydrates the widget container after the document head loads. */
export function mountTurnstileWidget(
  container: HTMLDivElement | null,
): (() => void) | undefined {
  if (!container) return

  let widgetId: string | undefined
  let disposed = false
  const render = () => {
    const api = window.turnstile
    const action = container.dataset.action
    const sitekey = container.dataset.sitekey || TURNSTILE_SITEKEY
    if (disposed || widgetId || !api || !action || !sitekey) return

    widgetId = api.render(container, {
      sitekey,
      action,
      theme: container.dataset.theme === "light" ? "light" : "dark",
    })
    container.dataset.widgetId = widgetId
  }

  const script = document.querySelector<HTMLScriptElement>("script[data-turnstile-api]")
  if (window.turnstile) render()
  else script?.addEventListener("load", render, { once: true })

  return () => {
    disposed = true
    script?.removeEventListener("load", render)
    if (widgetId) window.turnstile?.remove(widgetId)
    delete container.dataset.widgetId
  }
}
