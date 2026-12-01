import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Site from "./Site"

vi.mock("./components/IntroSequence", () => ({
  default: ({
    enabled,
    onDone,
    onReveal,
  }: {
    enabled: boolean
    onDone: () => void
    onReveal?: () => void
  }) =>
    enabled ? (
      <button
        type="button"
        onClick={() => {
          onReveal?.()
          onDone()
        }}
      >
        Finish TerraMorph intro
      </button>
    ) : null,
}))

vi.mock("@/components/morphe/MorpheExperience", () => ({
  default: () => <div>Choose a TerraMorph experience</div>,
}))

vi.mock("@/components/morphe/MorpheSiteGuide", () => ({
  MorpheSiteGuide: () => <div>Morphe website guide</div>,
}))

vi.mock("@/components/ui/CookieBanner", () => ({
  useCookieConsent: () => ({ showBanner: false, mounted: true }),
}))

vi.mock("@/components/ui/SectionRail", () => ({ default: () => null }))
vi.mock("./components/Header", () => ({ Header: () => null }))
vi.mock("./components/Hero", () => ({ Hero: () => null }))
vi.mock("./components/Audiences", () => ({ Audiences: () => null }))
vi.mock("./components/Footer", () => ({ Footer: () => null }))
vi.mock("./components/Hub", () => ({ Hub: () => null }))
vi.mock("./pages/DetailPage", () => ({ DetailPage: () => null }))
vi.mock("@/pages/site/additions", () => ({
  WhatsNew: () => null,
  CauseExhibition: () => null,
  WhoWeAre: () => null,
}))
vi.mock("@/pages/site/home", () => ({
  Evidence: () => null,
  Knowledge: () => null,
  Learning: () => null,
  Join: () => null,
  Conversation: () => null,
}))

describe("Site experience sequence", () => {
  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn())
  })

  it("finishes the TerraMorph intro before showing the experience choice", async () => {
    const user = userEvent.setup()
    render(<Site lang="en" setLang={vi.fn()} />)

    expect(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Choose a TerraMorph experience"),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    )

    expect(
      await screen.findByText("Choose a TerraMorph experience"),
    ).toBeInTheDocument()
  })
})
