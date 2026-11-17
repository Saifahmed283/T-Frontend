import { useCallback, useEffect, useState } from "react"
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  FileText,
  Inbox,
  Paperclip,
  Trash2,
  X,
  XCircle,
} from "lucide-react"

import type {
  Submission,
  SubmissionAttachment,
  SubmissionKind,
  SubmissionStatus,
} from "@/lib/api"
import { api } from "@/lib/api"
import { useSubmissions } from "../hooks/useSubmissions"
import { messageForError } from "@/lib/messages"
import { useRealtimeEvent } from "@/lib/realtime"
import { useToastActions } from "../ui"
import { Pagination } from "../components/Pagination"
import { SkeletonRegion, SkeletonRows } from "@/components/ui"
import { Badge, Button, Field, Heading, Modal, Textarea } from "../ui"
import { useDashboardLang } from "../i18n"
import { Empty, timeAgo } from "../shared"

const statusOrder: SubmissionStatus[] = [
  "NEW",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "ARCHIVED",
]

const statusTone: Record<
  SubmissionStatus,
  "neutral" | "warning" | "success" | "brand"
> = {
  NEW: "brand",
  IN_REVIEW: "warning",
  APPROVED: "success",
  REJECTED: "neutral",
  ARCHIVED: "neutral",
}

/* Mirrors the server's state machine so the UI never offers a decision the API
   would reject. The server remains the source of truth. */
const transitions: Record<SubmissionStatus, SubmissionStatus[]> = {
  NEW: ["IN_REVIEW", "REJECTED", "ARCHIVED"],
  IN_REVIEW: ["APPROVED", "REJECTED", "ARCHIVED"],
  APPROVED: ["ARCHIVED"],
  REJECTED: ["IN_REVIEW", "ARCHIVED"],
  ARCHIVED: ["IN_REVIEW"],
}

const transitionIcon: Partial<Record<SubmissionStatus, typeof CheckCircle2>> = {
  IN_REVIEW: Clock3,
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
  ARCHIVED: Archive,
  NEW: ArrowRight,
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function decisionField(target: SubmissionStatus): "note" | "reason" | null {
  if (target === "IN_REVIEW" || target === "APPROVED") return "note"
  if (target === "REJECTED") return "reason"
  return null
}

function PayloadFields({ payload }: { payload: unknown }) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null
  const entries = Object.entries(payload as Record<string, unknown>)
  if (entries.length === 0) return null
  return (
    <div className="detail-payload">
      {entries.map(([key, value]) => (
        <div className="detail-payload__row" key={key}>
          <span>{key.replace(/([a-z])([A-Z])/g, "$1 $2")}</span>
          <strong>
            {value === null || value === undefined
              ? "—"
              : typeof value === "object"
                ? JSON.stringify(value)
                : String(value)}
          </strong>
        </div>
      ))}
    </div>
  )
}

