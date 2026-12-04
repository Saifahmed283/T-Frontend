import { request } from "../client"
import type { MorpheChatAttachment, MorpheChatResponse } from "../types"

export const morpheApi = {
  /** Chat with Morphe, the intake assistant. */
  morpheChat: (
    sessionId: string | null,
    message: string | null,
    lang: "en" | "ar",
    useSearch?: boolean,
    attachments?: MorpheChatAttachment[],
    voiceGender?: "female" | "male",
    signal?: AbortSignal,
  ) =>
    request<MorpheChatResponse>("/api/v1/morphe/chat", {
      method: "POST",
      signal,
      body: JSON.stringify({
        session_id: sessionId,
        message,
        lang,
        use_search: useSearch ?? false,
        voice_gender: voiceGender,
        ...(attachments && attachments.length ? { attachments } : {}),
      }),
    }),
}
