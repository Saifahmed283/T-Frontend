import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Lang } from "@/pages/site/types"

import type { MorpheCharacterState } from "./MorpheCharacter"
import { MorpheGateway } from "./MorpheGateway"

function renderGateway({
  lang = "en" as Lang,
  onChoose = vi.fn(),
  onToggleLang = vi.fn(),
  onGatewayState = vi.fn(),
}: {
  lang?: Lang
  onChoose?: (destination: "morphe" | "site") => void
  onToggleLang?: () => void
  onGatewayState?: (state: MorpheCharacterState) => void
} = {}) {
  const t = (en: string, ar: string) => (lang === "ar" ? ar : en)

  render(
    <MorpheGateway
      lang={lang}
      t={t}
      onChoose={onChoose}
      onToggleLang={onToggleLang}
      transitionTarget={null}
      gatewayCharacterState="idle"
      onGatewayState={onGatewayState}
      motionPaused={false}
    />,
  )

  return { onChoose, onToggleLang, onGatewayState }
}

describe("MorpheGateway", () => {
  it("presents the reference-led hero and both destinations", async () => {
    const user = userEvent.setup()
    const { onChoose } = renderGateway()

    expect(
      screen.getByRole("heading", {
        name: "Meet Morphe, your guide to TerraMorph.",
      }),
    ).toBeInTheDocument()

    expect(screen.getByRole("status")).toHaveTextContent("Morphe is ready")
    expect(
      screen.getByRole("button", { name: "AR — Switch to Arabic" }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Enter with Morphe/i }))
    expect(onChoose).toHaveBeenCalledWith("morphe")

    await user.click(
      screen.getByRole("button", { name: /Explore TerraMorph/i }),
    )
    expect(onChoose).toHaveBeenCalledWith("site")
  })

  it("keeps the capability promises explicit", () => {
    renderGateway()

    expect(
      screen.getByRole("heading", {
        name: "One intelligence. Four ways forward.",
      }),
    ).toBeInTheDocument()
    for (const name of ["Ask", "Research", "Remember", "Guide"]) {
      expect(screen.getByRole("heading", { name })).toBeInTheDocument()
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
      screen.getByRole("button", { name: /ادخل مع مورفي/i }),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: /التبديل إلى الإنجليزية/ }),
    )
    expect(onToggleLang).toHaveBeenCalledTimes(1)
  })
})
