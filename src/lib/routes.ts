export type SectionId = "for" | "evidence" | "cause" | "knowledge" | "learning" | "about" | "join-board" | "contact"

/**
 * Real path routes for every in-page section, so navigation never mutates a
 * `#hash`. `/method` serves the cause exhibition, `/about` the "who we are"
 * section, `/join` the join board and `/contact` the conversation section.
 */
export const SECTION_ROUTES: Record<string, SectionId> = {
  "/for": "for",
  "/evidence": "evidence",
  "/method": "cause",
  "/knowledge": "knowledge",
  "/learning": "learning",
  "/about": "about",
  "/join": "join-board",
  "/contact": "contact",
}

export const SECTION_PATHS: Record<SectionId, string> = {
  for: "/for",
  evidence: "/evidence",
  cause: "/method",
  knowledge: "/knowledge",
  learning: "/learning",
  about: "/about",
  "join-board": "/join",
  contact: "/contact",
}

export function sectionForPath(path: string): SectionId | null {
  return SECTION_ROUTES[path] ?? null
}

/* Resolve a section from any public path, including detail pages under a
   section (for example `/evidence/blended-finance-case`). Used by navigation to
   mark the current tab even when the page body is a dedicated section route. */
export function sectionFromPath(path: string): SectionId | null {
  const clean = path.replace(/\/+$/, "") || "/"
  const direct = sectionForPath(clean)
  if (direct) return direct

  for (const [prefix, id] of Object.entries(SECTION_ROUTES)) {
    if (clean.startsWith(`${prefix}/`)) return id
  }

  return null
}

export function pathForSection(id: SectionId): string {
  return SECTION_PATHS[id]
}
