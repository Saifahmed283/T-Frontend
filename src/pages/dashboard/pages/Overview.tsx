import { useState } from "react"
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Database,
  Workflow,
  type LucideIcon,
} from "lucide-react"

import type { ContentCounts, WorkflowBoardPayload } from "@/lib/api"

import { Badge, Button, Heading, SegmentedControl } from "../ui"
import { Sparkline } from "../components/Sparkline"
import { AreaTrend, StatusDonut } from "../components/charts"
import {
  attentionQueue,
  kpiSummary,
  publishActivity,
  statusDistribution,
} from "../analytics"
import { useDashboardLang } from "../i18n"
import { Empty, statusLabel, statusTone } from "../shared"

/* Overview is a decision console, not a tour.
 *
 * It answers one question — what needs my attention now? — then backs that up
 * with the numbers and the movement that explains them. Anything that merely
 * described the workspace (or duplicated a link available in the sidebar) has
 * been removed; every remaining figure still comes from the real content API. */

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

const RANGE_DAYS = { "7d": 7, "14d": 14, "30d": 30 } as const
type Range = keyof typeof RANGE_DAYS

export function OverviewPage({
  counts,
  board,
  onNavigate,
}: {
  counts: ContentCounts | null
  board: WorkflowBoardPayload | null
  onNavigate: (id: string) => void
}) {
  const [range, setRange] = useState<Range>("14d")
  const { t, pick, lang } = useDashboardLang()

  const rangeOptions = [
    { value: "7d", label: t("overview.range7") },
    { value: "14d", label: t("overview.range14") },
    { value: "30d", label: t("overview.range30") },
  ] as const

  const attention = attentionQueue(board, Date.now(), lang)
  const blocked = attention.filter((a) => a.severity !== "info").length
  const kpis = kpiSummary(counts, board, attention, lang)
  const series = publishActivity(board, RANGE_DAYS[range], Date.now(), lang)
  const publishTotal = series.reduce((sum, point) => sum + point.value, 0)
  const publishTrend = publishActivity(board, 7, Date.now(), lang).map(
    (point) => point.value,
  )
  const slices = statusDistribution(counts, board, lang)

  const attentionSubtitle =
    board === null
      ? t("overview.boardPending")
      : blocked > 0
        ? t("overview.stuck", { n: blocked })
        : t("overview.clear")

  const total = counts?.total ?? 0

  return (
    <>
      {/* Headline numbers and the one thing worth reacting to. */}
      <section className="analytics-hero">
        <span className="analytics-hero__glow" aria-hidden="true" />
        <div className="analytics-hero__top">
          <div className="analytics-hero__copy">
            <div className="analytics-hero__eyebrow">
              <span className="live-dot" aria-hidden="true" />
              {t("overview.eyebrow")}
            </div>
            <h2>{t("overview.title")}</h2>
            <p>{attentionSubtitle}</p>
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
                  ? t("overview.connecting")
                  : blocked > 0
                    ? t("overview.needReview", { n: blocked })
                    : t("overview.allCaughtUp")}
              </strong>
              <span>{t("overview.pipelineHealth")}</span>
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
                      label={pick(
                        "Publish trend over the last 7 days",
                        "اتجاه النشر خلال آخر ٧ أيام",
                      )}
                    />
                  </span>
                ) : (
                  <span
                    className="kpi-card__bar"
                    role="img"
                    aria-label={pick(
                      `${share}% of all records`,
                      `${share}% من إجمالي السجلات`,
                    )}
                  >
                    <span style={{ width: `${share}%` }} />
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* The queue is the primary action surface, so it sits above the charts. */}
      <section className="panel attention-panel attention-panel--lead">
        <div className="panel-heading">
          <div>
            <Heading level={2}>{t("overview.decisions")}</Heading>
            <p>{t("overview.decisionsHint")}</p>
          </div>
          <Button
            variant="ghost"
            className="text-link"
            onClick={() => onNavigate("workflow")}
          >
            {t("overview.openBoard")}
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
                    {statusLabel(item.status, lang)}
                  </Badge>
                  <Button
                    variant="ghost"
                    className="attention-action"
                    onClick={() => onNavigate("workflow")}
                  >
                    {t("overview.review")}
                    <ArrowRight size={13} />
                  </Button>
                </li>
              )
            })}
          </ul>
        ) : board !== null ? (
          <Empty icon={CheckCircle2} title={t("overview.nothing")}>
            {t("overview.nothingBody")}
          </Empty>
        ) : (
          <Empty icon={Workflow} title={t("overview.queueUnavailable")}>
            {t("overview.queueBody")}
            <Button
              variant="ghost"
              className="text-link"
              onClick={() => onNavigate("workflow")}
            >
              {t("overview.goToBoard")}
              <ArrowRight size={13} />
            </Button>
          </Empty>
        )}
      </section>

      {/* Supporting context: why the queue looks the way it does. */}
      <div className="section-label">
        <span>{t("overview.moving")}</span>
        <span className="live-label">
          <span className="complete-dot" />
          {t("overview.live")}
        </span>
      </div>

      <div className="analytics-grid analytics-grid--primary">
        <section className="panel chart-panel chart-panel--wide">
          <div className="chart-panel__head">
            <div>
              <Heading level={2}>{t("overview.publishing")}</Heading>
              <p>
                {t("overview.publishingBody", {
                  total: publishTotal,
                  days: RANGE_DAYS[range],
                })}
              </p>
            </div>
            <SegmentedControl
              label={pick(
                "Publishing activity date range",
                "النطاق الزمني لنشاط النشر",
              )}
              options={rangeOptions.map((o) => ({ ...o }))}
              value={range}
              onChange={setRange}
            />
          </div>
          <div className="chart-panel__body">
            {board === null ? (
              <Empty icon={Workflow} title={t("overview.boardNotLoaded")}>
                {t("overview.boardBody")}
              </Empty>
            ) : publishTotal === 0 ? (
              <Empty icon={CalendarClock} title={t("overview.noPublishes")}>
                {t("overview.noPublishesBody")}
              </Empty>
            ) : (
              <AreaTrend
                data={series}
                label={pick(
                  `Published records per day over the last ${RANGE_DAYS[range]} days`,
                  `السجلات المنشورة يومياً خلال آخر ${RANGE_DAYS[range]} يوماً`,
                )}
              />
            )}
          </div>
          <div className="chart-panel__foot">
            <span>
              <span className="legend-dot legend-dot--gold" />{" "}
              {t("overview.publishedRecords")}
            </span>
            <Button
              variant="ghost"
              className="text-link"
              onClick={() => onNavigate("workflow")}
            >
              {t("overview.openWorkflow")}
              <ArrowRight size={13} />
            </Button>
          </div>
        </section>

        <section className="panel chart-panel">
          <div className="chart-panel__head">
            <div>
              <Heading level={2}>{t("overview.statusMix")}</Heading>
              <p>{t("overview.statusMixBody")}</p>
            </div>
          </div>
          <div className="chart-panel__body chart-panel__body--donut">
            {slices.length > 0 ? (
              <StatusDonut
                data={slices}
                label={pick(
                  "Distribution of records by publishing status",
                  "توزيع السجلات حسب حالة النشر",
                )}
              />
            ) : (
              <Empty icon={Database} title={t("overview.noRecords")}>
                {t("overview.noRecordsBody")}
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
    </>
  )
}
