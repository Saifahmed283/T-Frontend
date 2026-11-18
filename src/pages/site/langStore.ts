import { useSyncExternalStore } from "react"

import { loadPagesAr } from "@/content/pages.i18n"
import { loadHubsAr } from "@/content/hubs.i18n"

import type { Lang } from "./types"

/**
 * The site language lives in one module-level store instead of a React context
 * created inside SitePage. Pages such as the legal index call `useLang()` before
 * SitePage renders, so a context returned the default "en" and those pages were
 * permanently English even after switching to Arabic. An external store is
 * readable from anywhere and keeps the SSR snapshot stable ("en").
 */
const STORAGE_KEY = "tm_lang"
let current: Lang = "en"
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot(): Lang {
  return current
}

// Always English on the server so prerendered HTML and the first client render
// match. The saved preference is applied in an effect after hydration.
function getServerSnapshot(): Lang {
  return "en"
}

function readStoredLang(): Lang | null {
  if (typeof window === "undefined") return null
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored === "ar" || stored === "en") return stored
  } catch {
    // Storage may be blocked (private browsing); fall through to the cookie.
  }
  const match = document.cookie.match(/(?:^|;\s*)tm_lang=(ar|en)(?:;|$)/)
  return match ? (match[1] as Lang) : null
}

function persist(lang: Lang): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(STORAGE_KEY, lang)
  } catch {
    // Cookie below is enough on its own when localStorage is unavailable.
  }
  document.cookie = `${STORAGE_KEY}=${lang}; path=/; max-age=31536000; SameSite=Lax`
}

/** Applies a language, waiting for the Arabic copy chunks before flipping so
 *  the switch is a single repaint into translated content, never an English flash. */
async function changeLang(next: Lang): Promise<void> {
  if (next === current) return
  if (next === "ar") {
    // A failed chunk must never deadlock the toggle: switch anyway. Most copy
    // is inline and translated; the lazy overlays simply fall back to English
    // until they load on the next attempt.
    await Promise.all([loadPagesAr(), loadHubsAr()]).catch(() => undefined)
  }
  current = next
  persist(next)
  emit()
}

/** Reads the saved choice after hydration. Kept separate from the initial state
 *  so server and client render the same first paint. Returns the promise so the
 *  caller can avoid overwriting the pre-hydration lang/dir until the saved
 *  language (and its copy chunks) have actually been applied. */
export function restoreLang(): Promise<void> {
  const stored = readStoredLang()
  if (!stored || stored === current) return Promise.resolve()
  return changeLang(stored)
}

const setLangExternal = (next: Lang) => void changeLang(next)

export function useLang(): { lang: Lang; setLang: (lang: Lang) => void } {
  const lang = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  return { lang, setLang: setLangExternal }
}
