import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api"

import MorpheExperience from "./MorpheExperience"

vi.mock("gsap", () => ({
  default: {
    context: (callback: () => void) => {
      callback()
      return { revert: vi.fn() }
    },
    fromTo: vi.fn(),
  },
}))

vi.mock("@/lib/api", () => ({
  api: {
    morpheChat: vi.fn(),
  },
}))

describe("MorpheExperience", () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    vi.stubGlobal("matchMedia", () => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    vi.stubGlobal("crypto", {
      randomUUID: vi.fn(() => `message-${Math.random()}`),
    })
  })

  it("uses the reference gateway before opening the workspace", async () => {
    const user = userEvent.setup()
    render(
      <MorpheExperience
        lang="en"
        setLang={vi.fn()}
        onExplore={vi.fn()}
      />,
    )

    expect(
      screen.getByRole("heading", { name: /Two ways to experience TerraMorph/i }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Enter with Morphe/i }))

    expect(
      await screen.findByRole("heading", { name: /Good evening/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("complementary", { name: /Morphe workspace navigation/i }),
    ).toBeInTheDocument()
  })

  it("connects Deep Thinking to grounded backend search", async () => {
    const user = userEvent.setup()
    vi.mocked(api.morpheChat).mockResolvedValue({
      session_id: "session-1",
      reply: "LDIA has four connected layers.",
      state: "answer",
      terminal: false,
      slots: {},
      links: [],
      citations: [],
    })

    render(
      <MorpheExperience
        lang="en"
        setLang={vi.fn()}
        onExplore={vi.fn()}
      />,
    )

    await user.click(screen.getByRole("button", { name: /Enter with Morphe/i }))
    await user.click(
      await screen.findByRole("button", { name: "Deep Thinking" }),
    )
    await user.type(screen.getByLabelText("Ask Morphe"), "Explain LDIA")
    await user.click(screen.getByRole("button", { name: "Send message" }))

    await waitFor(() => {
      expect(api.morpheChat).toHaveBeenCalledWith(
        null,
        "Explain LDIA",
        "en",
        true,
        [],
      )
    })
    expect(
      await screen.findByText("LDIA has four connected layers."),
    ).toBeInTheDocument()
  })
})
