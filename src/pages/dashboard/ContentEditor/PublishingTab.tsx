import { Input, Select, Field, Badge, Button, Heading } from "../ui"
import { getTransitions, isApproverAction, statusLabel, toIsoOrNull } from "./helpers"
import { useDashboardLang } from "../i18n"
import type { ContentStatus, ContentItemDetail } from "@/lib/api"
import type { Collection } from "../content-model"
import type { DashboardLang } from "../i18n"

interface PublishingTabProps {
  detail: ContentItemDetail | null
  collection: Collection
  isEdit: boolean
  isApprover: boolean
  isAdmin: boolean
  busy: boolean
  sourceReference: string
  setSourceReferenceField: (value: string) => void
  scheduledPublishAt: string
  setScheduledPublishAtField: (value: string) => void
  scheduledUnpublishAt: string
  setScheduledUnpublishAtField: (value: string) => void
  transition: (to: ContentStatus) => void
  remove: () => void
  setDirty: () => void
  setConfirmDelete: (v: boolean) => void
  confirmDelete: boolean
  t: (key: string, params?: Record<string, string | number>) => string
  lang: DashboardLang
  pick: (en: string, ar: string) => string
}

export function PublishingTab({
  detail,
  collection,
  isEdit,
  isApprover,
  isAdmin,
  busy,
  sourceReference,
  setSourceReferenceField,
  scheduledPublishAt,
  setScheduledPublishAtField,
  scheduledUnpublishAt,
  setScheduledUnpublishAtField,
  transition,
  remove,
  setDirty,
  setConfirmDelete,
  confirmDelete,
  t,
  lang,
  pick,
}: PublishingTabProps) {
  const transitions = detail ? getTransitions(detail.status) : []

  return (
    <>
      {isEdit && detail && (
        <div className="editor-section-heading">
          <Heading level={3}>{t("editor.workflow")}</Heading>
          <p>{t("editor.workflowBody")}</p>
        </div>
      )}
      {isEdit && (
        <div className="publishing-actions">
          {transitions.map((to) => {
            const needsApprover = isApproverAction(to)

            return (
              <Button
                key={to}
                variant={to === "PUBLISHED" ? "primary" : "secondary"}
                disabled={busy || (needsApprover && !isApprover)}
                title={
                  needsApprover && !isApprover ? t("editor.approverAction") : undefined
                }
                onClick={() => void transition(to)}
              >
                {to === "ARCHIVED"
                  ? t("editor.archive")
                  : t("editor.moveTo", {
                      status: statusLabel(to, lang).toLowerCase(),
                    })}
              </Button>
            )
          })}
        </div>
      )}
      <Field label={t("editor.sourceRef")}>
        <Input
          value={sourceReference}
          onChange={(e) => {
            setSourceReferenceField(e.target.value)
            setDirty()
          }}
          placeholder={t("editor.sourceRefHint")}
        />
      </Field>
      <div className="two-fields">
        <Field label={t("editor.scheduledPublish")}>
          <Input
            type="datetime-local"
            value={scheduledPublishAt}
            onChange={(e) => {
              setScheduledPublishAtField(e.target.value)
              setDirty()
            }}
          />
        </Field>
        <Field label={t("editor.scheduledUnpublish")}>
          <Input
            type="datetime-local"
            value={scheduledUnpublishAt}
            onChange={(e) => {
              setScheduledUnpublishAtField(e.target.value)
              setDirty()
            }}
          />
        </Field>
      </div>

      {confirmDelete && (
        <div className="modal-body border-t border-line pt-6 space-y-4" role="alertdialog" aria-label={t("editor.confirmDelete")}>
          <Heading level={3}>{t("editor.deleteQuestion")}</Heading>
          <p className="text-sm text-slate-strong">{t("editor.deleteBody")}</p>
          <div className="flex gap-3">
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              {t("editor.cancel")}
            </Button>
            <Button
              variant="primary"
              disabled={busy}
              onClick={() => {
                setConfirmDelete(false)
                void remove()
              }}
            >
              {busy ? t("editor.deleting") : t("editor.deletePermanent")}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}