export function SubmissionsPage({ isAdmin }: { isAdmin: boolean }) {
  const {
    items,
    loading,
    kind,
    setKind,
    status,
    setStatus,
    page,
    setPage,
    totalPages,
    reload,
  } = useSubmissions(isAdmin)

  const { t, lang } = useDashboardLang()

  const kindLabel = (k: SubmissionKind) => t(`kind.${k}`)
  const statusLabel = (s: SubmissionStatus) => t(`status.${s}`)
  const timestamp = (iso: string) =>
    new Date(iso).toLocaleString(lang === "ar" ? "ar-EG" : "en-GB")

  const [stats, setStats] = useState<Record<string, number>>({})
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailItem, setDetailItem] = useState<Submission | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [decisionTarget, setDecisionTarget] = useState<SubmissionStatus | null>(null)
  const [note, setNote] = useState("")
  const [reason, setReason] = useState("")
  const [statusBusy, setStatusBusy] = useState<string | null>(null)
  const [deleteBusy, setDeleteBusy] = useState<string | null>(null)
  const [exportBusy, setExportBusy] = useState(false)
  const [viewer, setViewer] = useState<{
    submissionId: string
    attachment: SubmissionAttachment
  } | null>(null)

  const { success, error: toastError } = useToastActions()

  const reloadStats = useCallback(() => {
    if (isAdmin) {
      void api.submissionStats().then(setStats).catch(() => {})
    }
  }, [isAdmin])

  useEffect(() => {
    reloadStats()
  }, [reloadStats])

  useRealtimeEvent(
    ["submissions"],
    () => {
      if (detailOpen || statusBusy || deleteBusy) return
      void reload()
      reloadStats()
    },
    250,
  )

  if (!isAdmin) {
    return (
      <section className="panel">
        <Empty icon={Inbox} title={t("submissions.private")}>
          {t("submissions.privateBody")}
        </Empty>
      </section>
    )
  }

  const openDetail = async (s: (typeof items)[number]) => {
    setDetailItem(s)
    setDetailOpen(true)
    setDetailLoading(true)
    setDecisionTarget(null)
    setNote("")
    setReason("")
    try {
      const full = await api.submissionGet(s.id)
      setDetailItem(full)
    } catch (e) {
      const { message } = messageForError(e, lang)
      toastError(message)
    } finally {
      setDetailLoading(false)
    }
  }

  const closeDetail = () => {
    setDetailOpen(false)
    setViewer(null)
    setDecisionTarget(null)
  }

  const applyDecision = async () => {
    if (!detailItem || !decisionTarget) return
    const field = decisionField(decisionTarget)
    if (field === "note" && note.trim().length < 3) {
      toastError(t("submissions.noteRequired"))
      return
    }
    if (field === "reason" && reason.trim().length < 3) {
      toastError(t("submissions.reasonRequired"))
      return
    }

    setStatusBusy(detailItem.id)
    try {
      const updated = await api.submissionDecide(detailItem.id, {
        status: decisionTarget,
        ...(field === "note" ? { note: note.trim() } : {}),
        ...(field === "reason" ? { reason: reason.trim() } : {}),
      })
      setDetailItem(updated)
      setDecisionTarget(null)
      setNote("")
      setReason("")
      await reload()
      setStats(await api.submissionStats())
      success(
        t("submissions.decisionSuccess", {
          status: statusLabel(decisionTarget).toLowerCase(),
        }),
        decisionTarget === "APPROVED" && updated.expertId
          ? t("submissions.expertCreated")
          : undefined,
      )
    } catch (e) {
      const { message } = messageForError(e, lang)
      toastError(message)
    } finally {
      setStatusBusy(null)
    }
  }

  const doDelete = async () => {
    if (!detailItem) return
    setDeleteBusy(detailItem.id)
    try {
      await api.submissionDelete(detailItem.id)
      closeDetail()
      await reload()
      setStats(await api.submissionStats())
      success(t("submissions.deleted"))
    } catch (e) {
      const { message } = messageForError(e, lang)
      toastError(message)
    } finally {
      setDeleteBusy(null)
    }
  }

  const exportCsv = async () => {
    setExportBusy(true)
    try {
      /* The API caps pageSize at 100, so walk every page rather than asking
         for one oversized page (which the server rejects with a 400). */
      const all: Submission[] = []
      let page = 1
      let totalPages = 1
      do {
        const res = await api.submissions({ kind, status, page, pageSize: 100 })
        all.push(...res.items)
        totalPages = res.pagination.totalPages
        page += 1
      } while (page <= totalPages)

      if (all.length === 0) {
        toastError(t("submissions.noMatch"))
        return
      }
      const headers = ["ID", "Kind", "Status", "Name", "Email", "Message", "Source", "Created At"]
      const rows = all.map((s) => [
        s.id,
        kindLabel(s.kind),
        statusLabel(s.status),
        s.name ?? "",
        s.email ?? "",
        (s.message ?? "").replace(/\n/g, " "),
        s.source ?? "",
        s.createdAt,
      ])
      const csv = [headers.join(","), ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))].join("\n")
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `submissions-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      URL.revokeObjectURL(url)
      success(t("submissions.exported"))
    } catch (e) {
      const { message } = messageForError(e, lang)
      toastError(message)
    } finally {
      setExportBusy(false)
    }
  }

  const allCount = statusOrder.reduce((sum, st) => sum + (stats[st] ?? 0), 0)

  return (
    <section className="panel submissions-panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("submissions.title")}</Heading>
          <p>{t("submissions.subtitle")}</p>
        </div>
        <div className="panel-heading-actions">
          <Button variant="secondary" onClick={exportCsv} disabled={exportBusy}>
            {exportBusy ? t("submissions.exporting") : <Download size={15} />}
          </Button>
        </div>
      </div>

      <div className="status-tabs">
        <Button
          variant="ghost"
          className={status === undefined ? "selected" : ""}
          onClick={() => setStatus(undefined)}
        >
          {t("submissions.all")} <span>{allCount || 0}</span>
        </Button>
        {statusOrder.map((st) => (
          <Button
            key={st}
            variant="ghost"
            className={status === st ? "selected" : ""}
            onClick={() => setStatus(st)}
          >
            {statusLabel(st)} <span>{stats[st] ?? 0}</span>
          </Button>
        ))}
      </div>

      {loading && items.length === 0 ? (
        <SkeletonRegion label={t("submissions.loading")}>
          <SkeletonRows rows={6} />
        </SkeletonRegion>
      ) : items.length === 0 ? (
        <Empty icon={Inbox} title={t("submissions.empty")}>
          {t("submissions.emptyBody")}
        </Empty>
      ) : (
        <ul className="submission-list" aria-busy={loading}>
          {items.map((s) => (
            <li key={s.id}>
              <button type="button" className="submission-row" onClick={() => void openDetail(s)}>
                <span className="submission-row__avatar">
                  {(s.name ?? "A").slice(0, 1).toUpperCase()}
                </span>
                <span className="submission-row__main">
                  <strong>{s.name ?? t("submissions.anonymous")}</strong>
                  <span>{s.email ?? "—"}</span>
                </span>
                <Badge>{kindLabel(s.kind)}</Badge>
                <Badge tone={statusTone[s.status]}>{statusLabel(s.status)}</Badge>
                <span className="submission-row__message">{s.message ?? "—"}</span>
                <span className="submission-row__time">{timeAgo(s.createdAt, lang)}</span>
                <ChevronRight size={15} className="submission-row__chevron" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        disabled={loading}
      />

      {detailOpen && detailItem && (
        <Modal
          title={`${kindLabel(detailItem.kind)} — ${detailItem.name ?? t("submissions.anonymous")}`}
          onClose={closeDetail}
          wide
        >
          {detailLoading ? (
            <div className="modal-body">
              <SkeletonRows rows={8} />
            </div>
          ) : (
            <div className="modal-body submission-detail">
              <div className="submission-detail__meta">
                <Field label={t("submissions.status")}>
                  <Badge tone={statusTone[detailItem.status]}>
                    {statusLabel(detailItem.status)}
                  </Badge>
                </Field>
                <Field label={t("submissions.email")}>
                  <p className="text-sm">{detailItem.email ?? "—"}</p>
                </Field>
                <Field label={t("submissions.source")}>
                  <p className="text-sm">{detailItem.source ?? "—"}</p>
                </Field>
                <Field label={t("submissions.received")}>
                  <p className="text-sm">{timestamp(detailItem.createdAt)}</p>
                </Field>
                {detailItem.reviewedAt && (
                  <Field label={t("submissions.lastDecision")}>
                    <p className="text-sm">
                      {timestamp(detailItem.reviewedAt)}
                      {detailItem.decisionNote || detailItem.rejectionReason
                        ? ` — ${detailItem.decisionNote || detailItem.rejectionReason}`
                        : ""}
                    </p>
                  </Field>
                )}
                {detailItem.expertId && (
                  <Field label={t("submissions.expertRecord")}>
                    <p className="text-sm">{t("submissions.expertLinked")}</p>
                  </Field>
                )}
              </div>

              <Field label={t("submissions.message")}>
                <p className="whitespace-pre-wrap text-sm">{detailItem.message ?? "—"}</p>
              </Field>

              <PayloadFields payload={detailItem.payload} />

              {detailItem.attachments.length > 0 && (
                <section className="submission-section">
                  <div className="submission-section__head">
                    <Paperclip size={14} />
                    <Heading level={3}>{t("submissions.attachments")}</Heading>
                    <span>{detailItem.attachments.length}</span>
                  </div>
                  <ul className="attachment-list">
                    {detailItem.attachments.map((attachment) => {
                      const isPdf = attachment.mimeType === "application/pdf"
                      const url = api.submissionAttachmentUrl(detailItem.id, attachment.id)
                      return (
                        <li className="attachment-card" key={attachment.id}>
                          <span className={`attachment-card__tile ${isPdf ? "is-pdf" : ""}`}>
                            <FileText size={18} />
                          </span>
                          <span className="attachment-card__body">
                            <strong>{attachment.filename}</strong>
                            <span>
                              {attachment.kind === "CV"
                                ? t("submissions.cv")
                                : t("submissions.document")}{" "}
                              · {formatSize(attachment.size)}
                            </span>
                          </span>
                          {isPdf ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() =>
                                setViewer({
                                  submissionId: detailItem.id,
                                  attachment,
                                })
                              }
                            >
                              <Eye size={14} /> {t("submissions.viewCv")}
                            </Button>
                          ) : (
                            <a
                              className="button button-secondary px-3 py-1.5 text-sm"
                              href={url}
                              download={attachment.filename}
                            >
                              <Download size={14} /> {t("submissions.download")}
                            </a>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              {detailItem.notes.length > 0 && (
                <section className="submission-section">
                  <div className="submission-section__head">
                    <Clock3 size={14} />
                    <Heading level={3}>{t("submissions.decisionTrail")}</Heading>
                    <span>{detailItem.notes.length}</span>
                  </div>
                  <ol className="decision-trail">
                    {detailItem.notes.map((entry) => (
                      <li key={entry.id}>
                        <span
                          className={`decision-trail__mark ${entry.toStatus === "REJECTED" ? "is-rejected" : ""}`}
                        >
                          {entry.toStatus === "REJECTED" ? (
                            <XCircle size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                        </span>
                        <div>
                          <p>
                            <strong>{entry.author?.name ?? t("submissions.system")}</strong>
                            {lang === "ar" ? " نقل " : " moved "}
                            <Badge tone={statusTone[entry.fromStatus ?? "NEW"]}>
                              {statusLabel((entry.fromStatus ?? "NEW") as SubmissionStatus)}
                            </Badge>
                            {lang === "ar" ? " ← " : " → "}
                            <Badge tone={statusTone[entry.toStatus ?? "NEW"]}>
                              {statusLabel((entry.toStatus ?? "NEW") as SubmissionStatus)}
                            </Badge>
                          </p>
                          <p className="decision-trail__body">{entry.body}</p>
                          <time>{timestamp(entry.createdAt)}</time>
                        </div>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
            </div>
          )}

          <div className="modal-foot submission-decision">
            {decisionTarget ? (
              <div className="decision-form">
                <div className="decision-form__head">
                  <div>
                    <Heading level={3}>
                      {decisionTarget === "REJECTED"
                        ? t("submissions.confirmRejection")
                        : t("submissions.confirmAction", {
                            action: statusLabel(decisionTarget).toLowerCase(),
                          })}
                    </Heading>
                    <p>
                      {decisionField(decisionTarget) === "reason"
                        ? t("submissions.reasonBody")
                        : t("submissions.noteBody")}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDecisionTarget(null)}
                    aria-label={t("submissions.cancelDecision")}
                  >
                    <X size={15} />
                  </Button>
                </div>
                <Field
                  label={
                    decisionField(decisionTarget) === "reason"
                      ? t("submissions.rejectionReason")
                      : t("submissions.reviewNote")
                  }
                  required
                  hint={
                    decisionField(decisionTarget) === "reason"
                      ? t("submissions.reasonHint")
                      : t("submissions.noteHint")
                  }
                >
                  <Textarea
                    rows={3}
                    value={decisionField(decisionTarget) === "reason" ? reason : note}
                    onChange={(event) =>
                      decisionField(decisionTarget) === "reason"
                        ? setReason(event.target.value)
                        : setNote(event.target.value)
                    }
                    placeholder={
                      decisionField(decisionTarget) === "reason"
                        ? t("submissions.reasonPlaceholder")
                        : t("submissions.notePlaceholder")
                    }
                  />
                </Field>
                <div className="decision-form__actions">
                  <Button variant="ghost" onClick={() => setDecisionTarget(null)}>
                    {t("submissions.cancel")}
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => void applyDecision()}
                    disabled={statusBusy === detailItem.id}
                  >
                    {statusBusy === detailItem.id
                      ? t("submissions.applying")
                      : decisionTarget === "REJECTED"
                        ? t("submissions.reject")
                        : t("submissions.confirmAction", {
                            action: statusLabel(decisionTarget).toLowerCase(),
                          })}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="decision-actions">
                <div className="decision-actions__buttons">
                  {transitions[detailItem.status].map((target) => {
                    const Icon = transitionIcon[target] ?? ArrowRight
                    return (
                      <Button
                        key={target}
                        variant={
                          target === "APPROVED"
                            ? "primary"
                            : target === "REJECTED"
                              ? "ghost"
                              : "secondary"
                        }
                        className={target === "REJECTED" ? "text-danger" : ""}
                        onClick={() => {
                          setDecisionTarget(target)
                          setNote("")
                          setReason("")
                        }}
                      >
                        <Icon size={14} /> {statusLabel(target)}
                      </Button>
                    )
                  })}
                  {transitions[detailItem.status].length === 0 && (
                    <span className="decision-actions__done">
                      <CheckCircle2 size={14} /> {t("submissions.noAction")}
                    </span>
                  )}
                </div>
                <div className="decision-actions__danger">
                  <Button variant="ghost" onClick={closeDetail}>
                    <X size={15} /> {t("submissions.close")}
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-danger"
                    disabled={deleteBusy === detailItem.id}
                    onClick={() => void doDelete()}
                    aria-label={t("submissions.delete")}
                  >
                    {deleteBusy === detailItem.id ? (
                      t("submissions.deleting")
                    ) : (
                      <Trash2 size={15} />
                    )}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {viewer && (
        <Modal
          title={t("submissions.viewerTitle", { name: viewer.attachment.filename })}
          onClose={() => setViewer(null)}
          wide
        >
          <div className="pdf-viewer">
            <div className="pdf-viewer__bar">
              <span>
                <AlertCircle size={13} /> {t("submissions.privateDoc")}
              </span>
              <a
                className="button button-ghost px-3 py-1.5 text-sm"
                href={api.submissionAttachmentUrl(
                  viewer.submissionId,
                  viewer.attachment.id,
                )}
                target="_blank"
                rel="noreferrer"
              >
                {t("submissions.openNewTab")}
              </a>
            </div>
            <iframe
              title={t("submissions.cvTitle", { name: viewer.attachment.filename })}
              src={api.submissionAttachmentUrl(
                viewer.submissionId,
                viewer.attachment.id,
              )}
            />
          </div>
        </Modal>
      )}
    </section>
  )
}
