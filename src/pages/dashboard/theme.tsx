import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"

/* Dashboard theme. Applied as data-theme on the .tm-workspace root so every
   workspace-local token follows it. The public site is untouched. The choice
   is persisted, and falls back to the OS preference on a first visit. */

export type DashboardTheme = "light" | "dark"

const STORAGE_KEY = "tm_dashboard_theme"

type ThemeContextValue = {
  theme: DashboardTheme
  setTheme: (theme: DashboardTheme) => void
  toggleTheme: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readInitialTheme(): DashboardTheme {
  if (typeof window === "undefined") return "light"
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved === "light" || saved === "dark") return saved
  } catch {
    /* storage unavailable — fall through to system preference */
  }
  if (typeof window.matchMedia === "function") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
  }
  return "light"
}

export function DashboardThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<DashboardTheme>(readInitialTheme)

  const setTheme = useCallback((next: DashboardTheme) => {
    setThemeState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* storage unavailable — the in-memory choice still applies */
    }
  }, [])

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "dark" ? "light" : "dark"
      try {
        window.localStorage.setItem(STORAGE_KEY, next)
      } catch {
        /* noop */
      }
      return next
    })
  }, [])

  /* Keep the document colour-scheme in sync so native controls, scrollbars and
     the browser UI match the workspace theme. */
  useEffect(() => {
    const root = document.documentElement
    root.dataset.tmDashboardTheme = theme
    root.style.colorScheme = theme
    return () => {
      delete root.dataset.tmDashboardTheme
      root.style.colorScheme = ""
    }
  }, [theme])

  const value = useMemo(
    () => ({ theme, setTheme, toggleTheme }),
    [theme, setTheme, toggleTheme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useDashboardTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx)
    throw new Error("useDashboardTheme must be used within DashboardThemeProvider")
  return ctx
}
