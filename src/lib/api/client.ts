/**
 * Transport layer for the Terramorph backend.
 *
 * In development, requests go to the same origin and the Vite server proxies
 * `/api` to the backend (see `vite.config.ts`), so the httpOnly session cookie is
 * set and sent without CORS or cross-site complications. Set `VITE_API_URL` to
 * target a different origin (for example, a deployed API).
 */

export class ApiError extends Error {
  status: number
  code?: string
  details?: unknown
  requestId?: string
  retryAfter?: number

  constructor(status: number, message: string, code?: string, details?: unknown, requestId?: string, retryAfter?: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
    this.details = details
    this.requestId = requestId
    this.retryAfter = retryAfter
  }
}

export const BASE = import.meta.env.VITE_API_URL ?? ""

export function setCsrfToken(token?: string | null): void {
  if (typeof document === "undefined") return
  let meta = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')
  if (!token) {
    meta?.remove()
    return
  }
  if (!meta) {
    meta = document.createElement("meta")
    meta.name = "csrf-token"
    document.head.appendChild(meta)
  }
  meta.content = token
}

/** Requests that hang forever make the dashboard feel broken. */
const REQUEST_TIMEOUT_MS = 20_000

/* Uploads are exempt from the short deadline: a large file over a slow uplink
   can legitimately take minutes, and aborting it would lose the whole transfer. */
const UPLOAD_TIMEOUT_MS = 5 * 60_000

/*
 * In-flight GET de-duplication. Two components asking for the same URL at the
 * same moment (for example React StrictMode's double effect, or the shell and a
 * page both loading the same collection) share one network request. Completed
 * requests are removed immediately, so this is de-duplication, not caching.
 */
const inflight = new Map<string, Promise<unknown>>()

/* Read the CSRF token from the page's meta tag. The backend populates
   <meta name="csrf-token" content="..."> when rendering the page; the token is
   sent on every state-changing request as an X-CSRF-Token header. Empty when
   no token is configured (for example before the backend issues one). */
function csrfToken(): string {
  if (typeof document === "undefined") return ""
  const meta = document.querySelector('meta[name="csrf-token"]')
  return meta?.getAttribute("content") ?? ""
}

async function performRequest<T>(
  path: string,
  init: RequestInit,
  query?: Record<string, string | number | undefined>,
  csrfRetried = false,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase()
  let url = `${BASE}${path}`
  if (query) {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined) qs.set(k, String(v))
    }
    const qsStr = qs.toString()
    if (qsStr) url += `?${qsStr}`
  }
  let res: Response

  const isForm = typeof FormData !== "undefined" && init.body instanceof FormData

  try {
    res = await fetch(url, {
      ...init,
      credentials: "include",
      // The browser must set the multipart boundary itself.
      headers: {
        ...(isForm ? {} : { "Content-Type": "application/json" }),
        // CSRF token on state-changing requests only; GETs are read-only and
        // carry the session cookie instead.
        ...(method !== "GET" && method !== "HEAD"
          ? { "X-CSRF-Token": csrfToken() }
          : {}),
        ...(init.headers ?? {}),
      },
      signal:
        init.signal ??
        AbortSignal.timeout(isForm ? UPLOAD_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
    })
  } catch (err) {
    // A timeout and an unreachable host are different problems for the user
    // and for whoever is reading the logs.
    if (err instanceof DOMException && err.name === "TimeoutError") {
      throw new ApiError(0, "The API took too long to respond", "TIMEOUT")
    }
    throw new ApiError(0, "Cannot reach the API", "NETWORK_ERROR")
  }

  if (res.status === 204) return undefined as T

  const text = await res.text()

  let payload: unknown = null

  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!res.ok) {
    const env = (payload ?? {}) as {
      error?: {
        code?: string
        message?: string
        details?: unknown
        requestId?: string
      }
    }

    // Extract Retry-After header for rate limits
    const retryAfterHeader = res.headers.get("Retry-After")
    const retryAfter = retryAfterHeader ? parseInt(retryAfterHeader, 10) : undefined

    // A CSRF rejection happens before the handler runs. Refresh once for a
    // restored session or a login in another tab, then safely retry the action.
    if (!csrfRetried && res.status === 403 &&
        ["CSRF_TOKEN_REQUIRED", "CSRF_TOKEN_INVALID"].includes(env.error?.code ?? "")) {
      const session = await request<{ csrfToken: string }>("/api/v1/csrf-token")
      if (session.csrfToken) {
        setCsrfToken(session.csrfToken)
        return performRequest<T>(path, init, query, true)
      }
    }

    throw new ApiError(
      res.status,
      env.error?.message ?? res.statusText,
      env.error?.code,
      env.error?.details,
      env.error?.requestId,
      retryAfter,
    )
  }

  return payload as T
}

export function request<T>(
  path: string,
  init: RequestInit = {},
  query?: Record<string, string | number | undefined>,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase()

  if (method !== "GET") return performRequest<T>(path, { ...init, method }, query)

  /* The de-duplication key must include the query string: two GETs to the same
     path with different query parameters (for example ?status=DRAFT vs
     ?status=PUBLISHED) must not share one network request, otherwise the second
     caller receives the first caller's response. */
  const qs = query
    ? new URLSearchParams(
        Object.entries(query)
          .filter(([, v]) => v !== undefined)
          .map(([k, v]) => [k, String(v)]),
      ).toString()
    : ""

  const key = `${method} ${path}${qs ? `?${qs}` : ""}`

  const pending = inflight.get(key)

  if (pending) return pending as Promise<T>

  let promise: Promise<T>

  promise = performRequest<T>(path, init, query).finally(() => {
    // Only delete our own entry: a newer request may have replaced it.
    if (inflight.get(key) === promise) inflight.delete(key)
  })

  inflight.set(key, promise)

  return promise
}
