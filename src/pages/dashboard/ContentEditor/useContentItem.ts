import { useCallback, useEffect, useEffectEvent, useState } from "react"

import { api, type ContentItemDetail, type ContentStatus } from "@/lib/api"
import { useToastActions } from "../ui"
import { useDashboardLang } from "../i18n"
import { emptyData, asLocalized } from "./helpers"
import type { Collection } from "../content-model"

import { readDraft, draftKeyFor, clearDraft } from "./useEditorDraft"

/**
 * Hook that loads a content item (or initializes a new one) and manages
 * the form state, including draft restoration.
 */
export function useContentItem(
  collection: Collection,
  itemId: string | undefined,
  remoteRefresh: number,
  onSaved?: () => void,
): {
  detail: ContentItemDetail | null
  setDetail: React.Dispatch<React.SetStateAction<ContentItemDetail | null>>
  loading: boolean
  data: Record<string, unknown>
  setData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>
  seo: Record<string, unknown>
  setSeo: React.Dispatch<React.SetStateAction<Record<string, unknown>>>
  slug: string
  setSlug: React.Dispatch<React.SetStateAction<string>>
  sourceReference: string
  setSourceReference: React.Dispatch<React.SetStateAction<string>>
  scheduledPublishAt: string
  setScheduledPublishAt: React.Dispatch<React.SetStateAction<string>>
  scheduledUnpublishAt: string
  setScheduledUnpublishAt: React.Dispatch<React.SetStateAction<string>>
  dirty: boolean
  setDirty: React.Dispatch<React.SetStateAction<boolean>>
  markDirty: () => void
  restoredDraft: boolean
  setRestoredDraft: React.Dispatch<React.SetStateAction<boolean>>
} {
  const isEdit = Boolean(itemId)

  const [detail, setDetail] = useState<ContentItemDetail | null>(null)

  const [data, setData] = useState<Record<string, unknown>>(() =>
    emptyData(collection.fields),
  )

  const [seo, setSeo] = useState<Record<string, unknown>>({})

  const [slug, setSlug] = useState("")

  const [sourceReference, setSourceReference] = useState("")

  const [scheduledPublishAt, setScheduledPublishAt] = useState("")

  const [scheduledUnpublishAt, setScheduledUnpublishAt] = useState("")

  const [dirty, setDirty] = useState(false)

  const markDirty = useCallback(() => setDirty(true), [])

  const [restoredDraft, setRestoredDraft] = useState(false)

  const [loading, setLoading] = useState(isEdit)

  const { error: toastError } = useToastActions()
  const { t } = useDashboardLang()
  const reportLoadError = useEffectEvent(() => toastError(t("editor.loadError")))

  const draftKey = draftKeyFor(collection.id, itemId)

  /* Track if form has unsaved changes to show a confirmation on close/reload. */
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", handler)
    return () => window.removeEventListener("beforeunload", handler)
  }, [dirty])

  useEffect(() => {
    let active = true
    async function loadItem() {
      if (!itemId) {
        const draft = readDraft(draftKey)

        setData(draft?.data ?? emptyData(collection.fields))
        setSeo(draft?.seo ?? {})
        setSlug(draft?.slug ?? "")
        setSourceReference(draft?.sourceReference ?? "")
        setScheduledPublishAt(draft?.scheduledPublishAt ?? "")
        setScheduledUnpublishAt(draft?.scheduledUnpublishAt ?? "")
        setDirty(Boolean(draft))
        setRestoredDraft(Boolean(draft))
        setLoading(false)

        return
      }

      setLoading(true)

      try {
        const item: ContentItemDetail | null = await api.contentGet(collection.id, itemId)

        if (!active) return

        setDetail(item)

        /* A draft from this tab wins over the server copy: it is the person's
           unsaved work, not a stale view. */
        const draft = readDraft(draftKey)

        setData(
          draft
            ? { ...emptyData(collection.fields), ...draft.data }
            : item
            ? { ...emptyData(collection.fields), ...item.data }
            : emptyData(collection.fields),
        )

        setSeo(draft ? draft.seo : asSeo(item?.seo))
        setSlug(draft ? draft.slug : item?.slug ?? "")
        setSourceReference(draft ? draft.sourceReference : item?.sourceReference ?? "")
        setScheduledPublishAt(
          draft ? draft.scheduledPublishAt : item?.scheduledPublishAt?.slice(0, 16) ?? "",
        )
        setScheduledUnpublishAt(
          draft ? draft.scheduledUnpublishAt : item?.scheduledUnpublishAt?.slice(0, 16) ?? "",
        )
        setDirty(Boolean(draft))
        setRestoredDraft(Boolean(draft))
      } catch (e) {
        if (active) {
          reportLoadError()
        }
      } finally {
        if (active) setLoading(false)
      }
    }
    void loadItem()
    return () => { active = false }
  }, [collection, itemId, remoteRefresh, draftKey])

  return {
    detail,
    setDetail,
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
  }
}

/** A stored value looks like { en?: string, ar?: string }. Trim, drop empties. */
function asSeo(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? { ...v as Record<string, unknown> } : {}
}
