import { render, waitFor } from "@testing-library/react"

import { beforeEach, describe, expect, it, vi } from "vitest"

import { MorpheThreeCharacter } from "./MorpheThreeCharacter"

describe("MorpheThreeCharacter", () => {
  beforeEach(() => {
    Object.defineProperty(window, "WebGLRenderingContext", {
      configurable: true,

      value: undefined,
    })

    vi.stubGlobal("matchMedia", () => ({ matches: true }))
  })

  it("uses the SVG character when WebGL is unavailable", async () => {
    const { container } = render(<MorpheThreeCharacter state="idle" />)

    await waitFor(() => {
      expect(
        container.querySelector(".morphe-character svg"),
      ).toBeInTheDocument()
    })

    expect(container.querySelector("canvas")).not.toBeInTheDocument()
  })
})
