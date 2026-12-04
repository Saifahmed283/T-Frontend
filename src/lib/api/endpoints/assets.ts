import { request } from "../client"
import type { Asset, LocalizedValue, Paginated } from "../types"

export const assetsApi = {
  assets: (
    params: {
      search?: string
      mimeType?: string
      page?: number
      pageSize?: number
    } = {},
  ) => {
    const q = new URLSearchParams()
    if (params.search) q.set("search", params.search)
    if (params.mimeType) q.set("mimeType", params.mimeType)
    if (params.page) q.set("page", String(params.page))
    if (params.pageSize) q.set("pageSize", String(params.pageSize))

    const qs = q.toString()

    return request<Paginated<Asset> & { storageEnabled: boolean }>(
      `/api/v1/assets${qs ? `?${qs}` : ""}`,
    )
  },

  assetUpload: (file: File, alt?: LocalizedValue) => {
    const form = new FormData()
    form.append("file", file)
    if (alt?.en) form.append("alt", alt.en)
    if (alt?.ar) form.append("altAr", alt.ar)

    return request<Asset>("/api/v1/assets", { method: "POST", body: form })
  },

  assetUpdateAlt: (id: string, alt: LocalizedValue | null) =>
    request<Asset>(`/api/v1/assets/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ alt }),
    }),

  assetDelete: (id: string) =>
    request<{
      id: string
      deleted: boolean
    }>(
      `/api/v1/assets/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
}
