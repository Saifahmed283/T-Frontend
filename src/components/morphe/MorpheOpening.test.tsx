import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"

import type { Lang } from "@/pages/site/types"

import { MorpheOpening } from "./MorpheOpening"

function renderOpening({
  lang = "en" as Lang,
  mode = "page" as "page" | "overlay",
  onExplore,
  onToggleLang = vi.fn(),
}: {
  lang?: Lang
  mode?: "page" | "overlay"
  onExplore?: () => void
  onToggleLang?: () => void
} = {}) {
  render(
    <MorpheOpening
      lang={lang}
      mode={mode}
      siteHref="/"
      onExplore={onExplore}
      onToggleLang={onToggleLang}
    />,
  )

  return { onToggleLang }
}

afterEach(() => {
  document.body.style.overflow = ""
})

describe("MorpheOpening", () => {
  it("renders one composition with both experiences as real destinations", () => {
    renderOpening()

    expect(
      screen.getByRole("heading", {
        name: "Meet Morphe, your guide to TerraMorph.",
      }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole("link", { name: /Enter with Morphe/i }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/morphe\/chat\?prompt=/))
    expect(
      screen.getByRole("link", { name: /Explore TerraMorph/i }),
    ).toHaveAttribute("href", "/")
  })

  it("opens as a dismissible modal over the site", async () => {
    const user = userEvent.setup()
    const onExplore = vi.fn()
    renderOpening({ mode: "overlay", onExplore })

    const dialog = screen.getByRole("dialog", {
      name: "Meet Morphe, your guide to TerraMorph.",
    })
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(document.body.style.overflow).toBe("hidden")

    await user.click(
      screen.getByRole("button", { name: /Explore TerraMorph/i }),
    )
    expect(onExplore).toHaveBeenCalledTimes(1)

    await user.keyboard("{Escape}")
    expect(onExplore).toHaveBeenCalledTimes(2)
  })

  it("offers a complete Arabic opening", async () => {
    const user = userEvent.setup()
    const onToggleLang = vi.fn()
    renderOpening({ lang: "ar", onToggleLang })

    expect(
      screen.getByRole("heading", {
        name: "تعرّف إلى مورفي، دليلك إلى تيرامورف.",
      }),
    ).toBeInTheDocument()

    const toggle = screen.getByRole("button", {
      name: /التبديل إلى الإنجليزية/,
    })
    expect(toggle).toHaveTextContent("EN")
    await user.click(toggle)
    expect(onToggleLang).toHaveBeenCalledTimes(1)
  })
})
