import { request, setCsrfToken } from "../client"
import type { SessionInfo } from "../types"

export const authApi = {
  login: (email: string, password: string, cfTurnstileResponse?: string) =>
    request<SessionInfo>("/api/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, cfTurnstileResponse }),
    }).then((session) => {
      setCsrfToken(session.csrfToken)
      return session
    }),

  logout: () => request<void>("/api/v1/auth/logout", { method: "POST" }).then(() => setCsrfToken(null)),

  me: () => request<SessionInfo>("/api/v1/auth/me").then((session) => {
    setCsrfToken(session.csrfToken)
    return session
  }),

  changePassword: (currentPassword: string, newPassword: string) =>
    request<void>("/api/v1/auth/password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    }).then(() => setCsrfToken(null)),

  forgotPassword: (email: string, cfTurnstileResponse?: string) =>
    request<{ ok: boolean }>("/api/v1/auth/password/forgot", {
      method: "POST",
      body: JSON.stringify({ email, cfTurnstileResponse }),
    }),

  resetPassword: (token: string, newPassword: string, cfTurnstileResponse?: string) =>
    request<{ ok: boolean }>("/api/v1/auth/password/reset", {
      method: "POST",
      body: JSON.stringify({ token, newPassword, cfTurnstileResponse }),
    }),
}
