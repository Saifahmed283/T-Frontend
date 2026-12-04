import { useEffect, useRef, useState } from "react"
import { Turnstile } from "@/components/ui/Turnstile"
import { consumeTurnstileToken } from "@/lib/turnstile"

import { SplitText } from "@/components/motion/fx"

import { Dialog } from "@/components/ui"

import { api, type SubmissionKind } from "@/lib/api"
import {
  validateEmail,
  validateOptionalEmail,
  validateTerms,
} from "@/lib/validation"
import { useFormValidation } from "@/lib/useFormValidation"
import { MARKETING_LISTS, type MarketingList } from "@/content/marketing-consent"

import { img } from "./shared"

import type { Lang } from "../types"

// What's new: one carousel, but each entry owns the invitation that makes sense
// for it. A tender is not a story you "like", and a research note is not
// something you "reserve a seat" for — so the entry decides the actions, the
// email requirement, the consent prompt and whether it is still open.

type ActionWhen = "always" | "open"

type NewsAction = {
  key: string

  kind: SubmissionKind

  /** Whether this action needs a reply address. `CONTRIBUTION` is the only
      anonymous kind the API accepts; everything else requires an email. */
  needsEmail: boolean

  label: string

  labelAr: string

  done: string

  doneAr: string

  /** Hide the action once a call's deadline has passed. */
  when?: ActionWhen
}

type NewsItem = {
  id: string

  tag: string

  tagAr: string

  title: string

  titleAr: string

  body: string

  bodyAr: string

  /** Display date, e.g. "Oct 2026". */
  date: string

  dateAr: string

  /** story = editorial update; call = time-bound invitation. */
  kind: "story" | "call"

  /** Only stories carry engagement; calls carry a status instead. */
  likes?: number

  /** ISO date (YYYY-MM-DD). A call past this date is closed. */
  deadline?: string

  /** Seats still available, for a learning call. */
  seats?: number

  aiGenerated?: boolean

  actions: NewsAction[]
}

