import { useEffect, useState } from "react"

/**
 * Persisted draft shape in sessionStorage.
 *
 * Unsaved edits live in sessionStorage for the life of the tab.
 * A live update or a revoked session unmounts this editor; persisting
 * the draft means a person never has to retype work: reopening the record
 * offers the unsaved version, with an explicit way to throw it away.
 * sessionStorage is per-tab, so another tab's draft can never leak into this one.
 */
export type EditorDraft = {
  data: Record<string, unknown>
  seo: Record<string, unknown>
  slug: string
  sourceReference: string
  scheduledPublishAt: string
  scheduledUnpublishAt: string
  at: number
}

export function draftKeyFor(collectionId: string, itemId?: string): string {
  return `tm:editor-draft:${collectionId}:${itemId ?? "new"}`
}

export function readDraft(key: string): EditorDraft | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<EditorDraft>
    if (!parsed || typeof parsed !== "object" || !parsed.data) return null
    return {
      data: parsed.data,
      seo: parsed.seo ?? {},
      slug: parsed.slug ?? "",
      sourceReference: parsed.sourceReference ?? "",
      scheduledPublishAt: parsed.scheduledPublishAt ?? "",
      scheduledUnpublishAt: parsed.scheduledUnpublishAt ?? "",
      at: Number(parsed.at) || 0,
    }
  } catch {
    return null
  }
}

export function writeDraft(key: string, draft: EditorDraft): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.setItem(key, JSON.stringify(draft))
  } catch {
    /* Storage can be full or blocked; the in-memory editor still works. */
  }
}

export function clearDraft(key: string): void {
  if (typeof window === "undefined") return
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/**
 * Hook that manages draft persistence for a content editor.
 *
 * - Reads the draft on mount (for new items) or when the server load fails
 * - Writes the draft to sessionStorage on every change
 * - Clears the draft when the form becomes clean
 * - Provides a `discardDraft` function to explicitly throw away the draft
 */
export function useEditorDraft(
  collectionId: string,
  itemId: string | undefined,
  dirty: boolean,
  formState: Pick<
    EditorDraft,
    "data" | "seo" | "slug" | "sourceReference" | "scheduledPublishAt" | "scheduledUnpublishAt"
  >,
  loading: boolean,
): {
  restoredDraft: boolean
  discardDraft: () => void
  setRestoredDraft: React.Dispatch<React.SetStateAction<boolean>>
} {
  const draftKey = draftKeyFor(collectionId, itemId)
  const [restoredDraft, setRestoredDraft] = useState(false)

  /* Mirror unsaved edits into sessionStorage on every change. Nothing is
     written once the form is clean, so a saved record leaves no draft behind. */
  useEffect(() => {
    if (loading) return

    if (!dirty) {
      clearDraft(draftKey)
      return
    }

    writeDraft(draftKey, {
      ...formState,
      at: Date.now(),
    })
  }, [draftKey, dirty, loading, formState])

  const discardDraft = () => {
    clearDraft(draftKey)
    setRestoredDraft(false)
  }

  return { restoredDraft, discardDraft, setRestoredDraft }
}