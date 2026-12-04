import { request } from "../client"
import type { Member, MemberRole } from "../types"

export const membersApi = {
  members: () => request<{ items: Member[] }>("/api/v1/members"),

  updateMemberRole: (userId: string, role: MemberRole) =>
    request<{
      role: MemberRole
      user: {
        id: string
        name: string
        email: string
      }
    }>(`/api/v1/members/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),

  updateMemberInfo: (userId: string, data: { name: string; email: string }) =>
    request<{
      user: {
        id: string
        name: string
        email: string
      }
    }>(`/api/v1/members/${encodeURIComponent(userId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  suspendMember: (userId: string) =>
    request<{
      userId: string
      suspendedAt: string
    }>(`/api/v1/members/${encodeURIComponent(userId)}/suspend`, {
      method: "POST",
    }),

  resumeMember: (userId: string) =>
    request<{
      userId: string
      suspendedAt: string | null
    }>(`/api/v1/members/${encodeURIComponent(userId)}/resume`, {
      method: "POST",
    }),

  deleteMember: (userId: string) =>
    request<{
      deleted: boolean
    }>(`/api/v1/members/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),

  inviteMember: (data: { email: string; name: string; role: MemberRole }) =>
    request<{
      role: MemberRole
      user: {
        id: string
        name: string
        email: string
      }
      tempPassword: string | null
    }>("/api/v1/members/invite", {
      method: "POST",
      body: JSON.stringify(data),
    }),
}
