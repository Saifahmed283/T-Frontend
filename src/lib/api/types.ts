export type ApiStatus = "ON_TRACK" | "AT_RISK" | "BLOCKED"

// Content workspace

export const contentStatuses = [
  "DRAFT",
  "REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "UNPUBLISHED",
  "ARCHIVED",
] as const

export type ContentStatus = typeof contentStatuses[number]

// Mirrors the server's TRANSITIONS map; the server remains authoritative.
export const contentTransitions: Record<ContentStatus, ContentStatus[]> = {
  DRAFT: ["REVIEW", "PUBLISHED", "ARCHIVED"],
  REVIEW: ["APPROVED", "DRAFT", "ARCHIVED"],
  APPROVED: ["PUBLISHED", "SCHEDULED", "DRAFT", "ARCHIVED"],
  SCHEDULED: ["PUBLISHED", "DRAFT", "ARCHIVED"],
  PUBLISHED: ["UNPUBLISHED", "ARCHIVED"],
  UNPUBLISHED: ["PUBLISHED", "DRAFT", "ARCHIVED"],
  ARCHIVED: ["DRAFT"],
}

// Moving a record into any of these states is an approver action (admin/lead).
export const approverTargets: ContentStatus[] = [
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "UNPUBLISHED",
  "ARCHIVED",
]

export type LocalizedValue = {
  en?: string
  ar?: string
}

export type ContentItem = {
  id: string
  kind: string
  status: ContentStatus
  slug: string
  title: string
  data: Record<string, unknown>
  seo: Record<string, unknown> | null
  assignmentId: string | null
  sourceReference: string | null
  scheduledPublishAt: string | null
  scheduledUnpublishAt: string | null
  publishedAt: string | null
  createdById: string | null
  updatedById: string | null
  createdAt: string
  updatedAt: string
}

export type ContentActivity = {
  id: string
  type: string
  message: string
  metadata: unknown
  createdAt: string
  user: {
    id: string
    name: string
  } | null
}

export type ContentItemDetail = ContentItem & { activities: ContentActivity[] }

// Public (unauthenticated) read model served to the marketing site. It carries
// only PUBLISHED rows and has internal fields stripped server-side.
export type PublicContentItem = {
  kind: string
  slug: string
  title: string
  data: Record<string, unknown>
  seo: Record<string, unknown> | null
  publishedAt: string | null
  updatedAt: string
  collectionId: string | null
}

export type PublicContentList = {
  collectionId: string
  items: PublicContentItem[]
  total: number
  page: number
  pageSize: number
}

export type PublicSlugs = {
  collections: Record<string, string[]>
}

export type ContentCounts = {
  total: number
  byStatus: Record<string, number>
  byKind: Record<string, {
    total: number
    byStatus: Record<string, number>
  }>
  generatedAt: string
}

export type WorkflowBoardPayload = {
  columns: Record<string, ContentItem[]>
  generatedAt: string
}

export type ContentInput = {
  data: Record<string, unknown>
  seo?: Record<string, unknown> | null
  slug?: string
  assignmentId?: string | null
  sourceReference?: string | null
  scheduledPublishAt?: string | null
  scheduledUnpublishAt?: string | null
}

// Media assets

export type Asset = {
  id: string
  filename: string
  storageKey: string
  url: string
  mimeType: string
  size: number
  alt: LocalizedValue | null
  createdById: string | null
  createdAt: string
  updatedAt: string
}

// Site settings & members

export type SiteSettingsPayload = {
  data: Record<string, unknown>
  updatedAt: string | null
}

export type MemberRole = "admin" | "lead" | "member"

export type Member = {
  userId: string
  name: string
  email: string
  joinedAt: string
  role: MemberRole
  suspendedAt: string | null
}

