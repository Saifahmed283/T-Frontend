import { useState } from "react"
import {
  ArrowRight,
  GripVertical,
  Info,
  LockKeyhole,
  Workflow as WorkflowIcon,
} from "lucide-react"

import {
  api,
  type ContentItem,
  type ContentStatus,
  type WorkflowBoardPayload,
} from "@/lib/api"

import { Badge, Button, Heading, Modal, useToastActions } from "../ui"
import {
  collectionIdByKind,
  statusLabel,
  statusOrder,
  statusTone,
  timeAgo,
} from "../shared"
import { useDashboardLang } from "../i18n"
import {
  checkTransition,
  getStateGuide,
  type TransitionCheck,
} from "../workflow-transitions"

/* Workflow — a live kanban of every record, grouped by where it sits in the
   publishing path. Records can be dragged between states; the drop opens a
   window explaining exactly what that state does before anything is written.

   The server's transition map (mirrored in api.ts) stays authoritative. The UI
   pre-checks it so a move is either visibly allowed or visibly explained — it
   never silently offers a transition the backend would reject. */

type PendingMove = { item: ContentItem; to: ContentStatus }

export function WorkflowPage({
  board,
  onOpenItem,
  isApprover,
  onChanged,
}: {
  board: WorkflowBoardPayload | null
  onOpenItem: (item: ContentItem) => void
  isApprover: boolean
  onChanged: () => void
}) {
  const { t, lang, errorMessage } = useDashboardLang()
  const [dragging, setDragging] = useState<string | null>(null)
  const [dragOver, setDragOver] = useState<ContentStatus | null>(null)
  const [pending, setPending] = useState<PendingMove | null>(null)
  const [pickerFor, setPickerFor] = useState<ContentItem | null>(null)
  const [showGuide, setShowGuide] = useState(false)
  const [busy, setBusy] = useState(false)
  const { success, error: toastError } = useToastActions()

  const columns = board?.columns ?? {}

  const findItem = (id: string): ContentItem | null => {
    for (const group of Object.values(columns)) {
      const match = group.find((item) => item.id === id)
      if (match) return match
    }
    return null
  }

  const draggedItem = dragging ? findItem(dragging) : null
  const labelOf = (status: ContentStatus) => statusLabel(status, lang)

  /* Every drop — whether from a real drag or the touch/keyboard picker — goes
     through this one gate so the rules and the explanation can never differ. */
  const requestTransition = (item: ContentItem, to: ContentStatus) => {
    const check: TransitionCheck = checkTransition(item.status, to, isApprover, lang)
    if (!check.allowed) {
      toastError(t("workflow.moveNotAllowed"), check.reason)
      return
    }
    setPickerFor(null)
    setPending({ item, to })
  }

  const confirmMove = async () => {
    if (!pending) return
    const { item, to } = pending
    const collectionId = collectionIdByKind[item.kind]

    if (!collectionId) {
      toastError(
        t("workflow.couldNotMove"),
        t("workflow.unknownType", { kind: item.kind }),
      )
      return
    }

    setBusy(true)
    try {
      await api.contentTransition(collectionId, item.id, to)
      success(
        t("workflow.statusUpdated"),
        t("workflow.movedTo", {
          name: item.title || t("common.untitled"),
          status: labelOf(to),
        }),
      )
      setPending(null)
      onChanged()
    } catch (e) {
      toastError(t("workflow.couldNotUpdate"), errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel workflow-panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("workflow.title")}</Heading>
          <p>{t("workflow.subtitle")}</p>
        </div>
        <div className="workflow-head-actions">
          <Button
            variant="ghost"
            className="text-link"
            onClick={() => setShowGuide(true)}
          >
            <Info size={14} />
            {t("workflow.stateGuide")}
          </Button>
          <WorkflowIcon size={18} strokeWidth={1.5} />
        </div>
      </div>

      <div className="workflow-board">
        {statusOrder.map((key) => {
          const items: ContentItem[] = columns[key] ?? []
          const check = draggedItem
            ? checkTransition(draggedItem.status, key, isApprover, lang)
            : null
          const stateClasses = [
            dragOver === key ? "is-drop-target" : "",
            draggedItem && check?.allowed ? "is-drop-allowed" : "",
            draggedItem && check && !check.allowed ? "is-drop-disabled" : "",
          ]
            .filter(Boolean)
            .join(" ")

          return (
            <div
              key={key}
              className={`workflow-column ${stateClasses}`}
              onDragOver={(event) => {
                if (!dragging) return
                event.preventDefault()
                event.dataTransfer.dropEffect = "move"
                if (dragOver !== key) setDragOver(key)
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                  setDragOver((current) => (current === key ? null : current))
                }
              }}
              onDrop={(event) => {
                event.preventDefault()
                const id =
                  event.dataTransfer.getData("text/plain") || dragging || ""
                setDragOver(null)
                setDragging(null)
                const item = findItem(id)
                if (item) requestTransition(item, key)
              }}
            >
              <h3>
                {labelOf(key)}
                <span>{items.length}</span>
              </h3>

              {items.length === 0 ? (
                <div className="board-empty">{t("workflow.dropHere")}</div>
              ) : (
                <div className="flex flex-col gap-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className={`board-card ${dragging === item.id ? "is-dragging" : ""}`}
                      draggable
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", item.id)
                        event.dataTransfer.effectAllowed = "move"
                        setDragging(item.id)
                      }}
                      onDragEnd={() => {
                        setDragging(null)
                        setDragOver(null)
                      }}
                    >
                      <Button
                        variant="ghost"
                        className="board-card__main"
                        onClick={() => onOpenItem(item)}
                      >
                        <span className="board-card__grip" aria-hidden="true">
                          <GripVertical size={13} />
                        </span>
                        <span className="board-card__text">
                          <span className="board-card__title">
                            {item.title || t("common.untitled")}
                          </span>
                          <span className="board-card__meta">
                            {statusLabel(item.kind, lang)}
                            {item.updatedAt ? ` · ${timeAgo(item.updatedAt, lang)}` : ""}
                          </span>
                        </span>
                      </Button>
                      <button
                        type="button"
                        className="board-card__move"
                        aria-label={t("workflow.moveRecordTo", {
                          name: item.title || t("common.untitled"),
                        })}
                        title={t("workflow.moveToAnother")}
                        onClick={() => setPickerFor(item)}
                      >
                        <ArrowRight size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Read-only reference of every state. */}
      {showGuide && (
        <Modal
          title={t("workflow.guideTitle")}
          onClose={() => setShowGuide(false)}
          wide
        >
          <div className="transition-body">
            <p className="transition-intro">{t("workflow.guideIntro")}</p>
            <div className="guide-list">
              {statusOrder.map((key) => {
                const guide = getStateGuide(key, lang)
                return (
                  <div className="guide-row" key={key}>
                    <Badge tone={statusTone(key)}>{guide.label}</Badge>
                    <div>
                      <strong>{guide.headline}</strong>
                      <p>{guide.summary}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
          <div className="transition-footer">
            <Button variant="primary" onClick={() => setShowGuide(false)}>
              {t("workflow.gotIt")}
            </Button>
          </div>
        </Modal>
      )}

      {/* Touch/keyboard path: choose which state to move to. */}
      {pickerFor && (
        <Modal
          title={t("workflow.moveRecord", {
            name: pickerFor.title || t("common.untitled"),
          })}
          onClose={() => setPickerFor(null)}
          wide
        >
          <div className="transition-body">
            <p className="transition-intro">
              {t("workflow.currentlyIn")}{" "}
              <Badge tone={statusTone(pickerFor.status)}>
                {labelOf(pickerFor.status)}
              </Badge>
              . {t("workflow.chooseNext")}
            </p>
            <div className="picker-list">
              {statusOrder.map((key) => {
                const check = checkTransition(
                  pickerFor.status,
                  key,
                  isApprover,
                  lang,
                )
                const guide = getStateGuide(key, lang)
                return (
                  <button
                    key={key}
                    type="button"
                    className={`picker-option ${check.allowed ? "" : "is-disabled"}`}
                    disabled={!check.allowed}
                    onClick={() => requestTransition(pickerFor, key)}
                  >
                    <span className="picker-option__head">
                      <Badge tone={statusTone(key)}>{guide.label}</Badge>
                      {!check.allowed && check.needsApprover && (
                        <LockKeyhole size={13} />
                      )}
                      {check.allowed && <ArrowRight size={14} />}
                    </span>
                    <span className="picker-option__text">
                      {check.allowed ? guide.headline : check.reason}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
          <div className="transition-footer">
            <Button variant="ghost" onClick={() => setPickerFor(null)}>
              {t("workflow.cancel")}
            </Button>
          </div>
        </Modal>
      )}

      {/* The "what happens" window, opened by every drop. Nothing is written
          until the user confirms here. */}
      {pending && (
        <Modal
          title={t("workflow.moveTo", {
            status: getStateGuide(pending.to, lang).label,
          })}
          onClose={() => {
            if (!busy) setPending(null)
          }}
          wide
        >
          <div className="transition-body">
            <div className="transition-route">
              <div>
                <span className="transition-route__label">{t("workflow.from")}</span>
                <Badge tone={statusTone(pending.item.status)}>
                  {labelOf(pending.item.status)}
                </Badge>
              </div>
              <ArrowRight size={18} />
              <div>
                <span className="transition-route__label">{t("workflow.to")}</span>
                <Badge tone={statusTone(pending.to)}>
                  {getStateGuide(pending.to, lang).label}
                </Badge>
              </div>
            </div>

            <div className="transition-record">
              <strong>{pending.item.title || t("workflow.untitledRecord")}</strong>
              <span>{statusLabel(pending.item.kind, lang)}</span>
            </div>

            <div className="transition-what">
              <span className="transition-what__eyebrow">
                {t("workflow.whatHappens")}
              </span>
              <h3>{getStateGuide(pending.to, lang).headline}</h3>
              <p>{getStateGuide(pending.to, lang).summary}</p>
              <ul>
                {getStateGuide(pending.to, lang).effects.map((effect) => (
                  <li key={effect}>{effect}</li>
                ))}
              </ul>
            </div>

            {getStateGuide(pending.to, lang).caution && (
              <div className="transition-caution">
                <Info size={15} />
                <span>{getStateGuide(pending.to, lang).caution}</span>
              </div>
            )}

            {checkTransition(
              pending.item.status,
              pending.to,
              isApprover,
              lang,
            ).needsApprover && (
              <div className="transition-approver">
                <LockKeyhole size={14} />
                <span>{t("workflow.approverRequired")}</span>
              </div>
            )}
          </div>
          <div className="transition-footer">
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setPending(null)}
            >
              {t("workflow.cancel")}
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => void confirmMove()}
            >
              {busy
                ? t("workflow.moving")
                : t("workflow.moveTo", {
                    status: getStateGuide(pending.to, lang).label,
                  })}
              {!busy && <ArrowRight size={14} />}
            </Button>
          </div>
        </Modal>
      )}
    </section>
  )
}
