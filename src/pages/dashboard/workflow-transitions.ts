import {
  approverTargets,
  contentTransitions,
  type ContentStatus,
} from "@/lib/api"

import { statusLabel } from "./shared"

/* The human meaning of each publishing state, and what the backend does when a
   record enters it. This is the copy shown in the workflow's "what happens"
   window. It is deliberately kept beside the pure validation helpers so the
   explanation a user reads and the move they are allowed to make can never
   drift apart. The server's TRANSITIONS map (mirrored in api.ts) stays
   authoritative — this file only explains and pre-checks it. */

export type StateGuide = {
  label: string
  headline: string
  summary: string
  effects: string[]
  caution?: string
}

export const stateGuide: Record<ContentStatus, StateGuide> = {
  DRAFT: {
    label: "Draft",
    headline: "Private and fully editable",
    summary:
      "The record is a work in progress. Only workspace editors can see it, and nothing is published to the website.",
    effects: [
      "Visible only to people in the workspace",
      "All fields can be edited freely",
      "Excluded from public listings, search and the sitemap",
    ],
  },
  REVIEW: {
    label: "Review",
    headline: "Checked before it goes further",
    summary:
      "The record is handed to a reviewer to verify accuracy, sources and the English and Arabic copy.",
    effects: [
      "A reviewer is asked to check the record",
      "Editing should pause while it is being reviewed",
      "Still hidden from the public website",
    ],
  },
  APPROVED: {
    label: "Approved",
    headline: "Signed off, ready to go",
    summary:
      "An approver has accepted the record. It is cleared to be scheduled or published, but is not live yet.",
    effects: [
      "Approval is recorded in the activity log",
      "The record can now be scheduled or published",
      "Remains hidden from the public website",
    ],
  },
  SCHEDULED: {
    label: "Scheduled",
    headline: "Goes live on a chosen date",
    summary:
      "The record waits for its publish date, then goes live automatically without anyone needing to intervene.",
    effects: [
      "Requires a publish date to be set on the record",
      "Publishes itself when that date arrives",
      "Shows as upcoming in the pipeline until then",
    ],
    caution:
      "Set a future publish date in the record before confirming, otherwise there is nothing for the schedule to act on.",
  },
  PUBLISHED: {
    label: "Published",
    headline: "Live on the public website",
    summary:
      "The record becomes public immediately, in both languages, and is discoverable across the site.",
    effects: [
      "Appears on the public website right away",
      "Included in listings, search results and the sitemap",
      "Future content changes need another review before going live",
    ],
    caution:
      "This makes the content public straight away. Check the bilingual copy and sources before you confirm.",
  },
  UNPUBLISHED: {
    label: "Unpublished",
    headline: "Taken down, but kept",
    summary:
      "The record is removed from the public website but stays in the workspace with its history intact.",
    effects: [
      "Removed from public listings and search",
      "Content, history and analytics are preserved",
      "Can be republished or returned to draft later",
    ],
  },
  ARCHIVED: {
    label: "Archived",
    headline: "Retired from active work",
    summary:
      "The record is kept for the record but leaves the active pipeline so the team can focus on current work.",
    effects: [
      "Removed from the active workflow board",
      "Retained in the workspace archive",
      "Can be restored to draft at any time",
    ],
  },
}

export type TransitionCheck = {
  allowed: boolean
  needsApprover: boolean
  reason?: string
}

/* Pre-check a move using the same rules the server enforces. The backend is
   still the final authority — this only keeps the UI honest and explains why a
   move is unavailable before the user tries it. */
export function checkTransition(
  from: ContentStatus,
  to: ContentStatus,
  isApprover: boolean,
): TransitionCheck {
  if (from === to) {
    return {
      allowed: false,
      needsApprover: false,
      reason: "Already in this state",
    }
  }

  const targets = contentTransitions[from] ?? []
  if (!targets.includes(to)) {
    return {
      allowed: false,
      needsApprover: false,
      reason: `Cannot move from ${statusLabel(from)} to ${statusLabel(to)}`,
    }
  }

  const needsApprover = approverTargets.includes(to)
  if (needsApprover && !isApprover) {
    return {
      allowed: false,
      needsApprover: true,
      reason: "Requires an admin or lead role",
    }
  }

  return { allowed: true, needsApprover }
}
