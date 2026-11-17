import type {
  ActivityItem,
  ContentCounts,
  WorkflowBoardPayload,
} from "@/lib/api"

/* Pure derivations for the dashboard's analytics widgets. Every value shown in
   the UI is computed here from the real content API payloads — nothing is
   illustrative. Keeping this logic pure and separate makes it testable and
   keeps the "good UI, working data" promise honest. */

const DAY = 86_400_000
const WEEK = 7 * DAY

export type Severity = "risk" | "warn" | "info"

export type Attention = {
  id: string
  title: string
  detail: string
  status: string
  severity: Severity
  ageDays: number
}

const severityRank: Record<Severity, number> = { risk: 0, warn: 1, info: 2 }

function shortDate(iso: string | null) {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
  }).format(date)
}

/* A record earns a place in the queue only when it is genuinely stuck. Silence
   is the default: if nothing qualifies, the panel says so. */
export function attentionQueue(
  board: WorkflowBoardPayload | null,
  now = Date.now(),
): Attention[] {
  if (!board) return []

  const queued: Attention[] = []

  for (const column of Object.values(board.columns)) {
    for (const item of column) {
      const updated = new Date(item.updatedAt).getTime()
      if (Number.isNaN(updated)) continue
      const ageDays = Math.floor((now - updated) / DAY)
      const scheduled = item.scheduledPublishAt
        ? new Date(item.scheduledPublishAt).getTime()
        : null

      const push = (severity: Severity, detail: string) =>
        queued.push({
          id: item.id,
          title: item.title || "Untitled record",
          detail,
          status: item.status,
          severity,
          ageDays,
        })

      if (item.status === "SCHEDULED" && scheduled !== null && scheduled < now) {
        push(
          "risk",
          `Scheduled for ${shortDate(item.scheduledPublishAt)} and still unpublished`,
        )
      } else if (item.status === "REVIEW" && now - updated > 2 * DAY) {
        push("warn", `Waiting on a reviewer for ${ageDays} days`)
      } else if (
        item.status === "APPROVED" &&
        scheduled === null &&
        ageDays >= 7
      ) {
        push("warn", `Approved ${ageDays} days ago with no publish date`)
      } else if (item.status === "UNPUBLISHED" && ageDays >= 14) {
        push("info", `Off the site for ${ageDays} days — republish or archive`)
      } else if (item.status === "DRAFT" && ageDays >= 30) {
        push("info", `Draft untouched for ${ageDays} days`)
      }
    }
  }

  return queued.sort(
    (a, b) =>
      severityRank[a.severity] - severityRank[b.severity] ||
      b.ageDays - a.ageDays,
  )
}

/* Published records bucketed by week, used only as a trend cue. Republishing and
   unpublishing are not reconstructable from the board, so the caption says
   exactly what this counts. */
export function publishedByWeek(
  board: WorkflowBoardPayload | null,
  weeks: number,
  now = Date.now(),
): number[] {
  if (!board) return []
  const buckets = new Array<number>(weeks).fill(0)

  for (const item of board.columns.PUBLISHED ?? []) {
    if (!item.publishedAt) continue
    const published = new Date(item.publishedAt).getTime()
    if (Number.isNaN(published)) continue
    const index = weeks - 1 - Math.floor((now - published) / WEEK)
    if (index >= 0 && index < weeks) buckets[index] += 1
  }

  return buckets
}

export type SeriesPoint = { label: string; value: number }

/* Publish activity by day for the requested window. Derived from real
   publishedAt timestamps; days with no publishes are zero, not omitted. */
export function publishActivity(
  board: WorkflowBoardPayload | null,
  days: number,
  now = Date.now(),
): SeriesPoint[] {
  const buckets = new Array<number>(days).fill(0)
  const start = now - (days - 1) * DAY

  for (const item of board?.columns.PUBLISHED ?? []) {
    if (!item.publishedAt) continue
    const published = new Date(item.publishedAt).getTime()
    if (Number.isNaN(published)) continue
    const index = Math.floor((published - start) / DAY)
    if (index >= 0 && index < days) buckets[index] += 1
  }

  return buckets.map((value, index) => {
    const date = new Date(start + index * DAY)
    return {
      label: new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
      }).format(date),
      value,
    }
  })
}

