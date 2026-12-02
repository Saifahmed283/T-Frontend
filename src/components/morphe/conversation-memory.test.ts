import { describe, expect, it } from "vitest"

import {
  createConversationTitle,
  parseSavedConversations,
  restoreConversationPoint,
  upsertSavedConversation,
  type ConversationMessage,
} from "./conversation-memory"

function messages(count: number): ConversationMessage[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `message-${index}`,

    role: index % 2 === 0 ? "user" : "morphe",

    content: index === 0 ? "Help me plan a youth project" : `Message ${index}`,
  }))
}

describe("Morphe conversation memory", () => {
  it("uses the first message as a concise conversation title", () => {
    expect(createConversationTitle("  Help me\nplan a project  ", "en")).toBe(
      "Help me plan a project",
    )

    expect(createConversationTitle("سؤال عن التنمية", "ar")).toBe(
      "سؤال عن التنمية",
    )
  })

  it("automatically titles conversations and creates periodic restore points", () => {
    const saved = upsertSavedConversation(
      [],

      "conversation-1",

      messages(12),

      "session-1",

      "en",

      "2026-12-02T10:00:00.000Z",

      () => "restore-point-1",
    )

    expect(saved.conversation.title).toBe("Help me plan a youth project")

    expect(saved.conversation.restorePoints).toHaveLength(1)

    expect(saved.conversation.restorePoints[0]?.reason).toBe("periodic")
  })

  it("compacts long transcripts only after backing them up", () => {
    const saved = upsertSavedConversation(
      [],

      "conversation-1",

      messages(50),

      "session-1",

      "en",

      "2026-12-02T10:00:00.000Z",

      () => "restore-point-1",
    )

    const point = saved.conversation.restorePoints[0]

    expect(saved.conversation.messages).toHaveLength(40)

    expect(saved.conversation.compactedMessageCount).toBe(10)

    expect(point?.reason).toBe("compaction")
    expect(point?.messages).toHaveLength(50)

    const later = upsertSavedConversation(
      saved.conversations,

      "conversation-1",

      messages(48),

      "session-1",

      "en",

      "2026-12-02T10:08:00.000Z",

      () => "restore-point-2",
    )
    expect(later.conversation.restorePoints.at(-1)?.reason).toBe("periodic")
    expect(later.conversation.restorePoints.at(-1)?.messageCount).toBe(58)
  })

  it("restores a saved point without changing the conversation title", () => {
    const saved = upsertSavedConversation(
      [],

      "conversation-1",

      messages(12),

      "session-1",

      "en",

      "2026-12-02T10:00:00.000Z",

      () => "restore-point-1",
    ).conversation

    const point = saved.restorePoints[0]

    if (!point) throw new Error("Expected a restore point.")

    const restored = restoreConversationPoint(
      { ...saved, title: "Keep this title" },

      point,

      "2026-12-02T11:00:00.000Z",
    )

    expect(restored.title).toBe("Keep this title")

    expect(restored.messages).toEqual(point.messages)

    expect(restored.sessionId).toBe(point.sessionId)
  })

  it("rejects malformed saved data instead of silently replacing it", () => {
    expect(() => parseSavedConversations('{"not":"a list"}')).toThrow(
      "Saved conversation data is invalid.",
    )
    expect(() =>
      parseSavedConversations(
        JSON.stringify([
          {
            id: "conversation-1",
            title: "Test",
            updatedAt: "2026-12-02T10:00:00.000Z",
            sessionId: null,
            messages: [
              {
                id: "message-1",
                role: "morphe",
                content: "Answer",
                citations: [{ id: "citation-without-title" }],
              },
            ],
            totalMessages: 1,
            compactedMessageCount: 0,
            restorePoints: [],
          },
        ]),
      ),
    ).toThrow("Saved conversation data is invalid.")
  })
})
