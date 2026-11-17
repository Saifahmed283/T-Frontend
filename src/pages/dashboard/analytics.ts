import type {
  ActivityItem,
  ContentCounts,
  WorkflowBoardPayload,
} from "@/lib/api"

import { getMessage } from "@/lib/messages"
import type { DashboardLang } from "./i18n"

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

function shortDate(iso: string | null, lang: DashboardLang = "en") {
  if (!iso) return "—"
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "—"
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
    day: "2-digit",
    month: "short",
  }).format(date)
}

/* A record earns a place in the queue only when it is genuinely stuck. Silence
   is the default: if nothing qualifies, the panel says so. */
export function attentionQueue(
  board: WorkflowBoardPayload | null,
  now = Date.now(),
  lang: DashboardLang = "en",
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

      const push = (
        severity: Severity,
        key: string,
        params?: Record<string, string | number>,
      ) =>
        queued.push({
          id: item.id,
          title: item.title || getMessage("attention.untitled", lang),
          detail: getMessage(key, lang, params),
          status: item.status,
          severity,
          ageDays,
        })

      if (item.status === "SCHEDULED" && scheduled !== null && scheduled < now) {
        push("risk", "attention.scheduled", {
          date: shortDate(item.scheduledPublishAt, lang),
        })
      } else if (item.status === "REVIEW" && now - updated > 2 * DAY) {
        push("warn", "attention.waiting", { n: ageDays })
      } else if (
        item.status === "APPROVED" &&
        scheduled === null &&
        ageDays >= 7
      ) {
        push("warn", "attention.approved", { n: ageDays })
      } else if (item.status === "UNPUBLISHED" && ageDays >= 14) {
        push("info", "attention.unpublished", { n: ageDays })
      } else if (item.status === "DRAFT" && ageDays >= 30) {
        push("info", "attention.draft", { n: ageDays })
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
  lang: DashboardLang = "en",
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
      label: new Intl.DateTimeFormat(lang === "ar" ? "ar-EG" : "en-GB", {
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

const STATUS_META: Record<string, { key: string; tone: StatusSlice["tone"] }> = {
  PUBLISHED: { key: "status.PUBLISHED", tone: "success" },
  APPROVED: { key: "status.APPROVED", tone: "brand" },
  SCHEDULED: { key: "status.SCHEDULED", tone: "brand" },
  REVIEW: { key: "status.REVIEW", tone: "warning" },
  UNPUBLISHED: { key: "status.UNPUBLISHED", tone: "warning" },
  DRAFT: { key: "status.DRAFT", tone: "neutral" },
  ARCHIVED: { key: "status.ARCHIVED", tone: "neutral" },
}

/* Status distribution for the donut. Falls back to the workflow board when the
   counts endpoint has not loaded, so the chart is never empty just because one
   feed is late. */
export function statusDistribution(
  counts: ContentCounts | null,
  board: WorkflowBoardPayload | null,
  lang: DashboardLang = "en",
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
      label: STATUS_META[status]
        ? getMessage(STATUS_META[status].key, lang)
        : status,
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
  lang: DashboardLang = "en",
): Kpi[] {
  const blocked = attention.filter((a) => a.severity !== "info").length
  return [
    {
      id: "records",
      label: getMessage("kpi.records", lang),
      value: counts?.total ?? 0,
      hint: getMessage("kpi.recordsHint", lang),
      tone: "info",
    },
    {
      id: "published",
      label: getMessage("kpi.published", lang),
      value: counts?.byStatus?.PUBLISHED ?? 0,
      hint: getMessage("kpi.publishedHint", lang),
      tone: "ok",
    },
    {
      id: "review",
      label: getMessage("kpi.review", lang),
      value: counts?.byStatus?.REVIEW ?? 0,
      hint: getMessage("kpi.reviewHint", lang),
      tone: "warn",
    },
    {
      id: "decisions",
      label: getMessage("kpi.decisions", lang),
      value: blocked,
      hint: getMessage(
        board === null ? "kpi.boardHint" : "kpi.decisionsHint",
        lang,
      ),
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