export type Paginated<T> = {
  items: T[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export type DataRequestType =
  | "ACCESS"
  | "RECTIFICATION"
  | "ERASURE"
  | "RESTRICTION"
  | "PORTABILITY"
  | "OBJECTION"
  | "WITHDRAW_CONSENT"

export type DataRequestStatus = "PENDING" | "IN_PROGRESS" | "COMPLETED" | "REJECTED"

export interface DataSubjectRequest {
  id: string
  type: DataRequestType
  email: string
  name?: string
  details?: string
  status: DataRequestStatus
  createdAt: string
  updatedAt: string
  completedAt?: string
  response?: string
  verificationToken?: string
  verifiedAt?: string
  timeline?: DataRequestTimelineEvent[]
}

export interface DataRequestTimelineEvent {
  id: string
  status: DataRequestStatus
  message: string
  createdAt: string
  actor?: string
}

export interface DataRequestExport {
  request: DataSubjectRequest
  personalData: {
    submissions: Array<{
      id: string
      kind: string
      status: string
      email: string
      name: string | null
      createdAt: string
    }>
    contentItems: Array<{
      id: string
      kind: string
      status: string
      title: string
      createdAt: string
    }>
    sessions: Array<{
      id: string
      activeWorkspaceId: string | null
      createdAt: string
      lastUsedAt: string | null
    }>
    exportedAt: string
  }
}

export type ActivityItem = {
  id: string
  type: string
  message: string
  metadata: unknown
  createdAt: string
  user: {
    id: string
    name: string
  } | null
  assignment: {
    id: string
    name: string
  } | null
}

export type ActivityFeed = {
  items: ActivityItem[]
  nextCursor: string | null
}

export const submissionKinds = [
  "CONTACT",
  "EXPERT_REGISTRATION",
  "SEAT_RESERVATION",
  "TENDER_INTEREST",
  "TEAM_PROPOSAL",
  "JOB_APPLICATION",
  "PUBLICATION_REQUEST",
  "NEWSLETTER",
  "CONTRIBUTION",
  "MORPHE_LEAD",
] as const

export type SubmissionKind = typeof submissionKinds[number]

export type SubmissionInput = {
  kind: SubmissionKind
  email?: string
  name?: string
  message?: string
  source?: string
  payload?: Record<string, unknown>
  /** Preferred language, so decision emails reply in the visitor's language. */
  locale?: "en" | "ar"
  /** Turnstile response token for bot protection. */
  cfTurnstileResponse?: string
}

export type SubmissionReceipt = {
  id: string
  kind: SubmissionKind
  status: string
  createdAt: string
  /** Short-lived capability used by the public form to attach a CV. */
  uploadToken: string
}

export type SessionInfo = {
  user: {
    id: string
    name: string
    email: string
  }
  workspace: {
    id: string
    slug: string
  }
  role: string
  csrfToken: string
}

export type SubmissionStatus = "NEW" | "IN_REVIEW" | "APPROVED" | "REJECTED" | "ARCHIVED"

export type SubmissionNote = {
  id: string
  body: string
  fromStatus: SubmissionStatus | null
  toStatus: SubmissionStatus | null
  createdAt: string
  author: { id: string; name: string } | null
}

export type SubmissionAttachment = {
  id: string
  kind: "CV" | "DOCUMENT"
  filename: string
  mimeType: string
  size: number
  url: string
  createdAt: string
}

export type Submission = {
  id: string
  kind: SubmissionKind
  status: SubmissionStatus
  email: string | null
  name: string | null
  message: string | null
  source: string | null
  payload: unknown
  locale: string
  reviewedAt: string | null
  reviewedById: string | null
  decisionNote: string | null
  rejectionReason: string | null
  expertId: string | null
  notes: SubmissionNote[]
  attachments: SubmissionAttachment[]
  createdAt: string
  updatedAt: string
}

export type SubmissionDecisionInput = {
  status: SubmissionStatus
  note?: string
  reason?: string
}

export type MorpheChatAttachment = {
  name: string
  type?: string
  size?: number
  text?: string
}

export type MorpheChatResponse = {
  session_id: string
  reply: string
  state: string
  terminal: boolean
  slots: Record<string, unknown>
  links: Array<{ id: string; url: string; label: string }>
  search_used?: boolean
  suggestions?: string[]
  citations?: Array<{ id: string; title: string; url?: string }>
  brief?: {
    summary: string
    fields: Array<{ id: string; label: string; value: string }>
    progress: number
  }
}