const news: NewsItem[] = [
  {
    id: "photo-1737816149139-ccdb2ce50715",

    tag: "Initiative",

    tagAr: "مبادرة",

    title: "Main Street Assiut — a living market pilot",

    titleAr: "الشارع الرئيسي بأسيوط — مشروع سوق حيّ",

    body: "We are reshaping one street into a working model of local economic development: vendors, the municipality and residents designing the place together over twelve weeks.",

    bodyAr:
      "نُعيد تشكيل شارع واحد ليصبح نموذجًا عمليًا للتنمية الاقتصادية المحلية: الباعة والبلدية والسكان يصمّمون المكان معًا على مدى اثني عشر أسبوعًا.",

    date: "Oct 2026",

    dateAr: "أكتوبر 2026",

    kind: "story",

    likes: 128,

    actions: [
      {
        key: "involved",

        kind: "CONTRIBUTION",

        needsEmail: true,

        label: "Get involved",

        labelAr: "شارك معنا",

        done: "Thank you — the team will reply by email",

        doneAr: "شكرًا — سيتواصل معك الفريق بالبريد",
      },
      {
        key: "suggest-partner",

        kind: "CONTRIBUTION",

        needsEmail: false,

        label: "Suggest a partner",

        labelAr: "اقترح شريكًا",

        done: "Suggestion received",

        doneAr: "تم استلام الاقتراح",
      },
    ],
  },

  {
    id: "photo-1699197671498-ab6931ccce96",

    tag: "TerraMorph Learning",

    tagAr: "تعلّم TerraMorph",

    title: "Train-the-trainer cohort 04 opens",

    titleAr: "انطلاق الدفعة 04 من تدريب المدربين",

    body: "Twenty seats for practitioners who want to carry the delivery method into their own institutions. Certification on completion.",

    bodyAr:
      "عشرون مقعدًا للممارسين الذين يرغبون في نقل منهج التنفيذ إلى مؤسساتهم. شهادة عند الإتمام.",

    date: "Nov 2026",

    dateAr: "نوفمبر 2026",

    kind: "call",

    seats: 20,

    actions: [
      {
        key: "reserve",

        kind: "SEAT_RESERVATION",

        needsEmail: true,

        label: "Reserve a seat",

        labelAr: "احجز مقعدًا",

        done: "Seat reserved — check your inbox",

        doneAr: "تم حجز المقعد — تحقّق من بريدك",

        when: "open",
      },
      {
        key: "ask",

        kind: "CONTACT",

        needsEmail: true,

        label: "Ask a question",

        labelAr: "اطرح سؤالًا",

        done: "Question sent — we will reply by email",

        doneAr: "أُرسل السؤال — سنرد بالبريد",
      },
    ],
  },

  {
    id: "photo-1731024677293-2ca0c03bbf13",

    tag: "Research",

    tagAr: "بحث",

    title: "Heritage as an economic asset — field study",

    titleAr: "التراث كأصل اقتصادي — دراسة ميدانية",

    body: "A six-month study on how heritage sites can anchor local jobs without displacing the people who live beside them.",

    bodyAr:
      "دراسة على مدى ستة أشهر حول كيف يمكن للمواقع التراثية أن تُثبّت وظائف محلية دون تهجير من يعيشون بجوارها.",

    date: "Sep 2026",

    dateAr: "سبتمبر 2026",

    kind: "story",

    likes: 204,

    aiGenerated: true,

    actions: [
      {
        key: "request-findings",

        kind: "PUBLICATION_REQUEST",

        needsEmail: true,

        label: "Request the findings",

        labelAr: "اطلب النتائج",

        done: "We will email the study when it is published",

        doneAr: "سنرسل الدراسة عند نشرها",
      },
      {
        key: "suggest-site",

        kind: "CONTRIBUTION",

        needsEmail: false,

        label: "Suggest a site",

        labelAr: "اقترح موقعًا",

        done: "Site suggestion received",

        doneAr: "تم استلام اقتراح الموقع",
      },
    ],
  },

  {
    id: "photo-1709234052084-750ab82a0f26",

    tag: "Tender",

    tagAr: "مناقصة",

    title: "Urban mobility diagnostic — our expression of interest",

    titleAr: "تشخيص التنقل الحضري — إبداء اهتمامنا",

    body: "We teamed with transport economists and GIS specialists to bid for a regional urban mobility diagnostic. The call closed on 30 October; we will publish the outcome when the client decides.",

    bodyAr:
      "تحالفنا مع خبراء اقتصاديات النقل ومتخصصي نظم المعلومات الجغرافية للتقدّم لتشخيص إقليمي للتنقل الحضري. أُغلقت الدعوة في 30 أكتوبر، وسننشر النتيجة عند قرار الجهة.",

    date: "30 Oct 2026",

    dateAr: "30 أكتوبر 2026",

    kind: "call",

    deadline: "2026-10-30",

    actions: [
      {
        key: "next-call",

        kind: "TENDER_INTEREST",

        needsEmail: true,

        label: "Ask about the next call",

        labelAr: "اسأل عن الدعوة القادمة",

        done: "We will email you when the next call opens",

        doneAr: "سنراسلك عند فتح الدعوة القادمة",
      },
    ],
  },
]

function isCallClosed(item: NewsItem): boolean {
  if (!item.deadline) return false

  const end = new Date(`${item.deadline}T23:59:59`)

  return Number.isFinite(end.getTime()) && end.getTime() < Date.now()
}

function callStatus(item: NewsItem, ar: boolean): string {
  if (isCallClosed(item)) return ar ? "مغلق" : "Closed"

  return ar ? "مفتوح" : "Open"
}

