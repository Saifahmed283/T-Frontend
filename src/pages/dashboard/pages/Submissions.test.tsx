import { render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type {
  Submission,
  SubmissionAttachment,
  SubmissionKind,
  SubmissionStatus,
} from "@/lib/api"
import { RealtimeProvider } from "@/lib/realtime"

import { DashboardLangProvider } from "../i18n"
import { ToastProvider } from "../ui"
import { SubmissionsPage } from "./Submissions"

/* The inbox is HTTP-driven. Mock only the API surface the page touches, and let
   the real state machine, guards and viewer render so the tests assert behavior
   a reviewer can see rather than implementation details. */
const mocks = vi.hoisted(() => ({
  submissions: vi.fn(),
  submissionStats: vi.fn(),
  submissionGet: vi.fn(),
  submissionDecide: vi.fn(),
  submissionDelete: vi.fn(),
  submissionAttachmentUrl: vi.fn(
    (submissionId: string, attachmentId: string) =>
      `/api/v1/submissions/${submissionId}/attachments/${attachmentId}/content`,
  ),
}))

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>()
  return {
    ...actual,
    api: {
      ...actual.api,
      submissions: mocks.submissions,
      submissionStats: mocks.submissionStats,
      submissionGet: mocks.submissionGet,
      submissionDecide: mocks.submissionDecide,
      submissionDelete: mocks.submissionDelete,
      submissionAttachmentUrl: mocks.submissionAttachmentUrl,
    },
  }
})

function attachment(
  id: string,
  mimeType: string,
  filename = "cv.pdf",
): SubmissionAttachment {
  return {
    id,
    kind: mimeType === "application/pdf" ? "CV" : "DOCUMENT",
    filename,
    mimeType,
    size: 2048,
    url: "/hidden",
    createdAt: "2026-11-17T00:00:00.000Z",
  }
}

function submission(
  overrides: Partial<Submission> = {},
): Submission {
  return {
    id: "sub-1",
    kind: "EXPERT_REGISTRATION",
    status: "NEW",
    email: "mona@example.com",
    name: "Mona",
    message: "I would like to register as an expert.",
    source: "site",
    payload: { linkedin: "in/mona" },
    locale: "en",
    reviewedAt: null,
    reviewedById: null,
    decisionNote: null,
    rejectionReason: null,
    expertId: null,
    notes: [],
    attachments: [],
    createdAt: "2026-11-17T00:00:00.000Z",
    updatedAt: "2026-11-17T00:00:00.000Z",
    ...overrides,
  }
}

function renderPage(isAdmin = true) {
  return render(
    <RealtimeProvider identity={null}>
      <DashboardLangProvider>
        <ToastProvider>
          <SubmissionsPage isAdmin={isAdmin} />
        </ToastProvider>
      </DashboardLangProvider>
    </RealtimeProvider>,
  )
}

async function openDetail(user: ReturnType<typeof userEvent.setup>) {
  const row = (await screen.findAllByRole("button"))[0]
  // The first row button is the submission row (status tabs precede it but are
  // filtered below by their distinctive avatar/name content).
  const named = screen
    .getAllByRole("button")
    .find((button) => button.textContent?.includes("mona@example.com"))
  await user.click(named ?? row)
  return screen.findByRole("dialog", { name: /Expert — Mona/ })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.submissions.mockResolvedValue({
    items: [submission()],
    pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
  })
  mocks.submissionStats.mockResolvedValue({ NEW: 1 })
  mocks.submissionGet.mockImplementation(async () => submission())
  mocks.submissionDecide.mockImplementation(async () => submission())
  mocks.submissionDelete.mockResolvedValue({ deleted: true })
})

describe("submissions inbox", () => {
  it("hides private inbox copy from non-admins", async () => {
    renderPage(false)
    expect(
      await screen.findByText("Submissions are private"),
    ).toBeInTheDocument()
    expect(mocks.submissions).not.toHaveBeenCalled()
  })

  it("lists real submissions for an admin", async () => {
    renderPage()
    expect(await screen.findByText("mona@example.com")).toBeInTheDocument()
    expect(mocks.submissions).toHaveBeenCalled()
    expect(mocks.submissionStats).toHaveBeenCalled()
  })
})

