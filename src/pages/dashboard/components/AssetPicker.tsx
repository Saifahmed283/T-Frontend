import { useCallback, useEffect, useRef, useState } from "react"

import { Image as ImageIcon, Plus, Search, Upload, X } from "lucide-react"

import { api, type Asset } from "@/lib/api"

import { Alert, Button, Input, Modal } from "../ui"
import { useToastActions } from "../ui"
import { useDashboardLang } from "../i18n"

const IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/svg+xml",
]

/* A media-library picker for `image` fields in the content editor. Uploads go
   through the same assets API as the Media library; selecting a file stores its
   public URL on the content record, so no new backend field type is needed. */
export function AssetPicker({
  value,
  onChange,
  disabled = false,
}: {
  value: string
  onChange: (url: string) => void
  disabled?: boolean
}) {
  const { t, errorMessage } = useDashboardLang()
  const { success, error: toastError } = useToastActions()

  const [open, setOpen] = useState(false)
  const [assets, setAssets] = useState<Asset[]>([])
  const [search, setSearch] = useState("")
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const res = await api.assets({
        search: search.trim() || undefined,
        pageSize: 48,
      })
      setAssets(res.items.filter((a) => IMAGE_TYPES.includes(a.mimeType)))
    } catch (ex) {
      setError(errorMessage(ex))
    } finally {
      setLoading(false)
    }
  }, [search, errorMessage])

  useEffect(() => {
    if (!open) return
    void load()
  }, [open, load])

  const upload = async (files: FileList | null) => {
    const file = files?.[0]
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) {
      toastError(t("media.typeInvalid", { type: file.type || t("media.typeUnknown") }))
      return
    }
    setUploading(true)
    try {
      const asset = await api.assetUpload(file)
      success(t("media.uploaded"))
      onChange(asset.url)
      await load()
      setOpen(false)
    } catch (ex) {
      toastError(errorMessage(ex))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  return (
    <div className="space-y-2">
      {value ? (
        <div className="media-thumb" style={{ height: 150 }}>
          <img src={value} alt="" />
        </div>
      ) : (
        <div className="media-thumb" style={{ height: 90 }}>
          <ImageIcon size={22} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={disabled}
          onClick={() => setOpen(true)}
        >
          <ImageIcon size={15} /> {t("assetPicker.choose")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={disabled || !value}
          onClick={() => onChange("")}
        >
          <X size={15} /> {t("assetPicker.clear")}
        </Button>
        <span className="min-w-0 break-all text-xs text-slate-strong">{value}</span>
      </div>

      {open && (
        <Modal title={t("assetPicker.title")} onClose={() => setOpen(false)} wide>
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-slate-strong"
              />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("assetPicker.search")}
                className="ps-9"
              />
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              className="hidden"
              onChange={(e) => void upload(e.target.files)}
            />
            <Button
              type="button"
              variant="primary"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={15} /> {t("media.upload")}
            </Button>
          </div>

          {error && (
            <Alert tone="error" title={t("assetPicker.loadFailed")} body={error} />
          )}

          <div className="media-grid" style={{ maxHeight: "55vh", overflow: "auto" }}>
            {loading ? (
              <p className="p-4 text-sm text-slate-strong">{t("media.loading")}</p>
            ) : assets.length === 0 ? (
              <p className="p-4 text-sm text-slate-strong">
                {t("assetPicker.empty")}
              </p>
            ) : (
              assets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  className={`media-card text-start ${value === asset.url ? "ring-2 ring-gold" : ""}`}
                  onClick={() => {
                    onChange(asset.url)
                    setOpen(false)
                  }}
                >
                  <span className="media-thumb">
                    <img src={asset.url} alt={asset.alt?.en ?? asset.filename} />
                  </span>
                  <span className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <span className="min-w-0 truncate">{asset.filename}</span>
                    <Plus size={14} />
                  </span>
                </button>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
