import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

/* Live workspace updates.
 *
 * The socket carries *notifications*, not data. Writes still go through the
 * typed HTTP client, so validation, auth and error handling stay in one place.
 * When the server announces a change, each mounted page re-runs the exact same
 * loader it already uses on first render — no separate "socket state" to keep
 * in sync, and no manual refresh.
 */

export const REALTIME_FEEDS = [
  "content",
  "counts",
  "workflow",
  "activity",
  "assets",
  "settings",
  "submissions",
  "dataRequests",
  "members",
  "session",
  "morphe",
  "terms",
  "marketing",
] as const

export type RealtimeFeed = (typeof REALTIME_FEEDS)[number]

export type RealtimeEvent = {
  id: string
  at: string
  action: string
  feeds: RealtimeFeed[]
  workspaceId?: string
  workspaceSlug?: string
  userId?: string
}

type RealtimeMessage =
  | { type: "hello"; at: string; instance: string; feeds: readonly RealtimeFeed[] }
  | { type: "event"; event: RealtimeEvent }
  | { type: "pong"; at: string }

export type RealtimeStatus = "connecting" | "live" | "reconnecting" | "offline"

export type RealtimeIdentity = {
  workspaceId: string
  workspaceSlug: string
  userId: string
}

type Listener = (event: RealtimeEvent) => void

type RealtimeContextValue = {
  status: RealtimeStatus
  lastEventAt: string | null
  identity: RealtimeIdentity | null
  subscribe: (listener: Listener) => () => void
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null)

const PING_MS = 30_000
const MAX_BACKOFF_MS = 30_000

function socketUrl(): string {
  const base = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "")
  const url = new URL("/api/v1/realtime", base || window.location.origin)
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:"
  return url.toString()
}

function eventMatches(event: RealtimeEvent, identity: RealtimeIdentity): boolean {
  if (event.workspaceId && event.workspaceId !== identity.workspaceId) return false
  if (event.workspaceSlug && event.workspaceSlug !== identity.workspaceSlug) return false
  if (event.userId && event.userId !== identity.userId) return false
  return true
}