export type StatusSlice = {
  status: string
  label: string
  value: number
  tone: "success" | "brand" | "warning" | "neutral"
}

const STATUS_META: Record<
  string,
  { label: string; tone: StatusSlice["tone"] }
> = {
  PUBLISHED: { label: "Published", tone: "success" },
  APPROVED: { label: "Approved", tone: "brand" },
  SCHEDULED: { label: "Scheduled", tone: "brand" },
  REVIEW: { label: "In review", tone: "warning" },
  UNPUBLISHED: { label: "Unpublished", tone: "warning" },
  DRAFT: { label: "Draft", tone: "neutral" },
  ARCHIVED: { label: "Archived", tone: "neutral" },
}

/* Status distribution for the donut. Falls back to the workflow board when the
   counts endpoint has not loaded, so the chart is never empty just because one
   feed is late. */
export function statusDistribution(
  counts: ContentCounts | null,
  board: WorkflowBoardPayload | null,
): StatusSlice[] {
  let source: Record<string, number> = counts?.byStatus ?? {}
  if (!counts && board) {
    source = {}
    for (const [status, items] of Object.entries(board.columns)) {
      source[status] = items.length
    }
  }

  return Object.entries(source)
    .filter(([, value]) => value > 0)
    .map(([status, value]) => ({
      status,
      value,
      label: STATUS_META[status]?.label ?? status,
      tone: STATUS_META[status]?.tone ?? "neutral",
    }))
    .sort((a, b) => b.value - a.value)
}

export type CollectionHealth = {
  id: string
  name: string
  total: number
  published: number
  share: number
}

export function collectionHealth(
  counts: ContentCounts | null,
  collections: { id: string; name: string }[],
): CollectionHealth[] {
  return collections
    .map((c) => {
      const bucket = counts?.byKind?.[c.id]
      const total = bucket?.total ?? 0
      const published = bucket?.byStatus?.PUBLISHED ?? 0
      return {
        id: c.id,
        name: c.name,
        total,
        published,
        share: total > 0 ? Math.round((published / total) * 100) : 0,
      }
    })
    .sort((a, b) => b.total - a.total)
}

export type Kpi = {
  id: string
  label: string
  value: number
  hint: string
  tone: "gold" | "ok" | "warn" | "info"
}

/* Top-line KPIs. Each value is a real count; the hint explains what it means so
   the number is never ambiguous. */
export function kpiSummary(
  counts: ContentCounts | null,
  board: WorkflowBoardPayload | null,
  attention: Attention[],
): Kpi[] {
  const blocked = attention.filter((a) => a.severity !== "info").length
  return [
    {
      id: "records",
      label: "Total records",
      value: counts?.total ?? 0,
      hint: "Across all collections",
      tone: "info",
    },
    {
      id: "published",
      label: "Published",
      value: counts?.byStatus?.PUBLISHED ?? 0,
      hint: "Live on the public site",
      tone: "ok",
    },
    {
      id: "review",
      label: "In review",
      value: counts?.byStatus?.REVIEW ?? 0,
      hint: "Awaiting an approver",
      tone: "warn",
    },
    {
      id: "decisions",
      label: "Needs a decision",
      value: blocked,
      hint: board === null ? "Board not loaded" : "Stuck in the pipeline",
      tone: "gold",
    },
  ]
}

/* Activity grouped by calendar day for the history bars. */
export function activityByDay(
  activity: ActivityItem[],
  days: number,
  now = Date.now(),
): SeriesPoint[] {
  const buckets = new Array<number>(days).fill(0)
  const start = now - (days - 1) * DAY

  for (const item of activity) {
    const at = new Date(item.createdAt).getTime()
    if (Number.isNaN(at)) continue
    const index = Math.floor((at - start) / DAY)
    if (index >= 0 && index < days) buckets[index] += 1
  }

  return buckets.map((value, index) => {
    const date = new Date(start + index * DAY)
    return {
      label: new Intl.DateTimeFormat("en-GB", {
        day: "2-digit",
        month: "short",
      }).format(date),
      value,
    }
  })
}
