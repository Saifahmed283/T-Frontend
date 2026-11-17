import { act, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  RealtimeBadge,
  RealtimeProvider,
  useRealtimeEvent,
  type RealtimeEvent,
  type RealtimeIdentity,
} from "./realtime"

/* The provider talks to the browser's native WebSocket. A tiny fake lets these
   tests drive the exact frames the backend sends (hello / event / pong / close)
   without a server, and proves that subscriptions, filtering and reconnects work. */

class MockWebSocket {
  static readonly OPEN = 1
  static instances: MockWebSocket[] = []

  readonly url: string
  readyState = 1
  sent: string[] = []

  onopen: (() => void) | null = null
  onmessage: ((message: { data: string }) => void) | null = null
  onerror: (() => void) | null = null
  onclose: (() => void) | null = null

  constructor(url: string) {
    this.url = url
    MockWebSocket.instances.push(this)
  }

  send(data: string) {
    this.sent.push(data)
  }

  close() {
    this.readyState = 3
    this.onclose?.()
  }

  // Test helpers — not part of the WebSocket API.
  open() {
    this.readyState = 1
    this.onopen?.()
  }

  emit(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

const identity: RealtimeIdentity = {
  workspaceId: "w1",
  workspaceSlug: "terramorph",
  userId: "u1",
}

function event(overrides: Partial<RealtimeEvent> = {}): RealtimeEvent {
  return {
    id: `e-${Math.random()}`,
    at: new Date().toISOString(),
    action: "content.update",
    feeds: ["content"],
    workspaceId: identity.workspaceId,
    workspaceSlug: identity.workspaceSlug,
    userId: identity.userId,
    ...overrides,
  }
}

function Probe({
  feeds = ["content"],
  handler = () => {},
  debounceMs = 0,
}: {
  feeds?: Parameters<typeof useRealtimeEvent>[0]
  handler?: (event: RealtimeEvent) => void
  debounceMs?: number
}) {
  useRealtimeEvent(feeds, handler, debounceMs)
  return <RealtimeBadge />
}

function latestSocket() {
  return MockWebSocket.instances[MockWebSocket.instances.length - 1]
}

beforeEach(() => {
  MockWebSocket.instances = []
  vi.stubGlobal("WebSocket", MockWebSocket)
})

afterEach(() => {
  vi.useRealTimers()
})

describe("RealtimeProvider", () => {
  it("stays offline and opens no socket without a signed-in identity", () => {
    render(
      <RealtimeProvider identity={null}>
        <RealtimeBadge />
      </RealtimeProvider>,
    )

    expect(MockWebSocket.instances).toHaveLength(0)
    expect(screen.getByLabelText(/Realtime updates: Offline/i)).toBeInTheDocument()
  })

  it("connects to the same-origin endpoint and shows Live after the handshake", () => {
    render(
      <RealtimeProvider identity={identity}>
        <RealtimeBadge />
      </RealtimeProvider>,
    )

    expect(MockWebSocket.instances).toHaveLength(1)
    expect(latestSocket().url).toMatch(/^ws:\/\/.*\/api\/v1\/realtime$/)
    expect(screen.getByLabelText(/Realtime updates: Connecting/i)).toBeInTheDocument()

    act(() => latestSocket().open())
    expect(screen.getByLabelText(/Realtime updates: Live/i)).toBeInTheDocument()

    act(() =>
      latestSocket().emit({
        type: "hello",
        at: new Date().toISOString(),
        instance: "server-1",
        feeds: ["content"],
      }),
    )
    expect(screen.getByLabelText(/Realtime updates: Live/i)).toBeInTheDocument()
  })

  it("only delivers events whose feeds and identity match", () => {
    const handler = vi.fn()

    render(
      <RealtimeProvider identity={identity}>
        <Probe feeds={["assets"]} handler={handler} />
      </RealtimeProvider>,
    )
    act(() => latestSocket().open())

    act(() => latestSocket().emit({ type: "event", event: event({ feeds: ["content"] }) }))
    expect(handler).not.toHaveBeenCalled()

    act(() =>
      latestSocket().emit({
        type: "event",
        event: event({ feeds: ["assets"], workspaceId: "another-workspace" }),
      }),
    )
    expect(handler).not.toHaveBeenCalled()

    act(() =>
      latestSocket().emit({
        type: "event",
        event: event({ feeds: ["assets"], userId: "someone-else" }),
      }),
    )
    expect(handler).not.toHaveBeenCalled()

    const wanted = event({ feeds: ["assets"], action: "asset.update" })
    act(() => latestSocket().emit({ type: "event", event: wanted }))

    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(wanted)
  })

  it("reconnects automatically after a socket closes", () => {
    vi.useFakeTimers()

    render(
      <RealtimeProvider identity={identity}>
        <RealtimeBadge />
      </RealtimeProvider>,
    )
    const first = latestSocket()
    act(() => first.open())

    act(() => first.close())
    expect(screen.getByLabelText(/Realtime updates: Reconnecting/i)).toBeInTheDocument()

    // First retry uses the 1 s base delay (1_000 * 2^0).
    act(() => vi.advanceTimersByTime(1_000))
    expect(MockWebSocket.instances).toHaveLength(2)

    act(() => latestSocket().open())
    expect(screen.getByLabelText(/Realtime updates: Live/i)).toBeInTheDocument()
  })

  it("coalesces a burst of matching events into one refetch", () => {
    vi.useFakeTimers()
    const handler = vi.fn()

    render(
      <RealtimeProvider identity={identity}>
        <Probe feeds={["content", "counts"]} handler={handler} debounceMs={200} />
      </RealtimeProvider>,
    )
    act(() => latestSocket().open())

    const first = event({ action: "content.create", feeds: ["content"] })
    const last = event({ action: "content.transition", feeds: ["counts"] })
    act(() => latestSocket().emit({ type: "event", event: first }))
    act(() => latestSocket().emit({ type: "event", event: event({ action: "content.update" }) }))
    act(() => latestSocket().emit({ type: "event", event: last }))

    expect(handler).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(200))

    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler).toHaveBeenCalledWith(last)
  })

  it("stops notifying a subscriber after it unmounts", () => {
    const handler = vi.fn()

    const { unmount } = render(
      <RealtimeProvider identity={identity}>
        <Probe handler={handler} />
      </RealtimeProvider>,
    )
    act(() => latestSocket().open())
    const socket = latestSocket()

    unmount()
    act(() => socket.emit({ type: "event", event: event() }))

    expect(handler).not.toHaveBeenCalled()
  })
})
