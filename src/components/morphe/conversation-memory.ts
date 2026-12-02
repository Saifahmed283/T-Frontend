export type ConversationMessage = {
  id: string

  role: "user" | "morphe"

  content: string

  citations?: Array<{
    id: string

    title: string

    url?: string
  }>
}

export type ConversationRestorePoint = {
  id: string

  createdAt: string

  messageCount: number

  reason: "periodic" | "compaction" | "before-restore"

  sessionId: string | null

  messages: ConversationMessage[]
}

export type SavedConversation = {
  id: string

  title: string

  updatedAt: string

  sessionId: string | null

  messages: ConversationMessage[]

  totalMessages: number

  compactedMessageCount: number

  restorePoints: ConversationRestorePoint[]
}

export const CONVERSATIONS_KEY = "tm_morphe_workspace_conversations"

export const ACTIVE_CONVERSATION_KEY = "tm_morphe_workspace_active"

export const MAX_ACTIVE_MESSAGES = 40

const MAX_SAVED_CONVERSATIONS = 12

const MAX_RESTORE_POINTS = 3

const COMPACTION_THRESHOLD = 50

const RESTORE_POINT_INTERVAL = 8

type UpsertSavedConversationResult = {
  conversations: SavedConversation[]
  conversation: SavedConversation
}

export function parseSavedConversations(
  value: string | null,
): SavedConversation[] {
  if (!value) return []

  const parsed: unknown = JSON.parse(value)

  if (!Array.isArray(parsed) || !parsed.every(isSavedConversation)) {
    throw new Error("Saved conversation data is invalid.")
  }

  return parsed

    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    .slice(0, MAX_SAVED_CONVERSATIONS)
}

export function createConversationTitle(
  message: string,

  lang: "en" | "ar",
): string {
  const normalized = message.replace(/\s+/g, " ").trim()

  if (!normalized) return lang === "ar" ? "محادثة جديدة" : "New conversation"

  const chars = Array.from(normalized)

  return chars.length > 68
    ? `${chars.slice(0, 67).join("").trimEnd()}…`
    : normalized
}

export function upsertSavedConversation(
  conversations: SavedConversation[],

  id: string,

  messages: ConversationMessage[],

  sessionId: string | null,

  lang: "en" | "ar",

  now: string,

  createId: () => string,
): UpsertSavedConversationResult {
  const previous = conversations.find((conversation) => conversation.id === id)

  const totalMessages =
    (previous?.totalMessages ?? 0) +
    Math.max(0, messages.length - (previous?.messages.length ?? 0))

  const lastMessage = messages[messages.length - 1]

  let visibleMessages = [...messages]

  let compactedMessageCount = previous?.compactedMessageCount ?? 0

  let restorePoints = previous?.restorePoints ?? []
  const lastRestorePoint = [...restorePoints]
    .reverse()
    .find((point) => point.messageCount <= totalMessages)

  if (
    lastMessage?.role === "morphe" &&
    visibleMessages.length >= COMPACTION_THRESHOLD
  ) {
    restorePoints = addRestorePoint(
      restorePoints,

      {
        id: createId(),

        createdAt: now,

        messageCount: totalMessages,

        reason: "compaction",

        sessionId,

        messages: visibleMessages,
      },
    )

    compactedMessageCount += visibleMessages.length - MAX_ACTIVE_MESSAGES

    visibleMessages = visibleMessages.slice(-MAX_ACTIVE_MESSAGES)
  } else if (
    lastMessage?.role === "morphe" &&
    visibleMessages.length >= RESTORE_POINT_INTERVAL &&
    totalMessages - (lastRestorePoint?.messageCount ?? 0) >=
      RESTORE_POINT_INTERVAL
  ) {
    restorePoints = addRestorePoint(restorePoints, {
      id: createId(),

      createdAt: now,

      messageCount: totalMessages,

      reason: "periodic",

      sessionId,

      messages: visibleMessages.slice(-MAX_ACTIVE_MESSAGES),
    })
  }

  const firstUserMessage = messages.find((message) => message.role === "user")

  const conversation: SavedConversation = {
    id,

    title:
      previous?.title ||
      createConversationTitle(firstUserMessage?.content ?? "", lang),

    updatedAt: now,

    sessionId,

    messages: visibleMessages,

    totalMessages,

    compactedMessageCount,

    restorePoints,
  }

  const next = [
    conversation,

    ...conversations.filter((item) => item.id !== id),
  ]

    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

    .slice(0, MAX_SAVED_CONVERSATIONS)

  return { conversations: next, conversation }
}