export function RealtimeProvider({
  identity,
  children,
}: {
  identity: RealtimeIdentity | null
  children: ReactNode
}) {
  const [status, setStatus] = useState<RealtimeStatus>("connecting")
  const [lastEventAt, setLastEventAt] = useState<string | null>(null)

  const listeners = useRef(new Set<Listener>())
  const socketRef = useRef<WebSocket | null>(null)
  const retryRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pingRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const pongRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const attemptRef = useRef(0)
  const disposedRef = useRef(false)
  const identityRef = useRef(identity)
  identityRef.current = identity

  const identityKey = identity
    ? `${identity.workspaceId}:${identity.workspaceSlug}:${identity.userId}`
    : ""

  const subscribe = useCallback((listener: Listener) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  useEffect(() => {
    if (!identityKey) {
      setStatus("offline")
      return
    }

    disposedRef.current = false

    const clearTimers = () => {
      if (retryRef.current) clearTimeout(retryRef.current)
      if (pingRef.current) clearInterval(pingRef.current)
      if (pongRef.current) clearTimeout(pongRef.current)
      retryRef.current = null
      pingRef.current = null
      pongRef.current = null
    }

    const expectPong = () => {
      if (pongRef.current) clearTimeout(pongRef.current)
      pongRef.current = setTimeout(() => {
        // Two missed heartbeats mean the connection is dead even if the
        // browser never fired a close event (mobile networks do this often).
        socketRef.current?.close()
      }, PING_MS * 2)
    }

    const connect = () => {
      if (disposedRef.current || !identityRef.current) return

      setStatus(attemptRef.current === 0 ? "connecting" : "reconnecting")
      const socket = new WebSocket(socketUrl())
      socketRef.current = socket

      socket.onopen = () => {
        attemptRef.current = 0
        setStatus("live")
        expectPong()
        pingRef.current = setInterval(() => {
          if (socket.readyState !== WebSocket.OPEN) return
          socket.send(JSON.stringify({ type: "ping" }))
          expectPong()
        }, PING_MS)
      }

      socket.onmessage = (message) => {
        if (typeof message.data !== "string") return
        let parsed: RealtimeMessage
        try {
          parsed = JSON.parse(message.data) as RealtimeMessage
        } catch {
          return
        }
        if (parsed.type === "hello") {
          setStatus("live")
          return
        }
        if (parsed.type === "pong") {
          if (pongRef.current) clearTimeout(pongRef.current)
          return
        }
        if (parsed.type !== "event") return

        setLastEventAt(parsed.event.at)
        const current = identityRef.current
        if (!current || !eventMatches(parsed.event, current)) return
        for (const listener of listeners.current) {
          try {
            listener(parsed.event)
          } catch {
            /* One bad listener must not block the others. */
          }
        }
      }

      socket.onerror = () => {
        // onclose always follows; reconnect there so we do not open two sockets.
      }

      socket.onclose = () => {
        if (disposedRef.current || socketRef.current !== socket) return
        clearTimers()
        socketRef.current = null
        setStatus("reconnecting")
        const delay = Math.min(
          1_000 * 2 ** Math.min(attemptRef.current, 5),
          MAX_BACKOFF_MS,
        )
        attemptRef.current += 1
        retryRef.current = setTimeout(connect, delay)
      }
    }

    connect()

    const reconnectNow = () => {
      if (disposedRef.current) return
      clearTimers()
      socketRef.current?.close()
      socketRef.current = null
      attemptRef.current = 0
      retryRef.current = setTimeout(connect, 0)
    }

    const onVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        socketRef.current?.readyState !== WebSocket.OPEN
      ) {
        reconnectNow()
      }
    }
    document.addEventListener("visibilitychange", onVisibility)
    window.addEventListener("online", reconnectNow)

    return () => {
      disposedRef.current = true
      document.removeEventListener("visibilitychange", onVisibility)
      window.removeEventListener("online", reconnectNow)
      clearTimers()
      const socket = socketRef.current
      socketRef.current = null
      socket?.close()
    }
    // identityKey changes only when the signed-in identity actually changes.
  }, [identityKey])

  const value = useMemo(
    () => ({ status, lastEventAt, identity, subscribe }),
    [status, lastEventAt, identity, subscribe],
  )

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>
}

export function useRealtime(): RealtimeContextValue {
  const ctx = useContext(RealtimeContext)
  if (!ctx) throw new Error("useRealtime must be used within RealtimeProvider")
  return ctx
}

/**
 * Register a loader for one or more feeds. The callback is held in a ref so a
 * page can pass an inline `load` without re-subscribing on every render.
 * Bursts of edits are coalesced into a single refetch.
 */
export function useRealtimeEvent(
  feeds: RealtimeFeed[] | "*",
  handler: (event: RealtimeEvent) => void,
  debounceMs = 150,
): void {
  const { subscribe } = useRealtime()
  const handlerRef = useRef(handler)
  handlerRef.current = handler

  const wanted = feeds === "*" ? "*" : [...feeds].sort().join(",")

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null
    let pending: RealtimeEvent | null = null

    const unsubscribe = subscribe((event) => {
      if (wanted !== "*" && !event.feeds.some((feed) => wanted.split(",").includes(feed))) return
      pending = event
      if (debounceMs <= 0) {
        const current = pending
        pending = null
        handlerRef.current(current)
        return
      }
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const current = pending
        pending = null
        if (current) handlerRef.current(current)
      }, debounceMs)
    })

    return () => {
      unsubscribe()
      if (timer) clearTimeout(timer)
    }
  }, [subscribe, wanted, debounceMs])
}

/** A small topbar chip that tells the user whether live updates are on. */
export function RealtimeBadge() {
  const { status } = useRealtime()
  const label =
    status === "live"
      ? "Live"
      : status === "connecting"
        ? "Connecting…"
        : status === "reconnecting"
          ? "Reconnecting…"
          : "Offline"
  const title =
    status === "live"
      ? "Live updates connected — changes appear without refreshing"
      : "Live updates unavailable — retrying automatically"

  return (
    <span
      className={`realtime-badge realtime-badge--${status}`}
      title={title}
      aria-label={`Realtime updates: ${label}`}
    >
      <span className="realtime-badge__dot" aria-hidden="true" />
      {label}
    </span>
  )
}
