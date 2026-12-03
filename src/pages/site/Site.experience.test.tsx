import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import Site from "./Site"

type IntroSequenceMockProps = {
  enabled: boolean
  onDone: (played: boolean) => void
}

vi.mock("./components/IntroSequence", () => ({
  default: ({ enabled, onDone }: IntroSequenceMockProps) =>
    enabled ? (
      <button type="button" onClick={() => onDone(true)}>
        Finish TerraMorph intro
      </button>
    ) : null,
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

  it("keeps the site visible after the intro and offers the floating guide", async () => {
    const user = userEvent.setup()
    render(<Site lang="en" setLang={vi.fn()} />)

    expect(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    ).toBeInTheDocument()
    expect(screen.queryByText("Morphe website guide")).not.toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    )

    expect(await screen.findByText("Morphe website guide")).toBeInTheDocument()
    /* The workspace is a route now; the homepage never mounts it as an
       overlay, so direct browsing stays available. */
    expect(document.querySelector(".morphe-experience")).not.toBeInTheDocument()
  })

  it("offers the two experiences after the intro and closes on choice", async () => {
    const user = userEvent.setup()
    render(<Site lang="en" setLang={vi.fn()} />)

    await user.click(
      screen.getByRole("button", { name: "Finish TerraMorph intro" }),
    )

    const dialog = await screen.findByRole("dialog", {
      name: "Meet Morphe, your guide to TerraMorph.",
    })
    expect(dialog).toHaveAttribute("aria-modal", "true")
    expect(
      screen.getByRole("link", { name: /Enter with Morphe/i }),
    ).toHaveAttribute("href", expect.stringMatching(/^\/morphe\/chat\?prompt=/))

    await user.click(
      screen.getByRole("button", { name: /Explore TerraMorph/i }),
    )
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })
})
