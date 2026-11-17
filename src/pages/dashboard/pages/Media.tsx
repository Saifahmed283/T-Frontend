import { useCallback, useEffect, useRef, useState } from "react"
import { Image as ImageIcon, Plus, Search, Copy, X } from "lucide-react"

import { SkeletonCard, SkeletonRegion } from "@/components/ui"
import { useDebouncedValue } from "@/hooks/useDebouncedValue"
import { api, type Asset } from "@/lib/api"
import { useRealtimeEvent } from "@/lib/realtime"
import { useToastActions } from "../ui"
import { Pagination } from "../components/Pagination"

import { Alert, Button, Field, Heading, Input, Modal } from "../ui"
import { Empty, formatSize } from "../shared"
import { useDashboardLang } from "../i18n"

const PAGE_SIZE = 24
// Keep these in sync with the server (assets.service.ts): a client that accepts
// more than the API does only turns a local check into a confusing 4xx later.
const MAX_FILE_SIZE = 15 * 1024 * 1024 // 15 MB
const ALLOWED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
  "application/pdf",
]

export function MediaPage({ canEdit }: { canEdit: boolean }) {
  const { t, errorMessage } = useDashboardLang()
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [storageEnabled, setStorageEnabled] = useState(true)
  const [busy, setBusy] = useState(false)
  const [altDraft, setAltDraft] = useState<Record<string, { en: string; ar: string }>>({})
  const inputRef = useRef<HTMLInputElement>(null)
  const dropzoneRef = useRef<HTMLDivElement>(null)
  const requestId = useRef(0)

  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null)

  const { success, error: toastError } = useToastActions()

  const debouncedSearch = useDebouncedValue(search, 300)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  const load = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    try {
      const res = await api.assets({
        search: debouncedSearch || undefined,
        page,
        pageSize: PAGE_SIZE,
      })
      if (id !== requestId.current) return
      setAssets(res.items)
      setTotalPages(res.pagination.totalPages)
      setStorageEnabled(res.storageEnabled)
    } catch (ex) {
      if (id !== requestId.current) return
      toastError(errorMessage(ex))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
    /* toastError is intentionally omitted — useToastActions recreates it each
       render, which would otherwise refetch the library in a loop. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, page, errorMessage])

  useEffect(() => {
    void load()
  }, [load])

  // Another tab uploading, renaming or deleting a file updates this list.
  useRealtimeEvent(["assets"], () => void load(), 200)

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return t("media.typeInvalid", {
        type: file.type || t("media.typeUnknown"),
      })
    }
    if (file.size > MAX_FILE_SIZE) {
      return t("media.tooLarge", { size: formatSize(file.size) })
    }
    return null
  }

  const uploadFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    const invalid = fileArray.map(validateFile).filter(Boolean)
    if (invalid.length > 0) {
      toastError(invalid.join("\n"))
      return
    }
    setBusy(true)
    try {
      for (const file of fileArray) {
        await api.assetUpload(file)
      }
      success(t("media.uploaded"))
      await load()
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files
    if (f?.length) void uploadFiles(f)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const f = e.dataTransfer.files
    if (f?.length) void uploadFiles(f)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
  }

  const remove = async (id: string) => {
    if (!canEdit) return
    setBusy(true)
    try {
      await api.assetDelete(id)
      setAssets((a) => a.filter((x) => x.id !== id))
      if (assets.length === 1 && page > 1) setPage((p) => p - 1)
      else await load()
      success(t("media.deleted"))
    } catch (e) {
      toastError(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  const saveAlt = async (asset: Asset, lang: "en" | "ar", value: string) => {
    if (value === (asset.alt?.[lang] ?? "")) return
    const alt = { ...(asset.alt ?? {}), [lang]: value }
    setAssets((a) => a.map((x) => (x.id === asset.id ? { ...x, alt } : x)))
    try {
      await api.assetUpdateAlt(asset.id, alt)
      success(t("media.altSaved"))
    } catch (e) {
      toastError(errorMessage(e))
    }
  }

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url)
      success(t("media.urlCopied"))
    } catch {
      toastError(t("media.copyFailed"))
    }
  }

  const openPreview = (asset: Asset) => {
    setPreviewAsset(asset)
    setPreviewOpen(true)
  }

  return (
    <section className="panel">
      <div className="panel-heading">
        <div>
          <Heading level={2}>{t("media.title")}</Heading>
          <p>{t("media.subtitle")}</p>
        </div>
        <div className="panel-heading-actions">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ALLOWED_TYPES.join(",")}
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            variant="primary"
            disabled={busy || !storageEnabled || !canEdit}
            onClick={() => inputRef.current?.click()}
          >
            <Plus size={15} /> {t("media.upload")}
          </Button>
        </div>
      </div>

      {!storageEnabled && (
        <Alert tone="warning" title={t("media.storageTitle")} body={t("media.storageBody")} />
      )}

      <div
        ref={dropzoneRef}
        className={`dropzone ${busy ? "dropzone-busy" : ""}`}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={() => inputRef.current?.click()}
      >
        {loading && assets.length === 0 ? (
          <SkeletonRegion label={t("media.loading")} className="media-grid">
            {Array.from({ length: 6 }, (_, i) => (
              <SkeletonCard key={i} className="h-56" />
            ))}
          </SkeletonRegion>
        ) : assets.length === 0 ? (
          <Empty icon={ImageIcon} title={t("media.empty")}>
            <p>{t("media.emptyBody")}</p>
            <p className="text-xs text-slate-strong mt-1">{t("media.allowed")}</p>
          </Empty>
        ) : (
          <ul className="media-grid" aria-busy={loading}>
            {assets.map((a) => (
              <li key={a.id} className="media-card">
                <div className="media-thumb" onClick={() => openPreview(a)}>
                  {a.mimeType.startsWith("image/") ? (
                    <img
                      src={a.url}
                      alt={a.alt?.en ?? a.filename}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <ImageIcon size={24} strokeWidth={1.4} />
                  )}
                </div>
                <div className="media-body">
                  <p className="media-name" title={a.filename}>
                    {a.filename}
                  </p>
                  <p className="media-meta">
                    {formatSize(a.size)} · {a.mimeType.split("/")[1] ?? t("media.file")}
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label={t("media.altEn")}>
                      <Input
                        value={altDraft[a.id]?.en ?? a.alt?.en ?? ""}
                        onChange={(e) =>
                          setAltDraft((d) => ({
                            ...d,
                            [a.id]: {
                              ...(d[a.id] ?? { en: "", ar: "" }),
                              en: e.target.value,
                            },
                          }))
                        }
                        onBlur={(e) => void saveAlt(a, "en", e.target.value)}
                        placeholder={t("media.describeEn")}
                      />
                    </Field>
                    <Field label={t("media.altAr")}>
                      <Input
                        value={altDraft[a.id]?.ar ?? a.alt?.ar ?? ""}
                        onChange={(e) =>
                          setAltDraft((d) => ({
                            ...d,
                            [a.id]: {
                              ...(d[a.id] ?? { en: "", ar: "" }),
                              ar: e.target.value,
                            },
                          }))
                        }
                        onBlur={(e) => void saveAlt(a, "ar", e.target.value)}
                        placeholder={t("media.describeAr")}
                        dir="rtl"
                        lang="ar"
                      />
                    </Field>
                  </div>
                  <div className="media-actions">
                    <Button
                      variant="ghost"
                      onClick={() => copyUrl(a.url)}
                      aria-label={t("media.copyUrl")}
                      title={t("media.copyUrl")}
                    >
                      <Copy size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => openPreview(a)}
                      aria-label={t("media.preview")}
                      title={t("media.preview")}
                    >
                      <ImageIcon size={14} />
                    </Button>
                    {canEdit && (
                      <Button
                        variant="ghost"
                        className="text-danger"
                        disabled={busy}
                        onClick={() => void remove(a.id)}
                        aria-label={t("media.deleteFile", { name: a.filename })}
                      >
                        <X size={14} />
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
        disabled={loading}
      />

      {previewOpen && previewAsset && (
        <Modal title={previewAsset.filename} onClose={() => setPreviewOpen(false)} wide>
          <div className="modal-body" style={{ textAlign: "center" }}>
            {previewAsset.mimeType.startsWith("image/") ? (
              <img
                src={previewAsset.url}
                alt={previewAsset.alt?.en ?? previewAsset.filename}
                style={{ maxWidth: "100%", maxHeight: "70vh", borderRadius: "4px" }}
              />
            ) : (
              <div className="media-preview-placeholder">
                <ImageIcon size={48} strokeWidth={1.4} />
                <p className="mt-2 text-slate-strong">{previewAsset.filename}</p>
                <p className="text-xs text-slate-strong">{previewAsset.mimeType}</p>
              </div>
            )}
            <div className="mt-4 flex gap-2 justify-center">
              <Button variant="secondary" onClick={() => copyUrl(previewAsset.url)}>
                <Copy size={14} /> {t("media.copyUrl")}
              </Button>
              <Button variant="primary" onClick={() => window.open(previewAsset.url, "_blank")}>
                {t("media.openNewTab")}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}
