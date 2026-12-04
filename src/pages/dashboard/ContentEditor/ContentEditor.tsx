import { useCallback, useEffect, useMemo, useState } from "react"

import {
  ArrowLeft,
  Check,
  Languages,
  LockKeyhole,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react"

import { api, contentTransitions, type ContentItemDetail, type ContentStatus } from "@/lib/api"
import { Badge, Button, Heading, Input, Modal, Select, Textarea } from "../ui"
import { useToastActions } from "../ui"
import { useDashboardLang } from "../i18n"
import { fieldLabel, fieldHint, statusLabel } from "../shared"
import { useRealtimeEvent } from "@/lib/realtime"
import type { Collection } from "../content-model"

import { useEditorDraft, type EditorDraft, clearDraft, draftKeyFor } from "./useEditorDraft"
import { useContentItem } from "./useContentItem"
import { ContentTab } from "./ContentTab"
import { SeoTab } from "./SeoTab"
import { PublishingTab } from "./PublishingTab"
import { Preview } from "./Preview"
import { ActivityHistory } from "./ActivityHistory"
import {
  asLocalized,
  deriveTitle,
  validateRequired,
  getTransitions,
  isApproverAction,
  toIsoOrNull,
  languageComplete,
} from "./helpers"

type Localized = {
  en: string
  ar: string
}

const statusTone: Record<ContentStatus, "neutral" | "warning" | "success" | "brand"> =
  {
    DRAFT: "neutral",
    REVIEW: "warning",
    APPROVED: "brand",
    SCHEDULED: "brand",
    PUBLISHED: "success",
    UNPUBLISHED: "warning",
    ARCHIVED: "neutral",
  }

export function ContentEditor({
  collection,
  itemId,
  isApprover,
  isAdmin,
  onClose,
  onSaved,
  onChanged,
}: {
  collection: Collection
  itemId?: string
  isApprover: boolean
  isAdmin: boolean
  onClose: () => void
  onSaved: (itemId?: string) => void
  onChanged?: () => void
}) {
  const isEdit = Boolean(itemId)

  const [remoteRefresh, setRemoteRefresh] = useState(0)

  const [language, setLanguage] = useState<"en" | "ar">("en")

  const [tab, setTab] = useState<"Content" | "SEO" | "Publishing">("Content")

  const [preview, setPreview] = useState(false)

  const [device, setDevice] = useState<"desktop" | "mobile">("desktop")

  const [busy, setBusy] = useState(false)

  const [confirmDelete, setConfirmDelete] = useState(false)

  const { success, error: toastError } = useToastActions()
  const { t, pick, lang, errorMessage } = useDashboardLang()

  /* Bumped by a realtime content event so the existing loader below re-runs.
     Unsaved edits are never replaced by another tab's version. */
  useRealtimeEvent(
    ["content"],
    () => {
      if (!dirty) setRemoteRefresh((key) => key + 1)
    },
    200,
  )

  const draftKey = `tm:editor-draft:${collection.id}:${itemId ?? "new"}`

  const {
    detail,
    loading,
    data,
    setData,
    seo,
    setSeo,
    slug,
    setSlug,
    sourceReference,
    setSourceReference,
    scheduledPublishAt,
    setScheduledPublishAt,
    scheduledUnpublishAt,
    setScheduledUnpublishAt,
    dirty,
    setDirty,
    markDirty,
    restoredDraft,
    setRestoredDraft,
    setDetail,
  } = useContentItem(collection, itemId, remoteRefresh, onSaved)

  const { discardDraft } = useEditorDraft(
    collection.id,
    itemId,
    dirty,
    {
      data,
      seo,
      slug,
      sourceReference,
      scheduledPublishAt,
      scheduledUnpublishAt,
    },
    loading,
  )

  const titleValue = useMemo(() => deriveTitle(data, pick), [data, pick])

  const setField = useCallback((key: string, value: unknown) => {
    setData((d) => ({ ...d, [key]: value }))
    markDirty()
  }, [setData, markDirty])

  const setLocalized = useCallback((key: string, lang: "en" | "ar", value: string) => {
    setData((d) => ({ ...d, [key]: { ...asLocalized(d[key]), [lang]: value } }))
    markDirty()
  }, [setData, markDirty])

  const setSeoField = useCallback((key: string, value: unknown) => {
    setSeo((s) => ({ ...s, [key]: value }))
    markDirty()
  }, [setSeo, markDirty])

  const setSlugField = useCallback((value: string) => {
    setSlug(value)
    markDirty()
  }, [setSlug, markDirty])

  const setSourceReferenceField = useCallback((value: string) => {
    setSourceReference(value)
    markDirty()
  }, [setSourceReference, markDirty])

  const setScheduledPublishAtField = useCallback((value: string) => {
    setScheduledPublishAt(value)
    markDirty()
  }, [setScheduledPublishAt, markDirty])

  const setScheduledUnpublishAtField = useCallback((value: string) => {
    setScheduledUnpublishAt(value)
    markDirty()
  }, [setScheduledUnpublishAt, markDirty])

  /* Validate all required fields (localized and non-localized) for the current language. */
  const validateRequiredFields = useCallback((): string | null => {
    return validateRequired(collection, data, lang, t, fieldLabel)
  }, [collection, data, lang, t])

  /* Save the current content item. */
  const save = useCallback(
    async (options?: { stay?: boolean }): Promise<boolean> => {
      const validationError = validateRequiredFields()
      if (validationError) {
        toastError(validationError)
        return false
      }

      setBusy(true)

      try {
        let createdId: string | undefined

        if (isEdit && itemId) {
          await api.contentUpdate(collection.id, itemId, {
            data,
            seo,
            slug: slug || undefined,
            sourceReference: sourceReference || null,
            scheduledPublishAt: toIsoOrNull(scheduledPublishAt),
            scheduledUnpublishAt: toIsoOrNull(scheduledUnpublishAt),
          })
        } else {
          const created = await api.contentCreate(collection.id, {
            data,
            seo,
            slug: slug || undefined,
            sourceReference: sourceReference || null,
            scheduledPublishAt: toIsoOrNull(scheduledPublishAt),
            scheduledUnpublishAt: toIsoOrNull(scheduledUnpublishAt),
          })

          createdId = created?.id
        }

        setDirty(false)
        clearDraft(draftKey)
        setRestoredDraft(false)

        /* A new record is always a draft. Keep the editor open on it so the
           publish note and its button are the next thing the person sees. */
        if (createdId) {
          success(t("editor.created"))
          onSaved(createdId)
          return true
        }

        success(
          !options?.stay && isEdit && detail && detail.status !== "PUBLISHED"
            ? t("editor.savedNotPublished")
            : t("editor.saved"),
        )

        if (options?.stay) {
          onChanged?.()
        } else {
          onSaved()
        }

        return true
      } catch (e) {
        toastError(errorMessage(e))
        return false
      } finally {
        setBusy(false)
      }
    },
    [
      isEdit,
      itemId,
      collection.id,
      data,
      seo,
      slug,
      sourceReference,
      scheduledPublishAt,
      scheduledUnpublishAt,
      detail,
      validateRequiredFields,
      t,
      errorMessage,
      success,
      toastError,
      onSaved,
      onChanged,
      setBusy,
      setDirty,
      setRestoredDraft,
      busy,
    ],
  )

  const publishNow = useCallback(async () => {
    if (!itemId) return

    /* Publishing a stale workspace copy would put the old version live. */
    if (dirty && !(await save({ stay: true }))) return

    setBusy(true)

    try {
      const item = await api.contentTransition(collection.id, itemId, "PUBLISHED")

      setDetail((d) => (d ? { ...d, ...item } : d))
      success(t("editor.published"))
      onChanged?.()
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }, [itemId, collection.id, dirty, save, detail, setBusy, success, toastError, onChanged])

  const transition = useCallback(
    async (to: ContentStatus) => {
      if (!itemId) return

      setBusy(true)

      try {
        const item = await api.contentTransition(collection.id, itemId, to)

        setDetail((d) => (d ? { ...d, ...item } : d))
        success(t("editor.statusUpdated"))
        onChanged?.()
      } catch (e) {
        toastError(errorMessage(e))
      } finally {
        setBusy(false)
      }
    },
    [itemId, collection.id, setBusy, success, toastError, onChanged],
  )

  const remove = useCallback(async () => {
    if (!itemId) return

    setBusy(true)

    try {
      await api.contentDelete(collection.id, itemId)

      clearDraft(draftKey)
      setRestoredDraft(false)
      success(t("editor.deleted"))
      onSaved()
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }, [itemId, collection.id, setBusy, success, toastError, onSaved, setRestoredDraft])

  const transitions = detail ? getTransitions(detail.status) : []

  return (
    <Modal
      wide
      title={
        preview
          ? t("editor.previewTitle")
          : `${isEdit ? pick("Edit", "تعديل") : pick("New", "جديد")} ${collection.singular.toLowerCase()}`
      }
      onClose={onClose}
    >
      <div className="editor-topline">
        <Badge tone={isEdit && detail ? statusTone[detail.status] : "neutral"}>
          {isEdit && detail ? statusLabel(detail.status, lang) : t("editor.newRecord")}
        </Badge>
        <span>
          <LockKeyhole size={13} />
          {isEdit && detail ? `slug /${detail.slug}` : t("editor.notSaved")}
        </span>
      </div>

      {isEdit && detail && detail.status !== "PUBLISHED" && (
        <div className="publish-banner" role="status">
          <div>
            <strong>{t("editor.notLive")}</strong>
            <p>
              {t("editor.notLiveBody", {
                status: statusLabel(detail.status, lang).toLowerCase(),
              })}
            </p>
          </div>
          {transitions.includes("PUBLISHED") ? (
            isApprover ? (
              <Button
                variant="primary"
                disabled={busy || loading}
                onClick={() => void publishNow()}
              >
                {t("editor.publishNow")}
              </Button>
            ) : (
              <span className="publish-banner-note">
                {t("editor.notLiveApprover")}
              </span>
            )
          ) : (
            <span className="publish-banner-note">
              {t("editor.notLiveRestore")}
            </span>
          )}
        </div>
      )}

      {restoredDraft && !loading && (
        <div className="draft-banner" role="status">
          <span>{t("editor.draftRestored")}</span>
          <Button variant="ghost" onClick={discardDraft}>
            {t("editor.discardDraft")}
          </Button>
        </div>
      )}

      <div className="editor-controls">
        <div className="locale-switch">
          <Button
            variant="ghost"
            className={language === "en" ? "selected" : ""}
            onClick={() => setLanguage("en")}
          >
            English{" "}
            <span
              className={languageComplete(collection, data, "en") ? "complete-dot" : "muted-dot"}
            />
          </Button>
          <Button
            variant="ghost"
            className={language === "ar" ? "selected" : ""}
            onClick={() => setLanguage("ar")}
          >
            العربية{" "}
            <span
              className={languageComplete(collection, data, "ar") ? "complete-dot" : "muted-dot"}
            />
          </Button>
        </div>
        {preview ? (
          <div className="locale-switch">
            <Button
              variant="ghost"
              className={device === "desktop" ? "selected" : ""}
              aria-label={t("editor.desktopPreview")}
              onClick={() => setDevice("desktop")}
            >
              <Monitor size={18} />
            </Button>
            <Button
              variant="ghost"
              className={device === "mobile" ? "selected" : ""}
              aria-label={t("editor.mobilePreview")}
              onClick={() => setDevice("mobile")}
            >
              <Smartphone size={18} />
            </Button>
          </div>
        ) : (
          <span className="translation-note">
            <Languages size={15} />
            {pick(
              language === "en" ? "English" : "Arabic",
              language === "en" ? "الإنجليزية" : "العربية",
            )}:{" "}
            {languageComplete(collection, data, language)
              ? t("editor.requiredFilled")
              : t("editor.incomplete")}
          </span>
        )}
      </div>

      {!preview && (
        <div className="status-tabs editor-tabs">
          {(["Content", "SEO", "Publishing"] as const).map((tabId) => (
            <Button
              key={tabId}
              variant="ghost"
              className={tab === tabId ? "selected" : ""}
              onClick={() => setTab(tabId)}
            >
              {t(
                tabId === "Content"
                  ? "editor.tabContent"
                  : tabId === "SEO"
                  ? "editor.tabSeo"
                  : "editor.tabPublishing",
              )}
            </Button>
          ))}
        </div>
      )}

      <div className="editor-body">
        {loading ? (
          <div className="space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 w-full animate-pulse bg-ivory-2" />
            ))}
          </div>
        ) : preview ? (
          <Preview
            collection={collection}
            data={data}
            titleValue={titleValue}
            language={language}
            device={device}
          />
        ) : tab === "Content" ? (
          <ContentTab
            collection={collection}
            data={data}
            language={language}
            setField={setField}
            setLocalized={setLocalized}
            setDirty={markDirty}
            dirty={dirty}
          />
        ) : tab === "SEO" ? (
          <SeoTab
            seo={seo}
            slug={slug}
            setSeoField={setSeoField}
            setSlugField={setSlugField}
            setDirty={markDirty}
            language={language}
            dirty={dirty}
          />
        ) : (
          <PublishingTab
            detail={detail}
            collection={collection}
            isEdit={isEdit}
            isApprover={isApprover}
            isAdmin={isAdmin}
            busy={busy}
            sourceReference={sourceReference}
            setSourceReferenceField={setSourceReferenceField}
            scheduledPublishAt={scheduledPublishAt}
            setScheduledPublishAtField={setScheduledPublishAtField}
            scheduledUnpublishAt={scheduledUnpublishAt}
            setScheduledUnpublishAtField={setScheduledUnpublishAtField}
            transition={transition}
            remove={remove}
            setDirty={markDirty}
            setConfirmDelete={setConfirmDelete}
            confirmDelete={confirmDelete}
            t={t}
            lang={lang}
            pick={pick}
          />
        )}
      </div>

      <div className="editor-footer">
        <span>
          <LockKeyhole size={13} />
          {t("editor.liveSave")}
        </span>
        <div>
          <Button onClick={() => setPreview(!preview)}>
            {preview ? <ArrowLeft size={16} /> : <Monitor size={16} />}
            {preview ? t("editor.backToEditor") : t("editor.previewLayout")}
          </Button>
          {isEdit && isAdmin && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => setConfirmDelete(true)}
            >
              <Trash2 size={15} /> {t("editor.delete")}
            </Button>
          )}
          <Button
            variant="primary"
            disabled={busy || loading}
            onClick={() => void save()}
          >
            {busy
              ? t("editor.saving")
              : isEdit
              ? t("editor.saveChanges")
              : (
                <>
                  <Plus size={15} /> {t("editor.create", { item: collection.singular.toLowerCase() })}
                </>
              )}
          </Button>
        </div>
      </div>

      <ActivityHistory detail={detail} lang={lang} />
    </Modal>
  )
}

export default ContentEditor