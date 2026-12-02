import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { api } from "@/lib/api"

import MorpheExperience from "./MorpheExperience"
import { CONVERSATIONS_KEY } from "./conversation-memory"

type StoredConversation = {
  title: string
  messages: Array<{ content: string }>
}

vi.mock("gsap", () => ({
  default: {
    context: (callback: () => void) => {
      callback()
      return { revert: vi.fn() }
    },
    fromTo: vi.fn(() => ({ kill: vi.fn() })),
  },
}))

vi.mock("@/lib/api", () => ({
  api: {
    morpheChat: vi.fn(),
  },
}))

describe("MorpheExperience", () => {
  afterEach(() => {
    Reflect.deleteProperty(window, "webkitSpeechRecognition")
  })

  beforeEach(() => {
    vi.mocked(api.morpheChat).mockReset()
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
    render(<MorpheExperience lang="en" setLang={vi.fn()} onExplore={vi.fn()} />)

    expect(
      screen.getByRole("heading", {
        name: /Meet Morphe, your guide to TerraMorph/i,
      }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Enter with Morphe/i }))

    expect(
      await screen.findByRole("heading", { name: /Good evening/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole("complementary", {
        name: /Morphe workspace navigation/i,
      }),
    ).toBeInTheDocument()
  })

  it("connects Deep Thinking to grounded backend search", async () => {
    const user = userEvent.setup()
    let resolveResponse: (
      response: Awaited<ReturnType<typeof api.morpheChat>>,
    ) => void
    vi.mocked(api.morpheChat).mockReturnValue(
      new Promise((resolve) => {
        resolveResponse = resolve
      }),
    )

    render(<MorpheExperience lang="en" setLang={vi.fn()} onExplore={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: /Enter with Morphe/i }))
    await user.click(
      await screen.findByRole("button", { name: "Deep Thinking" }),
    )
    expect(
      document.querySelector(".morphe-chat__character .morphe-character svg"),
    ).toBeInTheDocument()
    expect(
      document.querySelector(".morphe-chat__character canvas"),
    ).not.toBeInTheDocument()
    await user.type(screen.getByLabelText("Ask Morphe"), "Explain LDIA")
    await user.click(screen.getByRole("button", { name: "Send message" }))

    await waitFor(() => {
      expect(api.morpheChat).toHaveBeenCalledWith(
        null,
        "Explain LDIA",
        "en",
        true,
        [],
        undefined,
        expect.any(AbortSignal),
      )
    })
    expect(screen.getByRole("status")).toHaveTextContent(
      "Thinking through your question.",
    )
    expect(document.querySelector(".morphe-chat__companion")).toHaveAttribute(
      "data-state",
      "thinking",
    )
    expect(document.querySelector(".morphe-flight")).not.toBeInTheDocument()
    await act(async () => {
      resolveResponse({
        session_id: "session-1",
        reply: "LDIA has four connected layers.",
        state: "answer",
        terminal: false,
        slots: {},
        links: [],
        citations: [
          {
            id: "ldia-guide",
            title: "LDIA practice guide",
            url: "https://askterramorph.com/knowledge/ldia-guide/",
          },
        ],
      })
    })
    expect(
      await screen.findByText("LDIA has four connected layers."),
    ).toBeInTheDocument()
    expect(screen.getByRole("status")).toHaveTextContent("Sharing an answer.")
    expect(
      document.querySelector(".morphe-chat__companion-character"),
    ).toContainElement(
      document.querySelector(
        ".morphe-chat__companion-character .morphe-character[data-state='speaking']",
      ),
    )
    expect(document.querySelector(".morphe-chat__companion")).toHaveAttribute(
      "data-state",
      "speaking",
    )
    expect(
      document.querySelector(
        ".morphe-chat__companion-character .morphe-character svg",
      ),
    ).toBeInTheDocument()
    expect(
      document.querySelector(".morphe-chat__companion-character canvas"),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText("References")).toBeInTheDocument()
    expect(
      screen.getByRole("link", { name: "LDIA practice guide" }),
    ).toHaveAttribute("target", "_blank")
    expect(document.querySelector(".morphe-flight")).not.toBeInTheDocument()

    const stored = JSON.parse(
      localStorage.getItem(CONVERSATIONS_KEY) ?? "[]",
    ) as StoredConversation[]
    expect(stored[0]?.title).toBe("Explain LDIA")
    expect(stored[0]?.messages).toHaveLength(2)

    await user.click(
      screen.getByRole("button", { name: /Conversation memory/ }),
    )
    expect(
      await screen.findByRole("heading", { name: "Conversation memory" }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole("button", { name: /Add memory/i }),
    ).not.toBeInTheDocument()
    await user.click(
      screen.getAllByRole("button", {
        name: "Open conversation: Explain LDIA",
      })[1],
    )
    expect(
      await screen.findByText("LDIA has four connected layers."),
    ).toBeInTheDocument()
  })

  it("supports an explicit hands-free voice conversation and stops its microphone", async () => {
    class MockRecognition {
      static instance: MockRecognition
      lang = ""
      continuous = false
      interimResults = false
      onresult: ((event: {
        resultIndex: number
        results: ArrayLike<{
          isFinal: boolean
          0: { transcript: string }
        }>
      }) => void) | null = null
      onerror: ((event: { error: string }) => void) | null = null
      onend: (() => void) | null = null
      start = vi.fn()
      stop = vi.fn(() => this.onend?.())
      abort = vi.fn()

      constructor() {
        MockRecognition.instance = this
      }

      say(text: string) {
        this.onresult?.({
          resultIndex: 0,
          results: [{ isFinal: true, 0: { transcript: text } }],
        })
      }
    }

    Object.defineProperty(window, "webkitSpeechRecognition", {
      configurable: true,
      value: MockRecognition,
    })
    vi.mocked(api.morpheChat).mockResolvedValue({
      session_id: "voice-session",
      reply: "Start with a short discovery call.",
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
        initialEntered
      />,
    )

    const startButton = await screen.findByRole("button", {
      name: "Start voice conversation",
    })
    expect(startButton).toBeEnabled()
    const user = userEvent.setup()
    await user.click(startButton)
    expect(
      await screen.findByRole("button", { name: "End voice conversation" }),
    ).toHaveAttribute("aria-pressed", "true")
    expect(MockRecognition.instance.start).toHaveBeenCalledTimes(1)

    act(() => MockRecognition.instance.say("How do I start a project?"))
    await waitFor(() => {
      expect(api.morpheChat).toHaveBeenCalledWith(
        null,
        "How do I start a project?",
        "en",
        false,
        [],
        undefined,
        expect.any(AbortSignal),
      )
    })
    expect(
      await screen.findByText("Start with a short discovery call."),
    ).toBeInTheDocument()

    await user.click(
      screen.getByRole("button", { name: "End voice conversation" }),
    )
    expect(MockRecognition.instance.abort).toHaveBeenCalled()
    expect(
      screen.getByRole("button", { name: "Start voice conversation" }),
    ).toHaveAttribute("aria-pressed", "false")
  })

  it("stops a pending reply and shows a paused reaction", async () => {
    let requestSignal: AbortSignal | undefined
    vi.mocked(api.morpheChat).mockImplementation(
      (
        _session,
        _message,
        _lang,
        _search,
        _attachments,
        _voiceGender,
        signal,
      ) => {
        requestSignal = signal
        return new Promise<Awaited<ReturnType<typeof api.morpheChat>>>(
          (_, reject) => {
            signal?.addEventListener(
              "abort",
              () => reject(new DOMException("Aborted", "AbortError")),
              { once: true },
            )
          },
        )
      },
    )

    render(
      <MorpheExperience
        lang="en"
        setLang={vi.fn()}
        onExplore={vi.fn()}
        initialEntered
      />,
    )

    const composer = screen.getByLabelText("Ask Morphe")
    fireEvent.change(composer, { target: { value: "Explain LDIA" } })
    expect(composer).toHaveValue("Explain LDIA")
    fireEvent.click(screen.getByRole("button", { name: "Send message" }))
    fireEvent.click(
      await screen.findByRole("button", { name: "Stop Morphe response" }, {
        timeout: 5000,
      }),
    )

    expect(requestSignal?.aborted).toBe(true)
    expect(screen.getByRole("status")).toHaveTextContent("Response stopped.")
    expect(
      document.querySelector(
        ".morphe-chat__companion-character .morphe-character",
      ),
    ).toHaveAttribute("data-state", "paused")
  })

  it("shows a gentle error reaction when the knowledge service fails", async () => {
    vi.mocked(api.morpheChat).mockRejectedValue(new Error("network error"))

    render(
      <MorpheExperience
        lang="en"
        setLang={vi.fn()}
        onExplore={vi.fn()}
        initialEntered
      />,
    )

    fireEvent.change(screen.getByLabelText("Ask Morphe"), {
      target: { value: "Explain LDIA" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Send message" }))

    await waitFor(() => expect(api.morpheChat).toHaveBeenCalledTimes(1), {
      timeout: 5000,
    })
    expect(
      await screen.findByRole("alert", {}, { timeout: 5000 }),
    ).toHaveTextContent("Morphe could not reach")
    expect(screen.getByRole("status")).toHaveTextContent(
      "Something went wrong. You can try again.",
    )
    expect(
      document.querySelector(
        ".morphe-chat__companion-character .morphe-character",
      ),
    ).toHaveAttribute("data-state", "sad")
  })
})
