import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Lang } from "@/pages/site/types"

import { MorpheGateway } from "./MorpheGateway"

function renderGateway({
  lang = "en" as Lang,
  onToggleLang = vi.fn(),
  workspaceHref = "/morphe/chat",
  siteHref = "/",
}: {
  lang?: Lang
  onToggleLang?: () => void
  workspaceHref?: string
  siteHref?: string
} = {}) {
  render(
    <MorpheGateway
      lang={lang}
      onToggleLang={onToggleLang}
      workspaceHref={workspaceHref}
      siteHref={siteHref}
    />,
  )

  return { onToggleLang }
}

describe("MorpheGateway", () => {
  it("presents the reference-led hero and both destinations as real links", () => {
    renderGateway()

    expect(
      screen.getByRole("heading", {
        name: "Meet Morphe, your guide to TerraMorph.",
      }),
    ).toBeInTheDocument()

    expect(screen.getByRole("status")).toHaveTextContent("Morphe is ready")
    expect(
      screen.getByRole("button", { name: "AR — Switch to Arabic" }),
    ).toBeInTheDocument()

    expect(
      screen.getByRole("link", { name: /Enter with Morphe/i }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/morphe\/chat\?prompt=/))
    expect(
      screen.getByRole("link", { name: /Explore TerraMorph/i }),
    ).toHaveAttribute("href", "/")
  })

  it("keeps the capability promises explicit and deep-links each one", () => {
    renderGateway()

    expect(
      screen.getByRole("heading", {
        name: "One intelligence. Four ways forward.",
      }),
    ).toBeInTheDocument()
    for (const name of ["Ask", "Research", "Remember", "Guide"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument()
    }

    const capabilities = screen.getAllByRole("link", {
      name: /Open in Morphe/i,
    })
    expect(capabilities).toHaveLength(4)
    for (const capability of capabilities) {
      expect(capability).toHaveAttribute(
        "href",
        expect.stringMatching(/^\/morphe\/chat\?prompt=/),
      )
    }
  })

  it("offers a complete Arabic gateway", async () => {
    const user = userEvent.setup()
    const { onToggleLang } = renderGateway({ lang: "ar" })

    expect(
      screen.getByRole("heading", {
        name: "تعرّف إلى مورفي، دليلك إلى تيرامورف.",
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: /ادخل مع مورفي/i }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: /التبديل إلى الإنجليزية/ }),
    )
    expect(onToggleLang).toHaveBeenCalledTimes(1)
  })
})
