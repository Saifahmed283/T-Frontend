import { request } from "../client"
import type { PublicContentItem, PublicContentList, PublicSlugs } from "../types"

export const publicContentApi = {
  publicContentList: (
    collectionId: string,
    params: {
      search?: string
      page?: number
      pageSize?: number
    } = {},
  ) => {
    const q = new URLSearchParams()
    if (params.search) q.set("search", params.search)
    if (params.page) q.set("page", String(params.page))
    if (params.pageSize) q.set("pageSize", String(params.pageSize))

    const qs = q.toString()

    return request<PublicContentList>(
      `/api/v1/public/content/${encodeURIComponent(collectionId)}${qs ? `?${qs}` : ""}`,
      // The server sends max-age=60 for CDN caching. In the browser that cache
      // can shadow a 60s poll by a few milliseconds, delaying a published edit
      // to the next tick. Polls must always reach the API.
      { cache: "no-store" },
    )
  },

  publicContentGet: (collectionId: string, slug: string) =>
    request<PublicContentItem>(
      `/api/v1/public/content/${encodeURIComponent(collectionId)}/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    ),

  publicSlugs: () =>
    request<PublicSlugs>("/api/v1/public/slugs", { cache: "no-store" }),

  publicSettings: () =>
    request<Record<string, unknown>>("/api/v1/public/settings", {
      cache: "no-store",
    }),
}
