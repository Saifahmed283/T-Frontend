import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { MorpheSiteGuide } from "./MorpheSiteGuide"

vi.mock("gsap", () => ({
  default: {
    getProperty: () => 0,
    to: (
      _target: unknown,
      options: { onComplete?: () => void },
    ) => {
      options.onComplete?.()
      return undefined
    },
  },
}))

describe("MorpheSiteGuide", () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem("tm_morphe_guide_tutorial_v1", "1")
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

  afterEach(() => {
    vi.useRealTimers()
  })

  it("opens a section brief and carries its context into the workspace", async () => {
    const user = userEvent.setup()
    const onOpen = vi.fn()

    render(
      <>
        <section id="evidence">Evidence</section>
        <MorpheSiteGuide lang="en" onOpen={onOpen} />
      </>,
    )

    const trigger = await screen.findByRole("button", {
      name: /Morphe briefing: Evidence that can travel/i,
    })
    await user.click(trigger)

    expect(
      screen.getByRole("heading", { name: "Evidence that can travel" }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Ask Morphe about this" }),
    )

    await waitFor(() => {
      expect(onOpen).toHaveBeenCalledWith(
        "Find TerraMorph evidence relevant to the challenge I am working on.",
      )
    })
  })

  it("offers a skippable first-use tutorial and remembers completion", () => {
    vi.useFakeTimers()
    localStorage.clear()

    render(<MorpheSiteGuide lang="en" onOpen={vi.fn()} />)

    act(() => {
      vi.advanceTimersByTime(901)
    })

    expect(
      screen.getByRole("heading", { name: "I move with the page" }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole("button", { name: "Skip tutorial" }))

    expect(
      screen.queryByRole("heading", { name: "I move with the page" }),
    ).not.toBeInTheDocument()
    expect(localStorage.getItem("tm_morphe_guide_tutorial_v1")).toBe("1")
  })
})
