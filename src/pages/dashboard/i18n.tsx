import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

import { getMessage, messageForError } from "@/lib/messages"

export type DashboardLang = "en" | "ar"

/**
 * The dashboard's language layer.
 *
 * Content records are already bilingual (every editor field carries en/ar).
 * This module makes the *workspace itself* bilingual: navigation, headings,
 * actions, statuses and toasts. It deliberately reuses the shared message
 * catalog in `@/lib/messages`, so error copy has one source of truth across the
 * public site and the dashboard.
 */
type DashboardI18n = {
  lang: DashboardLang
  setLang: (lang: DashboardLang) => void
  /** True when the active language is Arabic. */
  ar: boolean
  /** HTML `dir` for the active language. */
  dir: "ltr" | "rtl"
  /** Translate a key from the catalog; interpolates {name} style params. */
  t: (key: string, params?: Record<string, string | number>) => string
  /** Pick an English or Arabic string inline (for dynamic copy). */
  pick: (en: string, ar: string) => string
  /** Localize any thrown API error into a message for a toast. */
  errorMessage: (err: unknown) => string
}

const STORAGE_KEY = "tm_dashboard_lang"

const LangContext = createContext<DashboardI18n | null>(null)

function initialLang(): DashboardLang {
  if (typeof window === "undefined") return "en"
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en"
  } catch {
    return "en"
  }
}

export function DashboardLangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<DashboardLang>(initialLang)

  const setLang = useCallback((next: DashboardLang) => {
    setLangState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* Storage may be blocked in private mode; the in-memory value still works. */
    }
  }, [])

  // Keep the document in sync so portals (dialogs, toasts) inherit direction.
  useEffect(() => {
    if (typeof document === "undefined") return
    document.documentElement.lang = lang
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"
  }, [lang])

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) =>
      getMessage(key, lang, params),
    [lang],
  )

  const ar = lang === "ar"
  const pick = useCallback(
    (en: string, arText: string) => (ar ? arText : en),
    [ar],
  )

  const errorMessage = useCallback(
    (err: unknown) => messageForError(err, lang).message,
    [lang],
  )

  const value = useMemo<DashboardI18n>(
    () => ({
      lang,
      setLang,
      ar,
      dir: ar ? "rtl" : "ltr",
      t,
      pick,
      errorMessage,
    }),
    [lang, setLang, ar, t, pick, errorMessage],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

const englishFallback: DashboardI18n = {
    lang: "en",
    setLang: () => {},
    ar: false,
    dir: "ltr",
    t: (key, params) => getMessage(key, "en", params),
    pick: (en) => en,
    errorMessage: (err) => messageForError(err, "en").message,
}

/** Access the dashboard language. Falls back to English outside the provider. */
export function useDashboardLang(): DashboardI18n {
  return useContext(LangContext) ?? englishFallback
}