export function addConversationRestorePoint(
  conversation: SavedConversation,

  reason: ConversationRestorePoint["reason"],

  now: string,

  createId: () => string,
): SavedConversation {
  const point: ConversationRestorePoint = {
    id: createId(),

    createdAt: now,

    messageCount: conversation.totalMessages,

    reason,

    sessionId: conversation.sessionId,

    messages: [...conversation.messages],
  }

  return {
    ...conversation,

    restorePoints: addRestorePoint(conversation.restorePoints, point),
  }
}

export function restoreConversationPoint(
  conversation: SavedConversation,

  point: ConversationRestorePoint,

  now: string,
): SavedConversation {
  return {
    ...conversation,

    updatedAt: now,

    sessionId: point.sessionId,

    messages: [...point.messages],

    totalMessages: point.messageCount,

    compactedMessageCount: Math.max(
      0,

      point.messageCount - point.messages.length,
    ),
  }
}

function addRestorePoint(
  points: ConversationRestorePoint[],

  point: ConversationRestorePoint,
): ConversationRestorePoint[] {
  return [...points, point].slice(-MAX_RESTORE_POINTS)
}

function isSavedConversation(value: unknown): value is SavedConversation {
  if (!value || typeof value !== "object") return false

  const conversation = value as Record<string, unknown>

  return (
    typeof conversation.id === "string" &&
    typeof conversation.title === "string" &&
    typeof conversation.updatedAt === "string" &&
    (typeof conversation.sessionId === "string" ||
      conversation.sessionId === null) &&
    Array.isArray(conversation.messages) &&
    conversation.messages.every(isConversationMessage) &&
    isNonNegativeInteger(conversation.totalMessages) &&
    isNonNegativeInteger(conversation.compactedMessageCount) &&
    Array.isArray(conversation.restorePoints) &&
    conversation.restorePoints.every(isRestorePoint)
  )
}

function isConversationMessage(value: unknown): value is ConversationMessage {
  if (!value || typeof value !== "object") return false

  const message = value as Record<string, unknown>

  return (
    typeof message.id === "string" &&
    (message.role === "user" || message.role === "morphe") &&
    typeof message.content === "string" &&
    (message.citations === undefined ||
      (Array.isArray(message.citations) && message.citations.every(isCitation)))
  )
}

function isCitation(
  value: unknown,
): value is NonNullable<ConversationMessage["citations"]>[number] {
  if (!value || typeof value !== "object") return false

  const citation = value as Record<string, unknown>

  return (
    typeof citation.id === "string" &&
    typeof citation.title === "string" &&
    (citation.url === undefined || typeof citation.url === "string")
  )
}

function isRestorePoint(value: unknown): value is ConversationRestorePoint {
  if (!value || typeof value !== "object") return false

  const point = value as Record<string, unknown>

  return (
    typeof point.id === "string" &&
    typeof point.createdAt === "string" &&
    isNonNegativeInteger(point.messageCount) &&
    (point.reason === "periodic" ||
      point.reason === "compaction" ||
      point.reason === "before-restore") &&
    (typeof point.sessionId === "string" || point.sessionId === null) &&
    Array.isArray(point.messages) &&
    point.messages.every(isConversationMessage)
  )
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
}
