import { useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Database,
  LockKeyhole,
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
import { Badge, Button, Heading, SegmentedControl } from "../ui"
import { Sparkline } from "../components/Sparkline"
import { ActivityBars, AreaTrend, StatusDonut } from "../components/charts"
import {
  activityByDay,
  attentionQueue,
  collectionHealth,
  kpiSummary,
  publishActivity,
  statusDistribution,
} from "../analytics"
import {
  collectionIcons,
  Empty,
  IconTile,
  statusLabel,
  statusTone,
  timeAgo,
} from "../shared"

/* Overview — the heart of the workspace.

   Reading order is deliberate: a live pulse of the numbers, then how the
   pipeline is moving, then what the collection health looks like, then what
   needs a human, then the audit trail. Every figure is read from the content
   API or derived from the workflow board; nothing here is illustrative. */

const severityIcon = {
  risk: AlertTriangle,
  warn: CalendarClock,
  info: Clock3,
} as const

const kpiIcon: Record<string, LucideIcon> = {
  records: Database,
  published: CheckCircle2,
  review: Clock3,
  decisions: AlertTriangle,
}

const rangeOptions = [
  { value: "7d", label: "7 days" },
  { value: "14d", label: "14 days" },
  { value: "30d", label: "30 days" },
] as const

type Range = (typeof rangeOptions)[number]["value"]

const RANGE_DAYS: Record<Range, number> = { "7d": 7, "14d": 14, "30d": 30 }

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
  const [range, setRange] = useState<Range>("14d")

  const attention = attentionQueue(board)
  const blocked = attention.filter((a) => a.severity !== "info").length
  const kpis = kpiSummary(counts, board, attention)
  const series = publishActivity(board, RANGE_DAYS[range])
  const publishTotal = series.reduce((sum, point) => sum + point.value, 0)
  const publishTrend = publishActivity(board, 7).map((point) => point.value)
  const slices = statusDistribution(counts, board)
  const health = collectionHealth(counts, collections)
  const activitySeries = activityByDay(activity, 14)

  const attentionSubtitle =
    board === null
      ? "The workflow board has not loaded yet."
      : blocked > 0
        ? `${blocked} ${blocked === 1 ? "record is" : "records are"} stuck in the pipeline.`
        : "Nothing is blocked. The pipeline is clear."

  const total = counts?.total ?? 0

  return (
    <>
      {/* ---------------------------------------------------------------- */}
      {/* Live pulse + headline numbers                                     */}
      {/* ---------------------------------------------------------------- */}
      <section className="analytics-hero">
        <span className="analytics-hero__glow" aria-hidden="true" />
        <div className="analytics-hero__top">
          <div className="analytics-hero__copy">
            <div className="analytics-hero__eyebrow">
              <span className="live-dot" aria-hidden="true" />
              Live workspace <span>/</span> Content operations
            </div>
            <h2>
              Your evidence, <em>connected.</em>
            </h2>
            <p>
              From the first draft to the published page — one place to hold the
              TerraMorph story and the proof behind it.
            </p>
          </div>
          <div
            className={`hero-chip ${blocked > 0 ? "is-attention" : "is-clear"}`}
          >
            <span className="hero-chip__icon" aria-hidden="true">
              {blocked > 0 ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
            </span>
            <span>
              <strong>
                {board === null
                  ? "Connecting…"
                  : blocked > 0
                    ? `${blocked} need${blocked === 1 ? "s" : ""} your review`
                    : "All caught up"}
              </strong>
              <span>
                {board === null
                  ? "Reading the workflow board"
                  : "Pipeline health at a glance"}
              </span>
            </span>
          </div>
        </div>

        <div className="kpi-grid">
          {kpis.map((kpi) => {
            const Icon = kpiIcon[kpi.id] ?? Database
            const share = total > 0 ? Math.round((kpi.value / total) * 100) : 0
            return (
              <div className={`kpi-card kpi-card--${kpi.tone}`} key={kpi.id}>
                <div className="kpi-card__top">
                  <span className="kpi-card__label">{kpi.label}</span>
                  <span className="kpi-card__icon" aria-hidden="true">
                    <Icon size={16} strokeWidth={1.7} />
                  </span>
                </div>
                <strong className="kpi-card__value">{kpi.value}</strong>
                <span className="kpi-card__hint">{kpi.hint}</span>
                {kpi.id === "published" && publishTrend.some((v) => v > 0) ? (
                  <span className="kpi-card__spark" aria-hidden="true">
                    <Sparkline
                      values={publishTrend}
                      width={96}
                      height={28}
                      tone="gold"
                      label="Publish trend over the last 7 days"
                    />
                  </span>
                ) : (
                  <span
                    className="kpi-card__bar"
                    role="img"
                    aria-label={`${share}% of all records`}
                  >
                    <span style={{ width: `${share}%` }} />
                  </span>
                )}
              </div>
            )
          })}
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

      {/* ---------------------------------------------------------------- */}
      {/* Movement                                                          */}
      {/* ---------------------------------------------------------------- */}
      <div className="section-label">
        <span>How your content is moving</span>
        <span className="live-label">
          <span className="complete-dot" />
          Live
        </span>
      </div>

      <div className="analytics-grid analytics-grid--primary">
        <section className="panel chart-panel chart-panel--wide">
          <div className="chart-panel__head">
            <div>
              <Heading level={2}>Publishing activity</Heading>
              <p>
                Records going live by publish date · {publishTotal} in the last{" "}
                {RANGE_DAYS[range]} days
              </p>
            </div>
            <SegmentedControl
              label="Publishing activity date range"
              options={rangeOptions.map((o) => ({ ...o }))}
              value={range}
              onChange={setRange}
            />
          </div>
          <div className="chart-panel__body">
            {board === null ? (
              <Empty icon={Workflow} title="Board not loaded">
                Publishing activity appears once the workflow board responds.
              </Empty>
            ) : publishTotal === 0 ? (
              <Empty icon={CalendarClock} title="No publishes in this window">
                Choose a longer range, or publish a record from the workflow
                board.
              </Empty>
            ) : (
              <AreaTrend
                data={series}
                label={`Published records per day over the last ${RANGE_DAYS[range]} days`}
              />
            )}
          </div>
          <div className="chart-panel__foot">
            <span>
              <span className="legend-dot legend-dot--gold" /> Published records
            </span>
            <Button
              variant="ghost"
              className="text-link"
              onClick={() => onNavigate("workflow")}
            >
              Open workflow
              <ArrowRight size={13} />
            </Button>
          </div>
        </section>

        <section className="panel chart-panel">
          <div className="chart-panel__head">
            <div>
              <Heading level={2}>Status mix</Heading>
              <p>Where every record currently sits.</p>
            </div>
          </div>
          <div className="chart-panel__body chart-panel__body--donut">
            {slices.length > 0 ? (
              <StatusDonut
                data={slices}
                label="Distribution of records by publishing status"
              />
            ) : (
              <Empty icon={Database} title="No records yet">
                Status distribution will appear as content is added.
              </Empty>
            )}
          </div>
          {slices.length > 0 && (
            <ul className="chart-legend">
              {slices.slice(0, 5).map((slice) => (
                <li className="chart-legend__item" key={slice.status}>
                  <span className={`legend-dot legend-dot--${slice.tone}`} />
                  <span className="chart-legend__label">{slice.label}</span>
                  <strong className="chart-legend__value">{slice.value}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Collection health + decisions                                     */}
      {/* ---------------------------------------------------------------- */}
      <div className="analytics-grid analytics-grid--secondary">
        <section className="panel chart-panel">
          <div className="chart-panel__head">
            <div>
              <Heading level={2}>Collection health</Heading>
              <p>Share of records published, by collection.</p>
            </div>
            <Button
              variant="ghost"
              className="text-link"
              onClick={() => onNavigate("content")}
            >
              All content
              <ArrowRight size={13} />
            </Button>
          </div>
          <div className="chart-panel__body">
            <ul className="health-list">
              {health.slice(0, 6).map((row) => (
                <li className="health-row" key={row.id}>
                  <button
                    type="button"
                    className="health-row__top"
                    onClick={() => onNavigate(row.id)}
                  >
                    <span className="health-row__title">
                      <IconTile small icon={collectionIcons[row.id]} />
                      {row.name}
                    </span>
                    <span className="health-row__value">
                      {row.published}/{row.total}
                      <small>{row.share}%</small>
                    </span>
                  </button>
                  <span
                    className="health-track"
                    role="img"
                    aria-label={`${row.share}% of ${row.name.toLowerCase()} published`}
                  >
                    <span style={{ width: `${row.share}%` }} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="chart-panel__foot">
            <LockKeyhole size={12} />
            <span>Read from the content API.</span>
          </div>
        </section>

        <section className="panel attention-panel">
          <div className="panel-heading">
            <div>
              <Heading level={2}>Needs your decision</Heading>
              <p>{attentionSubtitle}</p>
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
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Collections + audit trail                                         */}
      {/* ---------------------------------------------------------------- */}
      <div className="analytics-grid analytics-grid--tertiary">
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
              <span>Published</span>
              <span />
            </div>
            {collections.slice(0, 6).map((c) => {
              const bucket = counts?.byKind?.[c.id]
              return (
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
                  <span className="record-count">{bucket?.total ?? 0}</span>
                  <span className="record-count">
                    {bucket?.byStatus?.PUBLISHED ?? 0}
                  </span>
                  <ChevronRight size={15} />
                </Button>
              )
            })}
          </div>
        </section>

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

          {activity.length > 0 && (
            <div className="activity-chart">
              <ActivityBars
                data={activitySeries}
                label="Recorded activity per day over the last 14 days"
              />
            </div>
          )}

          {activity.length > 0 ? (
            <ul className="activity-list">
              {activity.slice(0, 6).map((a) => (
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
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Brand touches                                                     */}
      {/* ---------------------------------------------------------------- */}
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
