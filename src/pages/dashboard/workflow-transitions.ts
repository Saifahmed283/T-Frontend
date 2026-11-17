import {
  approverTargets,
  contentTransitions,
  type ContentStatus,
} from "@/lib/api"
import { getMessage } from "@/lib/messages"

import { statusLabel } from "./shared"
import type { DashboardLang } from "./i18n"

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

type BilingualGuide = { en: StateGuide; ar: StateGuide }

const GUIDES: Record<ContentStatus, BilingualGuide> = {
  DRAFT: {
    en: {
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
    ar: {
      label: "مسودة",
      headline: "خاص وقابل للتعديل بالكامل",
      summary:
        "السجل قيد الإعداد. يمكن لمحرري مساحة العمل فقط رؤيته، ولا يُنشر أي شيء على الموقع.",
      effects: [
        "مرئي فقط لأشخاص مساحة العمل",
        "يمكن تعديل جميع الحقول بحرية",
        "مستبعد من القوائم العامة والبحث وخريطة الموقع",
      ],
    },
  },
  REVIEW: {
    en: {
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
    ar: {
      label: "قيد المراجعة",
      headline: "يُفحص قبل المضي قدماً",
      summary:
        "يُحال السجل إلى مراجع للتحقق من الدقة والمصادر والنسخة الإنجليزية والعربية.",
      effects: [
        "يُطلب من مراجع فحص السجل",
        "يجب إيقاف التعديل أثناء المراجعة",
        "لا يزال مخفياً عن الموقع العام",
      ],
    },
  },
  APPROVED: {
    en: {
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
    ar: {
      label: "موافَق عليه",
      headline: "تم الاعتماد وجاهز للنشر",
      summary:
        "اعتمد أحد المسؤولين السجل. يمكن جدولته أو نشره، لكنه ليس مباشراً بعد.",
      effects: [
        "تُسجّل الموافقة في سجل النشاط",
        "يمكن الآن جدولة السجل أو نشره",
        "يظل مخفياً عن الموقع العام",
      ],
    },
  },
  SCHEDULED: {
    en: {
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
    ar: {
      label: "مجدول",
      headline: "ينشر في تاريخ محدد",
      summary:
        "ينتظر السجل تاريخ نشره، ثم يصبح مباشراً تلقائياً دون الحاجة إلى تدخل أحد.",
      effects: [
        "يتطلب تحديد تاريخ نشر على السجل",
        "يُنشر تلقائياً عند حلول ذلك التاريخ",
        "يظهر كقادم في المسار حتى ذلك الحين",
      ],
      caution:
        "حدّد تاريخ نشر مستقبلياً على السجل قبل التأكيد، وإلا فلا شيء ينفّذه الجدول.",
    },
  },
  PUBLISHED: {
    en: {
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
    ar: {
      label: "منشور",
      headline: "مباشر على الموقع العام",
      summary:
        "يصبح السجل عاماً فوراً باللغتين، ويمكن العثور عليه في أنحاء الموقع.",
      effects: [
        "يظهر على الموقع العام فوراً",
        "يُدرج في القوائم ونتائج البحث وخريطة الموقع",
        "أي تغيير لاحق في المحتوى يحتاج مراجعة أخرى قبل النشر",
      ],
      caution:
        "هذا يجعل المحتوى عاماً فوراً. تحقق من النص بلغتيه والمصادر قبل التأكيد.",
    },
  },
  UNPUBLISHED: {
    en: {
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
    ar: {
      label: "غير منشور",
      headline: "مُزال من النشر ومحفوظ",
      summary:
        "يُزال السجل من الموقع العام لكنه يبقى في مساحة العمل مع سجله الكامل.",
      effects: [
        "يُزال من القوائم العامة والبحث",
        "يُحفظ المحتوى والسجل والتحليلات",
        "يمكن إعادة نشره أو إعادته إلى المسودة لاحقاً",
      ],
    },
  },
  ARCHIVED: {
    en: {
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
    ar: {
      label: "مؤرشف",
      headline: "خارج العمل النشط",
      summary:
        "يُحتفظ بالسجل للمرجعية لكنه يخرج من المسار النشط ليتفرغ الفريق للعمل الحالي.",
      effects: [
        "يُزال من لوحة سير العمل النشطة",
        "يُحفظ في أرشيف مساحة العمل",
        "يمكن استعادته إلى المسودة في أي وقت",
      ],
    },
  },
}

/** The state explanation in the requested language. Defaults to English so
    callers without a language context (and the pure rule tests) stay stable. */
export function getStateGuide(
  status: ContentStatus,
  lang: DashboardLang = "en",
): StateGuide {
  return GUIDES[status][lang]
}

/* English view kept for any external consumer that does not carry a language. */
export const stateGuide: Record<ContentStatus, StateGuide> = Object.fromEntries(
  (Object.keys(GUIDES) as ContentStatus[]).map((key) => [key, GUIDES[key].en]),
) as Record<ContentStatus, StateGuide>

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
  lang: DashboardLang = "en",
): TransitionCheck {
  if (from === to) {
    return {
      allowed: false,
      needsApprover: false,
      reason: getMessage("workflow.alreadyInState", lang),
    }
  }

  const targets = contentTransitions[from] ?? []
  if (!targets.includes(to)) {
    return {
      allowed: false,
      needsApprover: false,
      reason: getMessage("workflow.cannotMove", lang, {
        from: statusLabel(from, lang),
        to: statusLabel(to, lang),
      }),
    }
  }

  const needsApprover = approverTargets.includes(to)
  if (needsApprover && !isApprover) {
    return {
      allowed: false,
      needsApprover: true,
      reason: getMessage("workflow.requiresApprover", lang),
    }
  }

  return { allowed: true, needsApprover }
}
