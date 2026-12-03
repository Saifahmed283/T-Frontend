import { act, render } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import IntroSequence from "./IntroSequence"

describe("IntroSequence", () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.useFakeTimers()
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("reports that it did not play when the intro was already seen", () => {
    sessionStorage.setItem("tm_intro_seen", "1")
    const onDone = vi.fn()

    render(<IntroSequence enabled lang="en" onDone={onDone} />)

    expect(onDone).toHaveBeenCalledWith(false)
  })

  it("reports that it played once the intro finishes", () => {
    const onDone = vi.fn()

    render(<IntroSequence enabled lang="en" onDone={onDone} />)
    expect(onDone).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(500)
    })

    expect(onDone).toHaveBeenCalledWith(true)
  })
})
