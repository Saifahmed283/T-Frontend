import { useEffect } from "react"
import { api } from "@/lib/api"

/**
 * Client-side CSRF token provider.
 *
 * On mount, fetches the CSRF token from the backend and injects it into a
 * `<meta name="csrf-token">` tag. The api client reads this token for every
 * state-changing request.
 *
 * Runs only in the browser (useEffect with empty deps), so it doesn't affect SSR.
 */
export function CsrfTokenProvider() {
  useEffect(() => {
    let mounted = true

    async function fetchAndInjectCsrfToken() {
      try {
        const res = await fetch("/api/v1/csrf-token", {
          credentials: "include",
        })
        if (!res.ok) return
        const { csrfToken } = await res.json()
        if (!mounted) return
        if (!csrfToken) return

        // Inject or update the meta tag
        let meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
        if (!meta) {
          meta = document.createElement("meta")
          meta.name = "csrf-token"
          document.head.appendChild(meta)
        }
        meta.content = csrfToken
      } catch {
        // Silently ignore: the backend will reject state-changing requests
        // without a valid token, surfacing a clear error to the user.
      }
    }

    fetchAndInjectCsrfToken()

    return () => {
      mounted = false
    }
  }, [])

  return null
}