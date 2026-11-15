import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  FolderOpen,
  LockKeyhole,
  Network,
  ShieldCheck,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react"

import type {
  ActivityItem,
  ContentCounts,
  WorkflowBoardPayload,
} from "@/lib/api"

import { collections } from "../content-model"
import { Badge, Button, Heading } from "../ui"
import { Sparkline } from "../components/Sparkline"
import {
  collectionIcons,
  Empty,
  IconTile,
  statusLabel,
  statusTone,
  timeAgo,
} from "../shared"

/* Overview — the decision page.

   Reading order is deliberate: what needs a human (attention), then how much
   exists (metrics), then how it is moving (pipeline), then what happened
   (activity). Every figure is read from the content API or derived from the
   workflow board; nothing here is illustrative. */

const DAY = 86_400_000
const WEEK = 7 * DAY

type Severity = "risk" | "warn" | "info"

type Attention = {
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

/* A record earns a place in the queue only when it is genuinely stuck.
   Silence is the default: if nothing qualifies, the panel says so. */
function attentionQueue(board: WorkflowBoardPayload | null): Attention[] {
  if (!board) return []

  const now = Date.now()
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
    (a, b) => severityRank[a.severity] - severityRank[b.severity] || b.ageDays - a.ageDays,
  )
}

/* Published records bucketed by week, used only as a trend cue. Republishing
   and unpublishing are not reconstructable from the board, so the caption
   says exactly what this counts. */
function publishedByWeek(
  board: WorkflowBoardPayload | null,
  weeks: number,
): number[] {
  if (!board) return []
  const buckets = new Array<number>(weeks).fill(0)
  const now = Date.now()

  for (const item of board.columns.PUBLISHED ?? []) {
    if (!item.publishedAt) continue
    const published = new Date(item.publishedAt).getTime()
    if (Number.isNaN(published)) continue
    const index = weeks - 1 - Math.floor((now - published) / WEEK)
    if (index >= 0 && index < weeks) buckets[index] += 1
  }

  return buckets
}

const severityIcon = {
  risk: AlertTriangle,
  warn: CalendarClock,
  info: Clock3,
} as const

