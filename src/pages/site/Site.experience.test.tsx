import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Site from "./Site"

vi.mock("./components/IntroSequence", () => ({
  default: ({ enabled, onDone }: { enabled: boolean; onDone: () => void }) =>
    enabled ? (
      <button type="button" onClick={onDone}>
        Finish TerraMorph intro
      </button>
    ) : null,
}))

vi.mock("@/components/morphe/MorpheExperience", () => ({
  default: ({ onExplore }: { onExplore: () => void }) => (
    <div>
      <h1>Morphe is the main guide</h1>
      <button type="button" onClick={onExplore}>
        Explore TerraMorph
      </button>
    </div>
  ),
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
  HousesAndServices: () => null,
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

  it("opens with Morphe after the intro and keeps direct browsing available", async () => {
    const user = userEvent.setup()
    render(<Site lang="en" setLang={vi.fn()} />)

    expect(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByText("Morphe is the main guide"),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    )

    expect(
      await screen.findByText("Morphe is the main guide"),
    ).toBeInTheDocument()
    expect(screen.queryByText("Morphe website guide")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Explore TerraMorph" }))

    expect(await screen.findByText("Morphe website guide")).toBeInTheDocument()
    expect(
      screen.queryByText("Morphe is the main guide"),
    ).not.toBeInTheDocument()
  })
})
