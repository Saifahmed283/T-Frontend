import { fireEvent, render, screen, waitFor, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

import type { ContentItem, ContentStatus, WorkflowBoardPayload } from "@/lib/api"

import { ToastProvider } from "../ui"
import { checkTransition } from "../workflow-transitions"
import { WorkflowPage } from "./Workflow"

const mocks = vi.hoisted(() => ({
  contentTransition: vi.fn(),
}))

vi.mock("@/lib/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api")>()
  return { ...actual, api: { ...actual.api, ...mocks } }
})

function item(
  id: string,
  status: ContentStatus,
  title: string,
  kind = "CASE",
): ContentItem {
  const now = new Date().toISOString()
  return {
    id,
    kind,
    status,
    title,
    slug: `record-${id}`,
    data: {},
    seo: null,
    assignmentId: null,
    sourceReference: null,
    scheduledPublishAt: null,
    scheduledUnpublishAt: null,
    publishedAt: null,
    createdById: null,
    updatedById: null,
    createdAt: now,
    updatedAt: now,
  }
}

const board: WorkflowBoardPayload = {
  columns: {
    DRAFT: [item("1", "DRAFT", "Case Alpha")],
    REVIEW: [],
    APPROVED: [],
    SCHEDULED: [],
    PUBLISHED: [],
    UNPUBLISHED: [],
    ARCHIVED: [],
  },
  generatedAt: new Date().toISOString(),
}

function renderBoard({
  isApprover = true,
  onChanged = vi.fn(),
} = {}) {
  const user = userEvent.setup()
  const result = render(
    <ToastProvider>
      <WorkflowPage
        board={board}
        onOpenItem={vi.fn()}
        isApprover={isApprover}
        onChanged={onChanged}
      />
    </ToastProvider>,
  )
  return { user, onChanged, ...result }
}

function dragTransfer() {
  const data: Record<string, string> = {}
  return {
    setData: (key: string, value: string) => {
      data[key] = value
    },
    getData: (key: string) => data[key] ?? "",
    effectAllowed: "all",
    dropEffect: "none",
  }
}

function column(name: string): HTMLElement {
  const heading = screen.getByRole("heading", { name: new RegExp(`^${name}`) })
  const el = heading.closest(".workflow-column")
  if (!el) throw new Error(`No column for ${name}`)
  return el as HTMLElement
}

beforeEach(() => {
  mocks.contentTransition.mockReset()
})

describe("checkTransition (pure rule check)", () => {
  it("allows a valid non-approver move", () => {
    expect(checkTransition("DRAFT", "REVIEW", false)).toEqual({
      allowed: true,
      needsApprover: false,
    })
  })

  it("blocks a move the server transition map does not permit", () => {
    const result = checkTransition("DRAFT", "APPROVED", true)
    expect(result.allowed).toBe(false)
    expect(result.reason).toMatch(/Cannot move from Draft to Approved/)
  })

  it("blocks approver states for a non-approver", () => {
    const result = checkTransition("DRAFT", "PUBLISHED", false)
    expect(result.allowed).toBe(false)
    expect(result.needsApprover).toBe(true)
    expect(result.reason).toMatch(/admin or lead/)
  })

  it("blocks a move to the same state", () => {
    expect(checkTransition("DRAFT", "DRAFT", true).reason).toBe(
      "Already in this state",
    )
  })
})

describe("WorkflowPage drag and drop", () => {
  it("renders all seven publishing states as drop targets", () => {
    renderBoard()
    for (const name of [
      "Draft",
      "Review",
      "Approved",
      "Scheduled",
      "Published",
      "Unpublished",
      "Archived",
    ]) {
      expect(column(name)).toBeInTheDocument()
    }
  })

  it("opens the what-happens window on drop, then writes only after confirm", async () => {
    const { user, onChanged } = renderBoard()
    const transfer = dragTransfer()
    const card = screen.getByText("Case Alpha").closest(".board-card")!

    fireEvent.dragStart(card, { dataTransfer: transfer })
    fireEvent.drop(column("Review"), { dataTransfer: transfer })

    const dialog = screen.getByRole("dialog", { name: "Move to Review" })
    expect(
      within(dialog).getByText("What happens when you confirm"),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Checked before it goes further"),
    ).toBeInTheDocument()
    expect(mocks.contentTransition).not.toHaveBeenCalled()

    await user.click(
      within(dialog).getByRole("button", { name: /Move to Review/ }),
    )

    await waitFor(() =>
      expect(mocks.contentTransition).toHaveBeenCalledWith(
        "cases",
        "1",
        "REVIEW",
      ),
    )
    expect(onChanged).toHaveBeenCalledTimes(1)
  })

  it("blocks an invalid drop without opening a window or writing", async () => {
    renderBoard()
    const transfer = dragTransfer()
    const card = screen.getByText("Case Alpha").closest(".board-card")!

    fireEvent.dragStart(card, { dataTransfer: transfer })
    fireEvent.drop(column("Approved"), { dataTransfer: transfer })

    expect(screen.getByText("Move not allowed")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(mocks.contentTransition).not.toHaveBeenCalled()
  })

  it("gates approver states by role", async () => {
    const { unmount } = renderBoard({ isApprover: false })
    const transfer = dragTransfer()
    const card = screen.getByText("Case Alpha").closest(".board-card")!

    fireEvent.dragStart(card, { dataTransfer: transfer })
    fireEvent.drop(column("Published"), { dataTransfer: transfer })

    expect(screen.getByText("Requires an admin or lead role")).toBeInTheDocument()
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    unmount()

    const approved = renderBoard({ isApprover: true })
    const transfer2 = dragTransfer()
    const card2 = screen.getByText("Case Alpha").closest(".board-card")!
    fireEvent.dragStart(card2, { dataTransfer: transfer2 })
    fireEvent.drop(column("Published"), { dataTransfer: transfer2 })
    expect(
      screen.getByRole("dialog", { name: "Move to Published" }),
    ).toBeInTheDocument()
  })
})

describe("WorkflowPage keyboard/touch picker", () => {
  it("opens the state guide with every state explained", async () => {
    const { user } = renderBoard()
    await user.click(screen.getByRole("button", { name: /State guide/ }))
    const dialog = screen.getByRole("dialog", { name: "Workflow state guide" })
    expect(
      within(dialog).getByText("Live on the public website"),
    ).toBeInTheDocument()
    expect(
      within(dialog).getByText("Retired from active work"),
    ).toBeInTheDocument()
  })

  it("moves a record through the picker without dragging", async () => {
    const { user, onChanged } = renderBoard()
    await user.click(
      screen.getByRole("button", {
        name: "Move Case Alpha to another state",
      }),
    )
    const picker = screen.getByRole("dialog", { name: "Move Case Alpha" })
    const reviewOption = within(picker)
      .getAllByRole("button")
      .find((btn) => btn.textContent?.includes("Review"))!
    await user.click(reviewOption)

    const confirm = screen.getByRole("dialog", { name: "Move to Review" })
    await user.click(
      within(confirm).getByRole("button", { name: /Move to Review/ }),
    )
    await waitFor(() =>
      expect(mocks.contentTransition).toHaveBeenCalledWith(
        "cases",
        "1",
        "REVIEW",
      ),
    )
    expect(onChanged).toHaveBeenCalledTimes(1)
  })
})
