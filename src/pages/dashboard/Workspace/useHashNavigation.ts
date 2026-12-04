import { useCallback, useEffect, useState } from "react"

/**
 * Hook that manages hash-based deep links for the dashboard shell.
 *
 * Supports URLs like #/overview, #/cases, #/media. On mount it reads the
 * initial hash, then listens for hashchange so back/forward navigation works
 * without a router library.
 */
export function useHashNavigation(): {
  page: string
  navigate: (id: string) => void
} {
  const [page, setPage] = useState<string>("overview")

  const validPages = useState<Set<string>>(() => {
    const valid = new Set([
      "overview",
      "content",
      "workflow",
      "media",
      "website",
      "submissions",
      "data-requests",
      "users",
      "activity",
      "settings",
    ])
    return valid
  })[0]

  const readHash = useCallback(() => {
    const hash = window.location.hash.slice(1)
    const pageFromHash = hash.split("/")[0] || "overview"
    if (validPages.has(pageFromHash)) {
      setPage(pageFromHash)
    }
  }, [validPages])

  useEffect(() => {
    readHash()
    window.addEventListener("hashchange", readHash)
    return () => window.removeEventListener("hashchange", readHash)
  }, [readHash])

  const navigate = useCallback(
    (id: string) => {
      setPage(id)
      window.location.hash = id
      window.scrollTo({ top: 0, behavior: "smooth" })
    },
    [],
  )

  return { page, navigate }
}