import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { MorpheSiteGuide } from "./MorpheSiteGuide"

const gsapMocks = vi.hoisted(() => ({
  getProperty: vi.fn(() => 0),
  to: vi.fn((_target: unknown, options: { onComplete?: () => void }) => {
    options.onComplete?.()
    return undefined
  }),
  set: vi.fn(),
  killTweensOf: vi.fn(),
}))

vi.mock("gsap", () => ({
  default: gsapMocks,
}))

vi.mock("gsap/ScrollTrigger", () => ({
  ScrollTrigger: {
    create: vi.fn(() => ({ kill: vi.fn() })),
  },
}))

describe("MorpheSiteGuide", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  beforeEach(() => {
    gsapMocks.set.mockClear()
    gsapMocks.to.mockClear()
    gsapMocks.killTweensOf.mockClear()
    localStorage.clear()
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
    vi.stubGlobal("cancelAnimationFrame", vi.fn())
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })

  it("opens a role brief and carries its context into the workspace", async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()

    render(
      <>
        <section id="for">Who TerraMorph serves</section>
        <MorpheSiteGuide lang="en" onOpen={onOpen} />
      </>,
    )

    const trigger = await screen.findByRole("button", {
      name: /Morphe briefing: Who TerraMorph serves/i,
    })
    expect(trigger.querySelector(".morphe-character svg")).toBeInTheDocument()
    expect(trigger.querySelector("canvas")).not.toBeInTheDocument()
    await user.click(trigger)

    expect(
      screen.getByRole("heading", { name: "Who TerraMorph serves" }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Ask Morphe about this" }),
    )

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith(
        "Help me find the TerraMorph pathway that best matches my role.",
      )
    })
  })

  it("appears instantly in the lower-right corner instead of crossing the hero", () => {
    const { container } = render(
      <>
        <section id="for">Who TerraMorph serves</section>
        <MorpheSiteGuide lang="en" onOpen={vi.fn()} />
      </>,
    )
    const guide = container.querySelector(".morphe-roaming-guide")

    expect(gsapMocks.to).not.toHaveBeenCalled()
    expect(gsapMocks.set).toHaveBeenCalledWith(
      guide,
      expect.objectContaining({
        x: window.innerWidth - 154 - 24,
        y: window.innerHeight - 200 - 28,
        autoAlpha: 1,
      }),
    )
  })

  it("keeps the tutorial optional and opens it from the Morphe briefing", async () => {
    const user = userEvent.setup()
    render(
      <>
        <section id="for">Who TerraMorph serves</section>
        <MorpheSiteGuide lang="en" onOpen={vi.fn()} />
      </>,
    )

    expect(
      screen.queryByRole("heading", { name: "I move with the page" }),
    ).not.toBeInTheDocument()
    await user.click(
      await screen.findByRole("button", {
        name: /Morphe briefing: Who TerraMorph serves/i,
      }),
    )
    await user.click(screen.getByRole("button", { name: "How to use Morphe" }))
    expect(
      screen.getByRole("heading", { name: "I move with the page" }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Skip tutorial" }))

    expect(
      screen.queryByRole("heading", { name: "I move with the page" }),
    ).not.toBeInTheDocument()
  })

  it("vanishes off-screen and reappears immediately on user activity", async () => {
    vi.useFakeTimers()
    const { container } = render(
      <>
        <section id="for">Who TerraMorph serves</section>
        <MorpheSiteGuide lang="en" onOpen={vi.fn()} />
      </>,
    )
    const guide = container.querySelector(".morphe-roaming-guide")
    expect(guide).not.toBeNull()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12000)
    })
    expect(guide).toHaveAttribute("data-vanished", "true")

    act(() => {
      fireEvent.pointerDown(document.body)
    })
    expect(guide).not.toHaveAttribute("data-vanished")
    expect(gsapMocks.set).toHaveBeenCalledWith(
      guide,
      expect.objectContaining({ autoAlpha: 1, scale: 1, rotation: 0 }),
    )
  })

  it("automatically flies back after the brief vanish interval", async () => {
    vi.useFakeTimers()
    const { container } = render(
      <>
        <section id="for">Who TerraMorph serves</section>
        <MorpheSiteGuide lang="en" onOpen={vi.fn()} />
      </>,
    )
    const guide = container.querySelector(".morphe-roaming-guide")

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12900)
    })

    expect(guide).not.toHaveAttribute("data-vanished")
    expect(gsapMocks.set).toHaveBeenCalledWith(
      guide,
      expect.objectContaining({ autoAlpha: 1, scale: 0.68 }),
    )
  })
})
