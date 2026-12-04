import { request } from "../client"
import type {
  DataRequestExport,
  DataRequestType,
  DataSubjectRequest,
  Paginated,
} from "../types"

export const dataRequestsApi = {
  dataRequests: (
    params: { page?: number; pageSize?: number; status?: string; search?: string } = {},
  ) => {
    // Build the query key by key: passing the whole object to URLSearchParams
    // serializes absent filters as the literal string "undefined", which the
    // API then rejects as an invalid status enum.
    const q = new URLSearchParams()
    if (params.status) q.set("status", params.status)
    if (params.search) q.set("search", params.search)
    if (params.page) q.set("page", String(params.page))
    if (params.pageSize) q.set("pageSize", String(params.pageSize))

    const qs = q.toString()

    return request<Paginated<DataSubjectRequest>>(
      `/api/v1/data-requests${qs ? `?${qs}` : ""}`,
    )
  },

  dataRequestCreate: (data: {
    type: DataRequestType
    email: string
    name?: string
    details?: string
  }) =>
    request<DataSubjectRequest>("/api/v1/data-requests", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  dataRequestGet: (id: string) =>
    request<DataSubjectRequest>(`/api/v1/data-requests/${encodeURIComponent(id)}`),

  dataRequestUpdate: (id: string, data: Partial<DataSubjectRequest>) =>
    request<DataSubjectRequest>(`/api/v1/data-requests/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  dataRequestDelete: (id: string) =>
    request<{ deleted: boolean }>(`/api/v1/data-requests/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  dataRequestVerify: (token: string) =>
    request<{ id: string; email: string; type: string; message: string }>(
      `/api/v1/data-requests/verify?token=${encodeURIComponent(token)}`,
    ),

  dataRequestExport: (id: string) =>
    request<DataRequestExport>(
      `/api/v1/data-requests/${encodeURIComponent(id)}/export`,
      { method: "POST" },
    ),
}
