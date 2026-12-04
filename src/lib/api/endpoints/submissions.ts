import { BASE, request } from "../client"
import type {
  Paginated,
  Submission,
  SubmissionAttachment,
  SubmissionDecisionInput,
  SubmissionInput,
  SubmissionKind,
  SubmissionReceipt,
} from "../types"

export const submissionsApi = {
  submissions: (
    params: {
      kind?: SubmissionKind
      status?: string
      page?: number
      pageSize?: number
    } = {},
  ) => {
    const q = new URLSearchParams()
    if (params.kind) q.set("kind", params.kind)
    if (params.status) q.set("status", params.status)
    if (params.page) q.set("page", String(params.page))
    if (params.pageSize) q.set("pageSize", String(params.pageSize))

    const qs = q.toString()

    return request<Paginated<Submission>>(
      `/api/v1/submissions${qs ? `?${qs}` : ""}`,
    )
  },

  submissionStats: () => request<Record<string, number>>("/api/v1/submissions/stats"),

  submissionGet: (id: string) => request<Submission>(`/api/v1/submissions/${encodeURIComponent(id)}`),

  submissionDecide: (id: string, decision: SubmissionDecisionInput) =>
    request<Submission>(`/api/v1/submissions/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: JSON.stringify(decision),
    }),

  submissionDelete: (id: string) =>
    request<{ deleted: boolean }>(`/api/v1/submissions/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  /** Authenticated, inline-safe URL for a submission attachment. */
  submissionAttachmentUrl: (submissionId: string, attachmentId: string) =>
    `${BASE}/api/v1/submissions/${encodeURIComponent(submissionId)}/attachments/${encodeURIComponent(attachmentId)}/content`,

  submit: (input: SubmissionInput) =>
    request<SubmissionReceipt>("/api/v1/submissions", {
      method: "POST",
      body: JSON.stringify(input),
    }),

  /** Attach a CV to a just-created submission using its capability token. */
  submissionAttachmentUpload: (
    submissionId: string,
    token: string,
    file: File,
    kind: "CV" | "DOCUMENT" = "DOCUMENT",
  ) => {
    const form = new FormData()
    form.append("token", token)
    form.append("kind", kind)
    form.append("file", file)

    return request<SubmissionAttachment>(
      `/api/v1/submissions/${encodeURIComponent(submissionId)}/attachments`,
      { method: "POST", body: form },
    )
  },
}
