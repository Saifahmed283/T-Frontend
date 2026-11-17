import { render, screen } from "@testing-library/react"
import type { ComponentProps } from "react"
import { describe, expect, it, vi } from "vitest"

import type { ContentItem, ContentStatus, WorkflowBoardPayload } from "@/lib/api"
import { RealtimeProvider } from "@/lib/realtime"

import { OverviewPage } from "./Overview"

/* Overview reads the live connection status from the realtime provider. With a
   null identity the provider stays offline and opens no socket, which is exactly
   what these pure rendering tests want. */
function renderOverview(props: ComponentProps<typeof OverviewPage>) {
  return render(
    <RealtimeProvider identity={null}>
      <OverviewPage {...props} />
    </RealtimeProvider>,
  )
}

/* The attention queue is the only part of Overview with judgement in it, so it
   is the part worth pinning down: a record must be surfaced only when it is
   genuinely stuck, and silence must read as good news rather than as a bug. */

const DAY = 86_400_000
const now = Date.now()

function item(
  id: string,
  status: ContentStatus,
  ageDays: number,
  extra: Partial<ContentItem> = {},
): ContentItem {
  const stamp = new Date(now - ageDays * DAY).toISOString()
  return {
    id,
    kind: "CASE",
    status,
    slug: `record-${id}`,
    title: `Record ${id}`,
    data: {},
    seo: null,
    assignmentId: null,
    sourceReference: null,
    scheduledPublishAt: null,
    scheduledUnpublishAt: null,
    publishedAt: null,
    createdById: null,
    updatedById: null,
    createdAt: stamp,
    updatedAt: stamp,
    ...extra,
  }
}

function board(columns: Partial<Record<string, ContentItem[]>>): WorkflowBoardPayload {
  return {
    columns: columns as Record<string, ContentItem[]>,
    generatedAt: new Date(now).toISOString(),
  }
}

const baseProps = {
  counts: null,
  onNavigate: vi.fn(),
}

describe("OverviewPage attention queue", () => {
  it("surfaces records that are stuck, worst first", () => {
    renderOverview({
      ...baseProps,
      board: board({
        REVIEW: [item("a", "REVIEW", 3)],
        SCHEDULED: [
          item("b", "SCHEDULED", 1, {
            scheduledPublishAt: new Date(now - 2 * DAY).toISOString(),
          }),
        ],
        DRAFT: [item("c", "DRAFT", 2)],
      }),
    })

    expect(screen.getByText("Record b")).toBeInTheDocument()
    expect(
      screen.getByText(/Scheduled for .* and still unpublished/),
    ).toBeInTheDocument()

    expect(screen.getByText("Record a")).toBeInTheDocument()
    expect(
      screen.getByText("Waiting on a reviewer for 3 days"),
    ).toBeInTheDocument()

    // A two-day-old draft is not stuck; it must stay out of the queue.
    expect(screen.queryByText("Record c")).not.toBeInTheDocument()
    expect(screen.getByText("2 records are stuck in the pipeline.")).toBeInTheDocument()
  })

  it("reports a clear pipeline instead of inventing work", () => {
    renderOverview({
      ...baseProps,
      board: board({
        PUBLISHED: [item("d", "PUBLISHED", 4, { publishedAt: new Date(now).toISOString() })],
        DRAFT: [item("e", "DRAFT", 1)],
      }),
    })

    expect(screen.getByText("Nothing needs you")).toBeInTheDocument()
    expect(
      screen.getByText("Nothing is blocked. The pipeline is clear."),
    ).toBeInTheDocument()
  })

  it("explains an unloaded board rather than showing an empty queue", () => {
    renderOverview({ ...baseProps, board: null })

    expect(screen.getByText("Queue unavailable")).toBeInTheDocument()
  })
})