export function OverviewPage({
  counts,
  activity,
  board,
  onNavigate,
  onOpenEditor,
}: {
  counts: ContentCounts | null
  activity: ActivityItem[]
  board: WorkflowBoardPayload | null
  onNavigate: (id: string) => void
  onOpenEditor: (collectionId: string) => void
}) {
  const metrics: {
    name: string
    icon: LucideIcon
    detail: string
    id: string
    total: number
    published: number
    share: number
  }[] = [
    { name: "Case studies", icon: FolderOpen, detail: "Evidence ready to share", id: "cases" },
    { name: "Publications", icon: BookOpen, detail: "Knowledge in the making", id: "publications" },
    { name: "Instruments", icon: Network, detail: "Methods in practice", id: "instruments" },
    { name: "Experts", icon: Users, detail: "Advisory & delivery network", id: "experts" },
  ].map((m) => {
    const bucket = counts?.byKind?.[m.id]
    const total = bucket?.total ?? 0
    const published = bucket?.byStatus?.PUBLISHED ?? 0
    return {
      ...m,
      total,
      published,
      share: total > 0 ? Math.round((published / total) * 100) : 0,
    }
  })

  const pipeline = [
    { status: "DRAFT", label: "Draft" },
    { status: "REVIEW", label: "In review" },
    { status: "APPROVED", label: "Approved" },
    { status: "SCHEDULED", label: "Scheduled" },
    { status: "PUBLISHED", label: "Published" },
    { status: "UNPUBLISHED", label: "Unpublished" },
    { status: "ARCHIVED", label: "Archived" },
  ] as const

  const pipelineCounts = pipeline.map(
    (step) => counts?.byStatus?.[step.status] ?? 0,
  )
  const pipelineMax = Math.max(1, ...pipelineCounts)

  const stats = [
    { label: "Records", value: counts?.total ?? 0 },
    { label: "Published", value: counts?.byStatus?.PUBLISHED ?? 0 },
    { label: "In review", value: counts?.byStatus?.REVIEW ?? 0 },
    { label: "Collections", value: collections.length },
  ]

  const attention = attentionQueue(board)
  const blocked = attention.filter((a) => a.severity !== "info").length
  const volume = publishedByWeek(board, 8)
  const volumeTotal = volume.reduce((sum, value) => sum + value, 0)

  return (
    <>
      <section className="pulse">
        <div className="pulse-copy">
          <div className="eyebrow">Good content. Lasting impact.</div>
          <h2>
            Your evidence, <em>connected.</em>
          </h2>
          <p>
            From the first draft to the published page — one place to hold the
            TerraMorph story and the proof behind it.
          </p>
          <Button
            className="pulse-link"
            variant="ghost"
            onClick={() => onNavigate("content")}
          >
            Explore your content
            <ArrowRight size={15} />
          </Button>
        </div>

        <div className="pulse-stats">
          {stats.map((s) => (
            <div className="pulse-stat" key={s.label}>
              <strong>{s.value}</strong>
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="connection-notice">
        <span className="notice-mark">
          <Database size={15} />
        </span>
        <p>
          <strong>Live workspace connected.</strong> Edits you save here are
          written to the content API and become available to the public site.
        </p>
      </div>

      <section className="panel attention-panel">
        <div className="panel-heading">
          <div>
            <Heading level={2}>Needs your decision</Heading>
            <p>
              {board === null
                ? "The workflow board has not loaded yet."
                : blocked > 0
                  ? `${blocked} ${blocked === 1 ? "record is" : "records are"} stuck in the pipeline.`
                  : "Nothing is blocked. The pipeline is clear."}
            </p>
          </div>
          <Button
            variant="ghost"
            className="text-link"
            onClick={() => onNavigate("workflow")}
          >
            Open board
            <ArrowRight size={13} />
          </Button>
        </div>

        {attention.length > 0 ? (
          <ul className="attention-list">
            {attention.slice(0, 5).map((item) => {
              const Icon = severityIcon[item.severity]
              return (
                <li
                  className={`attention-row is-${item.severity}`}
                  key={item.id}
                >
                  <span className="attention-mark" aria-hidden="true">
                    <Icon size={14} strokeWidth={1.6} />
                  </span>
                  <div className="attention-body">
                    <p className="attention-title">{item.title}</p>
                    <p className="attention-detail">{item.detail}</p>
                  </div>
                  <Badge tone={statusTone(item.status)}>
                    {statusLabel(item.status)}
                  </Badge>
                  <Button
                    variant="ghost"
                    className="attention-action"
                    onClick={() => onNavigate("workflow")}
                  >
                    Review
                    <ArrowRight size={13} />
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : board !== null ? (
          <Empty icon={CheckCircle2} title="Nothing needs you">
            Every record has an owner and a next step. New drafts, reviews and
            schedules will surface here.
          </Empty>
        ) : (
          <Empty icon={Workflow} title="Queue unavailable">
            Open the workflow board to see every record by status.
            <Button
              variant="ghost"
              className="text-link"
              onClick={() => onNavigate("workflow")}
            >
              Go to board
              <ArrowRight size={13} />
            </Button>
          </Empty>
        )}
      </section>

      <div className="section-label">
        <span>Content at a glance</span>
        <span className="live-label">
          <span className="complete-dot" />
          Live
        </span>
      </div>

      <div className="metric-grid">
        {metrics.map((m) => (
          <Button
            variant="ghost"
            className="metric-card"
            key={m.id}
            onClick={() => onNavigate(m.id)}
          >
            <div className="metric-top">
              <span>{m.name}</span>
              <m.icon size={17} strokeWidth={1.5} />
            </div>
            <strong className="metric-value">{m.total}</strong>
            <div className="metric-bottom">
              <span>
                {m.published} of {m.total} live
              </span>
              <ArrowUpRight size={14} />
            </div>
            <div
              className="metric-share"
              role="img"
              aria-label={`${m.share}% of ${m.name.toLowerCase()} published`}
            >
              <span style={{ width: `${m.share}%` }} />
            </div>
          </Button>
        ))}
      </div>

      <div className="dashboard-columns">
        <div className="content-column">
          <section className="panel collections-panel">
            <div className="panel-heading">
              <div>
                <Heading level={2}>Content collections</Heading>
                <p>The building blocks of your website.</p>
              </div>
              <Button
                variant="ghost"
                className="text-link"
                onClick={() => onNavigate("content")}
              >
                View all
                <ArrowRight size={14} />
              </Button>
            </div>

            <div className="collection-table">
              <div className="collection-table-head">
                <span>Collection</span>
                <span>Records</span>
                <span>Languages</span>
                <span />
              </div>
              {collections.slice(0, 5).map((c) => (
                <Button
                  variant="ghost"
                  className="collection-row"
                  key={c.id}
                  onClick={() => onNavigate(c.id)}
                >
                  <div className="collection-title">
                    <IconTile small icon={collectionIcons[c.id]} />
                    <div>
                      <strong>{c.name}</strong>
                      <span>{c.description}</span>
                    </div>
                  </div>
                  <span className="record-count">
                    {counts?.byKind?.[c.id]?.total ?? 0}
                  </span>
                  <ChevronRight size={15} />
                </Button>
              ))}
            </div>

            <div className="panel-foot">
              <LockKeyhole size={12} />
              <span>Records are read from the content API.</span>
            </div>
          </section>

          <section className="panel workflow-panel">
            <div className="panel-heading">
              <div>
                <Heading level={2}>Publishing pipeline</Heading>
                <p>A considered path from draft to public.</p>
              </div>
              <Workflow size={18} strokeWidth={1.5} />
            </div>

            <div className="pipeline-flow">
              {pipeline.map((step, index) => {
                const count = pipelineCounts[index]
                const share = Math.round((count / pipelineMax) * 100)
                return (
                  <Button
                    variant="ghost"
                    className={`pipeline-line tone-${statusTone(step.status)}`}
                    key={step.status}
                    onClick={() => onNavigate("workflow")}
                  >
                    <span className="pipeline-line-label">{step.label}</span>
                    <span className="pipeline-track" aria-hidden="true">
                      <span
                        className="pipeline-fill"
                        style={{ width: `${share}%` }}
                      />
                    </span>
                    <strong className="pipeline-line-value">{count}</strong>
                  </Button>
                )
              })}
            </div>

            <div className="pipeline-footer">
              {volumeTotal > 0 ? (
                <span className="pipeline-trend">
                  <Sparkline
                    values={volume}
                    label={`Publish dates of live records over the last ${volume.length} weeks`}
                  />
                  Live records by publish date · 8 weeks
                </span>
              ) : (
                <span>
                  <Clock3 size={13} />
                  Schedule publishes from any record
                </span>
              )}
              <Button
                variant="ghost"
                className="text-link"
                onClick={() => onNavigate("workflow")}
              >
                View workflow
                <ArrowRight size={13} />
              </Button>
            </div>
          </section>
        </div>

        <div className="right-column">
          <section className="panel activity-panel">
            <div className="panel-heading">
              <div>
                <Heading level={2}>Recent activity</Heading>
                <p>The audit trail, newest first.</p>
              </div>
              <Button
                variant="ghost"
                className="icon-button"
                aria-label="View activity log"
                onClick={() => onNavigate("activity")}
              >
                <ArrowUpRight size={16} />
              </Button>
            </div>

            {activity.length > 0 ? (
              <ul className="activity-list">
                {activity.slice(0, 8).map((a) => (
                  <li key={a.id}>
                    <span>{timeAgo(a.createdAt)}</span>
                    <div>
                      <p>{a.message}</p>
                      {a.user?.name && (
                        <p className="field-hint">{a.user.name}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty icon={Clock3} title="Your story starts here">
                Edits, reviews and publishing activity will appear here.
              </Empty>
            )}
          </section>

          <section className="publishing-card">
            <div className="publishing-card-title">
              <ShieldCheck size={18} strokeWidth={1.5} />
              <span>Publish with confidence</span>
            </div>
            <h2>
              A little care.
              <br />A stronger publication.
            </h2>
            <div className="checklist">
              {[
                "Add English and Arabic content",
                "Connect related evidence",
                "Verify sources and permissions",
                "Preview, review, then publish",
              ].map((s, i) => (
                <div key={s}>
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {s}
                </div>
              ))}
            </div>
            <Button variant="ghost" onClick={() => onOpenEditor("cases")}>
              Start a case study
              <ArrowUpRight size={14} />
            </Button>
          </section>
        </div>
      </div>

      <div className="network-strip">
        <div>
          <Users size={18} strokeWidth={1.5} />
          <span>
            <strong>Your network, in one place</strong>
            <span>Manage people, partnerships and learning.</span>
          </span>
        </div>
        {[
          { name: "Courses", id: "courses" },
          { name: "Experts", id: "experts" },
          { name: "Partners", id: "partners" },
        ].map((item) => (
          <Button
            variant="ghost"
            key={item.id}
            onClick={() => onNavigate(item.id)}
          >
            <span>{item.name}</span>
            <strong>{counts?.byKind?.[item.id]?.total ?? 0}</strong>
            <ArrowUpRight size={13} />
          </Button>
        ))}
      </div>
    </>
  )
}