export function WhatsNew({ lang }: { lang: Lang }) {
  const ar = lang === "ar"
  const verification = useRef<HTMLDivElement>(null)

  const [i, setI] = useState(0)

  const [open, setOpen] = useState<number | null>(null)

  const [liked, setLiked] = useState<Record<number, boolean>>({})

  const [marketingConsent, setMarketingConsent] = useState<Record<MarketingList, boolean>>({
    newsletter: false,
    events: false,
    insights: false,
    careers: false,
  })

  const [toast, setToast] = useState<{
    text: string
  } | null>(null)

  const startX = useRef<number | null>(null)

  /* The email field is optional until the visitor picks an action that needs a
     reply. The ref is set before calling `form.submit()` so validation and the
     field's error state match the action that was actually chosen. */
  const requireEmail = useRef(false)

  const actionRef = useRef<NewsAction | null>(null)

  const n = open !== null ? news[open] : null

  const closed = n ? isCallClosed(n) : false

  const itemActions = n
    ? n.actions.filter((a) => (a.when ?? "always") === "always" || !closed)
    : []

  const needsEmail = itemActions.some((a) => a.needsEmail)

  const primary = itemActions[0] ?? null

  const form = useFormValidation({
    fields: {
      email: {
        initial: "",
        validate: (value) =>
          requireEmail.current
            ? validateEmail(value, lang)
            : validateOptionalEmail(value, lang),
      },
      terms: {
        initial: false,
        validate: (value) => validateTerms(value, lang),
      },
    },
    onSubmit: async (values) => {
      const action = actionRef.current ?? primary
      if (!action) return

      const emailVal = String(values.email).trim()

      const selectedLists = Object.entries(marketingConsent)
        .filter(([, checked]) => checked)
        .map(([list]) => list)

      // Marketing lists only accompany an editorial story. A transactional
      // request (a seat, a tender, a publication) must not silently opt the
      // sender into newsletters.
      const shareLists = n?.kind === "story" && selectedLists.length > 0

      try {
        await api.submit({
          cfTurnstileResponse: consumeTurnstileToken(verification.current, lang),
          kind: action.kind,
          email: emailVal || undefined,
          source: "whatsnew",
          locale: ar ? "ar" : "en",
          message: `${ar ? "الجديد" : "What's new"} · ${
            n ? (ar ? n.titleAr : n.title) : ""
          } · ${ar ? action.labelAr : action.label}`,
          payload: {
            action: action.key,
            itemId: n?.id,
            ...(shareLists ? { marketingConsent: selectedLists } : {}),
          },
        })
      } catch {
        throw new Error(
          ar
            ? "تعذّر الإرسال — حاول لاحقًا"
            : "Could not send — please try again",
        )
      }

      // Record marketing consent with backend (non-blocking)
      if (emailVal && shareLists) {
        void api
          .marketingConsentSubscribe({
            email: emailVal,
            lists: selectedLists,
            source: "whatsnew",
          })
          .catch(() => {
            /* non-blocking */
          })
      }

      setToast({ text: ar ? action.doneAr : action.done })

      setMarketingConsent({
        newsletter: false,
        events: false,
        insights: false,
        careers: false,
      })

      form.reset()
      actionRef.current = null

      // Record terms acceptance with backend (non-blocking)
      if (emailVal) {
        void api
          .termsAcceptanceRecord({
            email: emailVal,
            privacyVersion: "1.0",
            termsVersion: "1.0",
            source: "whatsnew",
          })
          .catch(() => {
            /* non-blocking */
          })
      }
    },
  })

  useEffect(() => {
    if (open !== null) return

    const t = setInterval(() => setI((x) => (x + 1) % news.length), 6000)

    return () => clearInterval(t)
  }, [open])

  const go = (d: number) => setI((x) => (x + d + news.length) % news.length)

  const openItem = (k: number) => {
    form.reset()
    setToast(null)
    setMarketingConsent({
      newsletter: false,
      events: false,
      insights: false,
      careers: false,
    })
    actionRef.current = null
    requireEmail.current = false
    setOpen(k)
  }

  const runAction = (action: NewsAction) => {
    requireEmail.current = action.needsEmail
    actionRef.current = action
    setToast(null)
    void form.submit()
  }

  return (
    <section
      id="new"
      className="mx-auto max-w-[1320px] scroll-mt-40 px-5 py-24 md:px-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="eyebrow text-gold-strong">
            {ar ? "الجديد" : "What's new"}
          </p>
          <h2 className="mt-4 text-h2 font-medium">
            <SplitText
              text={
                ar
                  ? "أعمال جارية ودعوات مفتوحة."
                  : "Current work and open invitations."
              }
            />
          </h2>
          <p className="mt-4 max-w-xl text-navy-2">
            {ar
              ? "مستجدات من الممارسة، والأماكن القليلة التي يمكنك المشاركة منها الآن."
              : "Updates from the practice — and the few places where you can take part right now."}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => go(-1)}
            aria-label={ar ? "السابق" : "Previous"}
            className="grid h-12 w-12 place-items-center border border-line transition hover:border-navy hover:bg-navy hover:text-ivory"
          >
            {ar ? "→" : "←"}
          </button>
          <button
            onClick={() => go(1)}
            aria-label={ar ? "التالي" : "Next"}
            className="grid h-12 w-12 place-items-center border border-line transition hover:border-navy hover:bg-navy hover:text-ivory"
          >
            {ar ? "←" : "→"}
          </button>
        </div>
      </div>
      <div
        className="relative mt-10 h-[min(70vh,560px)] touch-pan-y overflow-hidden bg-navy select-none"
        onPointerDown={(e) => (startX.current = e.clientX)}
        onPointerUp={(e) => {
          if (startX.current === null) return

          const dx = e.clientX - startX.current

          startX.current = null

          if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
        }}
      >
        {news.map((s, k) => (
          <button
            key={s.id}
            onClick={() => openItem(k)}
            aria-hidden={k !== i}
            tabIndex={k === i ? 0 : -1}
            className="absolute inset-0 text-start transition-[opacity,transform] duration-[1200ms] ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{
              opacity: k === i ? 1 : 0,

              transform: k === i ? "scale(1)" : "scale(1.06)",

              // Inactive slides still occupy the same box; without this the
              // last one in the DOM sits on top and swallows every click, so
              // the visible story is never the one that opens.
              pointerEvents: k === i ? "auto" : "none",
            }}
          >
            <img
              src={img(s.id)}
              srcSet={`${img(s.id, 700)} 700w, ${img(s.id, 1000)} 1000w, ${img(s.id, 1400)} 1400w`}
              sizes="(max-width: 768px) calc(100vw - 40px), (max-width: 1280px) calc(100vw - 80px), 1240px"
              alt={ar ? s.titleAr : s.title}
              draggable={false}
              className="h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-3 via-navy/40 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-8 text-ivory md:p-12">
              <p className="eyebrow text-gold-light">
                {ar ? s.tagAr : s.tag} · {ar ? s.dateAr : s.date}
                {s.kind === "call" && (
                  <span
                    className={`ms-3 inline-block border px-2 py-0.5 text-[10px] ${
                      isCallClosed(s)
                        ? "border-ivory/40 text-ivory/70"
                        : "border-gold-light text-gold-light"
                    }`}
                  >
                    {callStatus(s, ar)}
                  </span>
                )}
              </p>
              <h3 className="mt-4 max-w-3xl text-h2 font-medium">
                {ar ? s.titleAr : s.title}
              </h3>
              <span className="eyebrow mt-6 inline-block border-b border-gold-light pb-1">
                {s.kind === "story"
                  ? ar
                    ? "اقرأ المستجد ←"
                    : "Read the update →"
                  : isCallClosed(s)
                    ? ar
                      ? "اعرف ما التالي ←"
                      : "See what's next →"
                    : ar
                      ? "شارك ←"
                      : "Take part →"}
              </span>
            </div>
          </button>
        ))}
        <div className="absolute top-6 end-6 flex gap-2">
          {news.map((_, k) => (
            <span key={k} className="h-0.5 w-10 overflow-hidden bg-ivory/25">
              <span
                className="block h-full bg-gold-light"
                style={{
                  width: k === i ? "100%" : k < i ? "100%" : "0%",

                  transition:
                    k === i && open === null ? "width 6s linear" : "none",
                }}
              />
            </span>
          ))}
        </div>
      </div>

      {n && open !== null && (
        <Dialog
          open
          onClose={() => setOpen(null)}
          onBackdropClick={() => setOpen(null)}
          labelledBy={`whatsnew-title-${open}`}
          className="flex justify-end bg-navy-3/60 backdrop-blur-sm"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-ivory animate-slide-in"
          >
            <div className="relative h-72 shrink-0 bg-navy">
              <img
                src={img(n.id, 900)}
                alt={ar ? n.titleAr : n.title}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
              <button
                onClick={() => setOpen(null)}
                aria-label={ar ? "إغلاق" : "Close"}
                className="absolute top-4 end-4 grid h-10 w-10 place-items-center bg-ivory text-navy"
              >
                ✕
              </button>
            </div>
            <div className="flex flex-1 flex-col p-8">
              <p className="eyebrow text-gold-strong">
                {ar ? n.tagAr : n.tag} · {ar ? n.dateAr : n.date}
                {n.aiGenerated && (
                  <span className="ms-2 text-xs border border-line px-2 py-0.5 rounded text-navy-2 bg-ivory/30">
                    {ar ? "مساعدة بالذكاء الاصطناعي" : "AI-assisted"}
                  </span>
                )}
                {n.kind === "call" && (
                  <span
                    className={`ms-2 inline-block border px-2 py-0.5 text-xs ${
                      closed
                        ? "border-line text-slate"
                        : "border-gold-strong text-gold-strong"
                    }`}
                  >
                    {callStatus(n, ar)}
                  </span>
                )}
              </p>
              <h3
                id={`whatsnew-title-${open}`}
                className="mt-4 text-4xl leading-tight font-medium"
              >
                {ar ? n.titleAr : n.title}
              </h3>
              <p className="mt-5 text-lg leading-relaxed text-navy-2">
                {ar ? n.bodyAr : n.body}
              </p>

              {n.kind === "story" && typeof n.likes === "number" ? (
                <button
                  onClick={() => setLiked({ ...liked, [open]: !liked[open] })}
                  aria-pressed={!!liked[open]}
                  className={`mt-8 inline-flex w-max items-center gap-3 border px-4 py-2 transition ${
                    liked[open]
                      ? "border-gold bg-gold/10 text-navy"
                      : "border-line hover:border-navy"
                  }`}
                >
                  <span
                    className={`transition-transform ${
                      liked[open] ? "scale-125 text-gold-strong" : ""
                    }`}
                  >
                    {liked[open] ? "♥" : "♡"}
                  </span>
                  <span className="tabular-nums">
                    {n.likes + (liked[open] ? 1 : 0)}
                  </span>{" "}
                  {ar ? "وجدوه مفيدًا" : "people found this useful"}
                </button>
              ) : (
                <div className="mt-8 border border-line bg-ivory-2/60 p-4">
                  <p className="eyebrow text-slate">
                    {ar ? "حالة الدعوة" : "Call status"}
                  </p>
                  <p className="mt-2 text-sm text-navy">
                    {closed
                      ? ar
                        ? `أُغلقت في ${n.dateAr}`
                        : `Closed on ${n.date}`
                      : n.deadline
                        ? ar
                          ? `مفتوحة حتى ${n.dateAr}`
                          : `Open until ${n.date}`
                        : ar
                          ? "مفتوحة الآن"
                          : "Open now"}
                  </p>
                  {typeof n.seats === "number" && (
                    <p className="mt-1 text-sm text-navy-2">
                      {ar
                        ? `${n.seats} مقعدًا متاحًا`
                        : `${n.seats} seats available`}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-auto pt-6">
                <form
                  ref={form.formProps.ref}
                  noValidate
                  onSubmit={(e) => {
                    e.preventDefault()
                    if (primary) runAction(primary)
                  }}
                >
                  {needsEmail && (
                    <label className="block">
                      <span className="eyebrow text-slate">
                        {ar ? "بريدك الإلكتروني" : "Your email"}
                      </span>
                      <input
                        {...form.input("email")}
                        type="email"
                        autoComplete="email"
                        inputMode="email"
                        placeholder="you@example.com"
                        className={`mt-2 w-full border-b bg-transparent py-2 text-sm focus:border-gold-strong focus:outline-none ${
                          form.error("email")
                            ? "border-error"
                            : "border-navy/20"
                        }`}
                      />
                      {form.error("email") ? (
                        <p
                          id={form.errorId("email")}
                          role="alert"
                          className="mt-2 text-xs font-medium text-error"
                        >
                          {form.error("email")}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-slate">
                          {ar
                            ? "نستخدمه للرد على هذا الطلب فقط."
                            : "We use it only to reply to this request."}
                        </p>
                      )}
                    </label>
                  )}

                  {n.kind === "story" && (
                    <fieldset className="mt-6 border-t border-line pt-6">
                      <legend className="eyebrow text-slate mb-4">
                        {ar
                          ? "ابقَ على اطلاع (اختياري)"
                          : "Stay in the loop (optional)"}
                      </legend>
                      <p className="text-xs text-slate mb-4">
                        {ar
                          ? "اختر القوائم التي تريدها. يمكنك إلغاء الاشتراك في أي وقت."
                          : "Choose the lists you want. Unsubscribe anytime."}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {MARKETING_LISTS.map((list) => (
                          <label
                            key={list.value}
                            className="flex items-start gap-3 p-3 border border-line rounded-lg hover:border-gold-light hover:bg-ivory transition cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={marketingConsent[list.value]}
                              onChange={(e) =>
                                setMarketingConsent((prev) => ({
                                  ...prev,
                                  [list.value]: e.target.checked,
                                }))
                              }
                              className="mt-1 h-4 w-4 shrink-0 rounded border-line text-gold-strong focus:ring-2 focus:ring-gold focus:ring-offset-2"
                            />
                            <div>
                              <span className="block font-medium text-sm text-navy">
                                {ar ? list.labelAr : list.label}
                              </span>
                              <p className="mt-0.5 text-xs text-slate">
                                {ar
                                  ? list.descriptionAr
                                  : list.description}
                              </p>
                            </div>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  <label className="flex items-start gap-3 mt-5 border-t border-line pt-4">
                    <input
                      {...form.checkbox("terms")}
                      type="checkbox"
                      className={`mt-1 h-4 w-4 shrink-0 rounded text-gold-strong focus:ring-2 focus:ring-gold focus:ring-offset-2 ${
                        form.error("terms")
                          ? "border-error ring-1 ring-error"
                          : "border-line"
                      }`}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="block font-medium text-sm text-navy">
                        {ar ? "أوافق على " : "I accept the "}
                        <a
                          href="/legal/privacy-policy/"
                          className="underline decoration-gold underline-offset-2 hover:text-navy"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {ar ? "سياسة الخصوصية" : "Privacy Policy"}
                        </a>{" "}
                        {ar ? " و " : " and "}
                        <a
                          href="/legal/terms-of-service/"
                          className="underline decoration-gold underline-offset-2 hover:text-navy"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {ar ? "شروط الخدمة" : "Terms of Service"}
                        </a>
                      </span>
                      <p className="mt-1 text-xs text-slate">
                        {ar
                          ? "بإرسال هذا الطلب، أنت تقبل معالجة بياناتك وفقًا لسياسة الخصوصية."
                          : "By submitting this request, you accept processing of your data per the Privacy Policy."}
                      </p>
                      {form.error("terms") && (
                        <p
                          id={form.errorId("terms")}
                          role="alert"
                          className="mt-2 text-xs font-medium text-error"
                        >
                          {form.error("terms")}
                        </p>
                      )}
                    </div>
                  </label>

                  {itemActions.length > 0 ? (
                    <div
                      className={`mt-5 grid gap-px bg-line ${
                        itemActions.length > 1
                          ? "grid-cols-1 sm:grid-cols-2"
                          : "grid-cols-1"
                      }`}
                    >
                      {itemActions.map((a, k) => (
                        <button
                          key={a.key}
                          type="button"
                          onClick={() => runAction(a)}
                          disabled={form.isSubmitting}
                          aria-busy={
                            (form.isSubmitting &&
                              actionRef.current?.key === a.key) ||
                            undefined
                          }
                          className={`p-5 text-start transition disabled:opacity-60 ${
                            k === 0
                              ? "bg-navy text-ivory hover:bg-navy-2"
                              : "bg-ivory hover:bg-ivory-2"
                          }`}
                        >
                          <span
                            className={`eyebrow block ${
                              k === 0 ? "text-gold-light" : "text-gold-strong"
                            }`}
                          >
                            0{k + 1}
                          </span>
                          <span className="mt-2 block font-display text-xl">
                            {ar ? a.labelAr : a.label}
                          </span>
                          <span
                            className={`mt-1 block text-xs ${
                              k === 0 ? "text-ivory/70" : "text-slate"
                            }`}
                          >
                            {a.needsEmail
                              ? ar
                                ? "سنرد بالبريد"
                                : "We reply by email"
                              : ar
                                ? "بدون بريد إلكتروني"
                                : "No email needed"}
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-5 border border-line p-4 text-sm text-slate">
                      {ar
                        ? "أُغلقت هذه الدعوة. تابعنا لمعرفة الدعوة القادمة."
                        : "This call has closed. Follow us for the next one."}
                    </p>
                  )}

                  {open !== null && <Turnstile key={open} containerRef={verification} theme="dark" />}
                  {form.submitError && (
                    <p role="alert" className="eyebrow mt-4 text-error">
                      ✕ {form.submitError}
                    </p>
                  )}
                  {toast && (
                    <p role="status" className="eyebrow mt-4 text-ok">
                      ✓ {toast.text}
                    </p>
                  )}
                </form>
              </div>
            </div>
          </aside>
        </Dialog>
      )}
    </section>
  )
}