describe("submission decision guards", () => {
  it("offers only transitions the server state machine allows", async () => {
    const user = userEvent.setup()
    renderPage()
    const dialog = await openDetail(user)

    const buttons = within(dialog)
      .getAllByRole("button")
      .map((b) => b.textContent ?? "")

    expect(buttons.some((label) => label.includes("In review"))).toBe(true)
    expect(buttons.some((label) => label.includes("Rejected"))).toBe(true)
    expect(buttons.some((label) => label.includes("Archived"))).toBe(true)
    /* NEW cannot jump straight to APPROVED. */
    expect(buttons.some((label) => label.trim() === "Approved")).toBe(false)
  })

  it("does not write a review decision without a note of at least 3 chars", async () => {
    const user = userEvent.setup()
    renderPage()
    const dialog = await openDetail(user)

    await user.click(within(dialog).getByRole("button", { name: /in review/i }))
    const textarea = within(dialog).getByRole("textbox", { name: /review note/i })

    await user.type(textarea, "ab")
    await user.click(
      within(dialog).getByRole("button", { name: /confirm in review/i }),
    )

    expect(
      await screen.findByText("Add a review note before continuing"),
    ).toBeInTheDocument()
    expect(mocks.submissionDecide).not.toHaveBeenCalled()

    await user.type(textarea, "verified credentials")
    await user.click(
      within(dialog).getByRole("button", { name: /confirm in review/i }),
    )

    await waitFor(() =>
      expect(mocks.submissionDecide).toHaveBeenCalledWith("sub-1", {
        status: "IN_REVIEW",
        note: "abverified credentials",
      }),
    )
  })

  it("requires a reason before rejecting", async () => {
    const user = userEvent.setup()
    renderPage()
    const dialog = await openDetail(user)

    await user.click(within(dialog).getByRole("button", { name: /rejected/i }))
    const textarea = within(dialog).getByRole("textbox", {
      name: /rejection reason/i,
    })

    await user.type(textarea, "no")
    await user.click(
      within(dialog).getByRole("button", { name: /reject submission/i }),
    )

    expect(
      await screen.findByText("Add a reason before rejecting this submission"),
    ).toBeInTheDocument()
    expect(mocks.submissionDecide).not.toHaveBeenCalled()
  })

  it("sends the trimmed reason when rejection is valid", async () => {
    const user = userEvent.setup()
    mocks.submissionDecide.mockImplementation(async () =>
      submission({ status: "REJECTED" }),
    )
    renderPage()
    const dialog = await openDetail(user)

    await user.click(within(dialog).getByRole("button", { name: /rejected/i }))
    const textarea = within(dialog).getByRole("textbox", {
      name: /rejection reason/i,
    })
    await user.type(textarea, "  Role filled  ")
    await user.click(
      within(dialog).getByRole("button", { name: /reject submission/i }),
    )

    await waitFor(() =>
      expect(mocks.submissionDecide).toHaveBeenCalledWith("sub-1", {
        status: "REJECTED",
        reason: "Role filled",
      }),
    )
  })
})

describe("submission attachment viewer", () => {
  it("opens PDFs in an internal View CV viewer", async () => {
    const user = userEvent.setup()
    const pdf = attachment("att-1", "application/pdf")
    mocks.submissionGet.mockImplementation(async () =>
      submission({ attachments: [pdf] }),
    )
    renderPage()
    const dialog = await openDetail(user)

    const viewCv = within(dialog).getByRole("button", { name: /view cv/i })
    await user.click(viewCv)

    const viewer = await screen.findByRole("dialog", {
      name: /CV viewer — cv\.pdf/,
    })
    const iframe = within(viewer).getByTitle("CV: cv.pdf")
    expect(iframe).toHaveAttribute(
      "src",
      "/api/v1/submissions/sub-1/attachments/att-1/content",
    )
  })

  it("offers a download link for non-PDF documents", async () => {
    const user = userEvent.setup()
    const doc = attachment("att-2", "application/msword", "cv.doc")
    mocks.submissionGet.mockImplementation(async () =>
      submission({ attachments: [doc] }),
    )
    renderPage()
    const dialog = await openDetail(user)

    expect(
      within(dialog).queryByRole("button", { name: /view cv/i }),
    ).not.toBeInTheDocument()

    const download = within(dialog).getByRole("link", { name: /download/i })
    expect(download).toHaveAttribute(
      "href",
      "/api/v1/submissions/sub-1/attachments/att-2/content",
    )
    expect(download).toHaveAttribute("download", "cv.doc")
  })
})
