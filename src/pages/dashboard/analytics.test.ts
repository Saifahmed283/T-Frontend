import { describe, expect, it } from "vitest"

import type {
  ContentCounts,
  ContentItem,
  ContentStatus,
  WorkflowBoardPayload,
} from "@/lib/api"

import {
  activityByDay,
  attentionQueue,
  collectionHealth,
  kpiSummary,
  publishActivity,
  publishedByWeek,
  statusDistribution,
} from "./analytics"

const DAY = 86_400_000
const now = new Date("2026-06-15T12:00:00Z").getTime()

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

describe("attentionQueue", () => {
  it("surfaces only genuinely stuck records, worst first", () => {
    const result = attentionQueue(
      board({
        REVIEW: [item("a", "REVIEW", 3)],
        SCHEDULED: [
          item("b", "SCHEDULED", 1, {
            scheduledPublishAt: new Date(now - 2 * DAY).toISOString(),
          }),
        ],
        DRAFT: [item("c", "DRAFT", 2)],
      }),
      now,
    )
    expect(result.map((a) => a.id)).toEqual(["b", "a"])
    expect(result[0].severity).toBe("risk")
    expect(result[0].detail).toMatch(/Scheduled for .* and still unpublished/)
  })

  it("is silent when nothing is blocked", () => {
    expect(
      attentionQueue(
        board({
          PUBLISHED: [item("d", "PUBLISHED", 4, { publishedAt: new Date(now).toISOString() })],
        }),
        now,
      ),
    ).toEqual([])
  })
})

describe("publish activity", () => {
  const seeded = board({
    PUBLISHED: [
      item("p1", "PUBLISHED", 0, { publishedAt: new Date(now).toISOString() }),
      item("p2", "PUBLISHED", 8, { publishedAt: new Date(now - 8 * DAY).toISOString() }),
      item("p3", "PUBLISHED", 40, { publishedAt: new Date(now - 40 * DAY).toISOString() }),
    ],
  })

  it("buckets publishes into weeks, ignoring ones outside the window", () => {
    const weeks = publishedByWeek(seeded, 2, now)
    expect(weeks).toHaveLength(2)
    expect(weeks[1]).toBe(1) // today
    expect(weeks[0]).toBe(1) // 8 days ago falls in the previous week
    // The 40-day-old record falls outside the window and is ignored.
  })

  it("returns one point per day for the area chart", () => {
    const points = publishActivity(seeded, 3, now)
    expect(points).toHaveLength(3)
    expect(points[points.length - 1].value).toBe(1)
    expect(points.every((p) => typeof p.label === "string")).toBe(true)
  })
})

describe("statusDistribution", () => {
  it("uses counts when present", () => {
    const counts: ContentCounts = {
      total: 3,
      byStatus: { PUBLISHED: 2, DRAFT: 1 },
      byKind: {},
      generatedAt: new Date(now).toISOString(),
    }
    const slices = statusDistribution(counts, null)
    expect(slices.map((s) => s.status)).toEqual(["PUBLISHED", "DRAFT"])
    expect(slices[0].value).toBe(2)
  })

  it("falls back to the board when counts are unavailable", () => {
    const slices = statusDistribution(
      null,
      board({ PUBLISHED: [item("a", "PUBLISHED", 1)], DRAFT: [item("b", "DRAFT", 1)] }),
    )
    expect(slices).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ status: "PUBLISHED", value: 1 }),
        expect.objectContaining({ status: "DRAFT", value: 1 }),
      ]),
    )
  })
})

describe("collectionHealth and KPIs", () => {
  const counts: ContentCounts = {
    total: 4,
    byStatus: { PUBLISHED: 2, REVIEW: 1 },
    byKind: {
      cases: { total: 3, byStatus: { PUBLISHED: 2 } },
      experts: { total: 1, byStatus: {} },
    },
    generatedAt: new Date(now).toISOString(),
  }

  it("computes a publish share per collection", () => {
    const health = collectionHealth(counts, [
      { id: "cases", name: "Case studies" },
      { id: "experts", name: "Experts" },
    ])
    expect(health[0].share).toBe(67) // 2 of 3
    expect(health[1].share).toBe(0)
  })

  it("derives KPI values from counts and the attention queue", () => {
    const kpis = kpiSummary(counts, board({}), [
      { id: "x", title: "X", detail: "", status: "REVIEW", severity: "warn", ageDays: 3 },
      { id: "y", title: "Y", detail: "", status: "DRAFT", severity: "info", ageDays: 30 },
    ])
    expect(kpis.find((k) => k.id === "records")?.value).toBe(4)
    expect(kpis.find((k) => k.id === "decisions")?.value).toBe(1)
  })
})

describe("activityByDay", () => {
  it("groups activity into the requested number of days", () => {
    const points = activityByDay(
      [
        {
          id: "a",
          type: "CREATE",
          message: "Created",
          metadata: null,
          createdAt: new Date(now).toISOString(),
          user: null,
          assignment: null,
        },
      ],
      5,
      now,
    )
    expect(points).toHaveLength(5)
    expect(points[4].value).toBe(1)
  })
})
