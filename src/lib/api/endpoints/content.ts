import { request } from "../client"
import type {
  ContentCounts,
  ContentInput,
  ContentItem,
  ContentItemDetail,
  ContentStatus,
  Paginated,
  WorkflowBoardPayload,
} from "../types"

export const contentApi = {
  contentCounts: () => request<ContentCounts>("/api/v1/content/counts"),

  workflowBoard: () => request<WorkflowBoardPayload>("/api/v1/workflow/board"),

  contentList: (
    collectionId: string,
    params: {
      status?: ContentStatus
      search?: string
      geography?: string
      sector?: string
      page?: number
      pageSize?: number
    } = {},
  ) => {
    const q = new URLSearchParams()
    if (params.status) q.set("status", params.status)
    if (params.search) q.set("search", params.search)
    if (params.geography) q.set("geography", params.geography)
    if (params.sector) q.set("sector", params.sector)
    if (params.page) q.set("page", String(params.page))
    if (params.pageSize) q.set("pageSize", String(params.pageSize))

    const qs = q.toString()

    return request<Paginated<ContentItem>>(
      `/api/v1/content/${encodeURIComponent(collectionId)}${qs ? `?${qs}` : ""}`,
    )
  },

  contentGet: (collectionId: string, id: string) =>
    request<ContentItemDetail>(
      `/api/v1/content/${encodeURIComponent(collectionId)}/${encodeURIComponent(id)}`,
    ),

  contentCreate: (collectionId: string, body: ContentInput) =>
    request<ContentItem>(
      `/api/v1/content/${encodeURIComponent(collectionId)}`,
      { method: "POST", body: JSON.stringify(body) },
    ),

  contentUpdate: (collectionId: string, id: string, body: Partial<ContentInput>) =>
    request<ContentItem>(
      `/api/v1/content/${encodeURIComponent(collectionId)}/${encodeURIComponent(id)}`,
      { method: "PATCH", body: JSON.stringify(body) },
    ),

  contentTransition: (collectionId: string, id: string, to: ContentStatus) =>
    request<ContentItem>(
      `/api/v1/content/${encodeURIComponent(collectionId)}/${encodeURIComponent(id)}/transition`,
      { method: "POST", body: JSON.stringify({ to }) },
    ),

  contentDelete: (collectionId: string, id: string) =>
    request<{
      id: string
      deleted: boolean
    }>(
      `/api/v1/content/${encodeURIComponent(collectionId)}/${encodeURIComponent(id)}`,
      { method: "DELETE" },
    ),
}
