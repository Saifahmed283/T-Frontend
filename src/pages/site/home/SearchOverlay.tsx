import { useEffect, useMemo, useRef, useState } from "react"

import { Dialog } from "@/components/ui"

import { audiences } from "@/content/data"

import { PAGES } from "@/content/pages"
import { canonicalPath } from "@/content/publicRoutes"
import { localePair } from "@/content/arabicRoutes"

import { columnLabelAr, localizedPage } from "@/content/pages.i18n"

import {
  mapAudience,
  usePublicCollection,
} from "@/lib/publicContent"

import type { Lang } from "../types"

const facets = ["Audience", "Method", "Evidence", "Knowledge", "Learning", "About", "Join"] as const
type Facet = (typeof facets)[number]

function facetLabel(facet: Facet, ar: boolean): string {
  if (facet === "Audience") return ar ? "الجمهور" : "Audiences"
  return ar ? columnLabelAr[facet] : facet
}

function searchKey(text: string): string {
  return text.normalize("NFKD")
    .replace(/\p{M}|ـ/gu, "")
    .replace(/(^|\s)لل(?=\p{Script=Arabic})/gu, "$1ال")
    .replace(/ى/gu, "ي")
    .toLowerCase()
}

export function SearchOverlay({
  onClose,

  lang,
}: {
  onClose: () => void

  lang: Lang
}) {
  const ar = lang === "ar"

  const [q, setQ] = useState("")
  const [facet, setFacet] = useState<Facet | "all">("all")
  const resultLink = (path: string) => canonicalPath((ar && localePair(path)?.ar) || path)

  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    ref.current?.focus()
  }, [])

  /* Search only visible content; hidden collections should not be fetched just
     because someone opens the search dialog. */

  const audienceFeed = usePublicCollection("audiences", {
    pageSize: 20,

    pollMs: 0,
  })

  const all = useMemo(() => {
    const audienceRows =
      audienceFeed.live && audienceFeed.items.length
        ? audienceFeed.items

            .map(mapAudience)

            .sort((a, b) => a.order - b.order)

            .map((a) => ({
              type: "Audience" as const,

              title: ar ? a.ar : a.label,

              href: `/hub/${a.slug}`,
            }))
        : audiences.map((a) => ({
            type: "Audience" as const,

            title: ar ? a.ar : a.label,

            href: `/hub/${a.slug}`,
          }))

    return [
      ...audienceRows,
      ...PAGES.map((page) => {
        const localized = localizedPage(page, lang)
        return {
          type: page.column,
          title: localized.title,
          href: page.path,
          description: localized.meta,
        }
      }),
    ]
  }, [
    ar, lang,

    audienceFeed,
  ])

  const words = searchKey(q.trim()).split(/\s+/).filter(Boolean)
  const showResults = words.length > 0 || facet !== "all"
  const res = showResults ? all.filter((row) => {
    if (facet !== "all" && row.type !== facet) return false
    const searchable = searchKey(`${row.title} ${facetLabel(row.type, ar)} ${"description" in row ? row.description ?? "" : ""}`)
    return words.every((word) => searchable.includes(word))
  }) : []

  return (
    <Dialog
      open
      onClose={onClose}
      onBackdropClick={onClose}
      labelledBy="search-overlay-title"
      className="bg-navy-3/70 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-in mx-auto mt-[10vh] w-[min(760px,92vw)] bg-ivory shadow-2xl"
      >
        <h2 id="search-overlay-title" className="sr-only">
          {ar ? "بحث" : "Search"}
        </h2>
        <div className="flex items-center gap-4 border-b border-line px-6">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
          <input
            ref={ref}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label={ar ? "ابحث في الموقع" : "Search the site"}
            placeholder={
              ar
                ? "ابحث عن الخدمات والجمهور والمنهج…"
                : "Search services, audiences and methods…"
            }
            className="w-full bg-transparent py-5 font-display text-2xl focus:outline-none"
          />
          <button onClick={onClose} aria-label={ar ? "إغلاق البحث" : "Close search"} className="eyebrow text-slate">
            Esc
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-6 py-3">
          <label className="flex items-center gap-2 text-sm">
            {ar ? "نوع المحتوى" : "Content type"}
            <select
              value={facet}
              onChange={(e) => setFacet(e.target.value as Facet | "all")}
              className="border border-line bg-ivory px-3 py-2 text-navy"
            >
              <option value="all">{ar ? "الكل" : "All types"}</option>
              {facets.map((type) => <option key={type} value={type}>{facetLabel(type, ar)}</option>)}
            </select>
          </label>
          {showResults && (
            <span role="status" className="text-sm text-slate">
              {ar ? `عدد النتائج: ${res.length}` : `${res.length} ${res.length === 1 ? "result" : "results"}`}
            </span>
          )}
        </div>
        <ul className="max-h-[50vh] overflow-y-auto">
          {res.map((r) => (
            <li key={r.href}>
              <a
                href={resultLink(r.href)}
                onClick={onClose}
                className="flex items-center justify-between gap-4 px-6 py-4 transition hover:bg-ivory-2"
              >
                <span>{r.title}</span>
                <span className="eyebrow shrink-0 text-gold-strong">
                  {facetLabel(r.type, ar)}
                </span>
              </a>
            </li>
          ))}
          {showResults && !res.length && (
            <li className="px-6 py-8 text-slate">
              {ar
                ? "لا توجد نتائج مطابقة. غيّر نوع المحتوى أو جرّب أحد مراكز الجمهور:"
                : "No matching results. Change the content type or try an audience hub:"}
              <div className="mt-4 flex flex-wrap gap-2">
                {audiences.slice(0, 4).map((a) => (
                  <a
                    key={a.slug}
                    href={resultLink(`/hub/${a.slug}`)}
                    onClick={onClose}
                    className="border border-line px-3 py-1.5 text-sm hover:border-navy"
                  >
                    {ar ? a.ar : a.label}
                  </a>
                ))}
              </div>
            </li>
          )}
          {!showResults && (
            <li className="eyebrow px-6 py-6 text-slate">
              {ar
                ? "اكتب كلمة للبحث أو اختر نوع المحتوى."
                : "Enter a keyword or choose a content type."}
            </li>
          )}
        </ul>
      </div>
    </Dialog>
  )
}
