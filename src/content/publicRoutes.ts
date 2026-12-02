/*
 * Public route helpers, shared by the prerender hook
 * (pages/index/+onBeforePrerenderStart.ts) and scripts/gen-sitemap.mjs.
 *
 * The committed manifest is the source of truth for which public routes exist,
 * so builds and CI never depend on a live API. Published detail-page metadata
 * is committed in DETAIL_META and used whenever the API is unavailable.
 *
 * This module is imported by a plain `node` script, so it must stay free of
 * aliases, React, other browser-only imports and `import.meta.env`.
 */

export type PublicSlugMap = Record<string, string[]>

export const PUBLIC_ORIGIN = "https://askterramorph.com"

/* Deterministic public route manifest. The sitemap and prerender hook must be
   able to agree without calling a live API, so the current published CMS slugs
   are committed here rather than fetched at build time. If the CMS adds a new
   slug, update this manifest in the same change that publishes it. */
export const STATIC_ROUTES = [
  "/",
  "/for",
  "/evidence",
  "/method",
  "/knowledge",
  "/learning",
  "/about",
  "/join",
  "/contact",
  "/morphe",
] as const

export const LEGAL_ROUTES = [
  "/legal",
  "/legal/privacy-policy",
  "/legal/terms-of-service",
  "/legal/cookie-policy",
  "/legal/dmca-policy",
  "/legal/sub-processors",
] as const

export const DATA_REQUEST_ROUTES = ["/data-request", "/unsubscribe"] as const

export const CMS_SLUGS: PublicSlugMap = {
  cases: [
    "blended-finance-case",
    "governorate-investment-map-case",
    "tvet-curricula-case",
  ],
  publications: [
    "governorate-investment-climate-reform",
    "led-diagnostic-toolkit",
    "leverage-ratios-tvet-partnerships",
    "mandate-note-survives-reshuffle",
    "mandate-note-template",
    "small-firms-large-outcomes",
  ],
  instruments: [
    "binding-constraint-diagnostic",
    "blended-finance-structuring",
    "coalition-consultation-design",
    "investment-land-bank-maps",
    "regulatory-burden-review",
  ],
  courses: [
    "local-economic-development-practitioner",
    "tailored-diagnostics-public-institutions",
    "train-the-trainer-terramorph-method",
    "welcome-method-onboarding",
  ],
  experts: [
    "hanaa-soliman",
    "ingrid-lindqvist",
    "kwame-mensah",
    "leila-haddad",
    "marcus-adeyemi",
    "tariq-mansour",
  ],
  vacancies: [
    "data-analyst-gis",
    "learning-associate",
    "led-field-coordinator",
    "senior-policy-analyst",
  ],
  partners: [
    "aast-academy",
    "delta-impact-fund",
    "giz-programme",
    "landell-mills",
  ],
  initiatives: [
    "investment-climate-tracker",
    "local-leverage-index",
    "tvet-demand-register",
  ],
}

/* Verified title/description copy captured from the published detail pages on
   2026-11-29. The public API can be unavailable at build time (it returned 503
   during this audit), so committing the already-published metadata keeps these
   URLs titled and indexable without inventing content. `description: ""` means
   the published page genuinely has no meta description — do not fill it in
   without owner approval. */
export const DETAIL_META: Record<string, {
  title: string
  description: string
}> = {
  "/evidence/blended-finance-case": {
    title:
      "Blended-finance structure for a women-led agri-processing cooperative",
    description: "",
  },
  "/evidence/governorate-investment-map-case": {
    title:
      "A governorate investment map that moved EGP 1.2bn into three industrial zones",
    description: "",
  },
  "/evidence/tvet-curricula-case": {
    title:
      "Re-tooling 14 technical schools around employer-validated curricula",
    description: "",
  },
  "/knowledge/governorate-investment-climate-reform": {
    title: "Investment climate reform at the governorate level",
    description:
      "What a governorate can change without waiting for national legislation.",
  },
  "/knowledge/led-diagnostic-toolkit": {
    title: "LED diagnostic toolkit — open licence",
    description:
      "The diagnostic we use to name a binding constraint, released under an open licence.",
  },
  "/knowledge/leverage-ratios-tvet-partnerships": {
    title: "Leverage ratios in public–private TVET partnerships",
    description:
      "A working paper on what public money actually leverages in employer-led skills partnerships.",
  },
  "/knowledge/mandate-note-survives-reshuffle": {
    title: "Writing a mandate note that survives a ministerial reshuffle",
    description:
      "The mandate note is the cheapest insurance a public engagement can buy.",
  },
  "/knowledge/mandate-note-template": {
    title: "Mandate note template",
    description:
      "A four-page template for fixing the question, the client and the decision before work starts.",
  },
  "/knowledge/small-firms-large-outcomes": {
    title: "Ep. 12 — Small firms, large outcomes",
    description:
      "A conversation about why small firms can move large public outcomes.",
  },
  "/method/binding-constraint-diagnostic": {
    title: "Binding-constraint diagnostic",
    description: "Names the binding constraint, not a list of everything.",
  },
  "/method/blended-finance-structuring": {
    title: "Blended-finance structuring",
    description: "Tranches that make a project investable.",
  },
  "/method/coalition-consultation-design": {
    title: "Coalition & consultation design",
    description: "Builds the coalition and records the objections.",
  },
  "/method/investment-land-bank-maps": {
    title: "Investment & land-bank maps",
    description: "Places bankable uses where the services already are.",
  },
  "/method/regulatory-burden-review": {
    title: "Regulatory burden review",
    description: "Measures the real cost of rules and ranks removals.",
  },
  "/learning/local-economic-development-practitioner": {
    title: "Local economic development — practitioner course",
    description:
      "A practitioner course in reading a local economy and choosing the lever that moves it.",
  },
  "/learning/tailored-diagnostics-public-institutions": {
    title: "Tailored diagnostics for public institutions",
    description:
      "A closed cohort for one institution, built around one live decision.",
  },
  "/learning/train-the-trainer-terramorph-method": {
    title: "Train-the-trainer: the TerraMorph method",
    description:
      "Certification for people who will teach the method inside their own institution.",
  },
  "/learning/welcome-method-onboarding": {
    title: "Welcome method — onboarding for new teams",
    description:
      "Orientation for a client team joining a TerraMorph engagement.",
  },
  "/join/hanaa-soliman": {
    title: "Dr. Hanaa Soliman",
    description:
      "Education systems specialist with a focus on employer-validated TVET curricula.",
  },
  "/join/ingrid-lindqvist": {
    title: "Dr. Ingrid Lindqvist",
    description:
      "Labour economist working on skills matching and activation policy.",
  },
  "/join/kwame-mensah": {
    title: "Dr. Kwame Mensah",
    description:
      "Agribusiness specialist in cooperative structures and value-chain finance.",
  },
  "/join/leila-haddad": {
    title: "Dr. Leila Haddad",
    description:
      "Public-health systems specialist focused on delivery in fragile settings.",
  },
  "/join/marcus-adeyemi": {
    title: "Prof. Marcus Adeyemi",
    description:
      "Economist working on investment climate and public-finance reform.",
  },
  "/join/tariq-mansour": {
    title: "Eng. Tariq Mansour",
    description:
      "Energy engineer with corridor and utility-scale project experience.",
  },
  "/join/data-analyst-gis": {
    title: "Data analyst (GIS)",
    description: "Builds and maintains our land-bank maps and index products.",
  },
  "/join/learning-associate": {
    title: "Learning associate",
    description: "Supports the course catalogue and train-the-trainer cohorts.",
  },
  "/join/led-field-coordinator": {
    title: "LED field coordinator",
    description:
      "Runs field delivery for governorate engagements in Upper Egypt.",
  },
  "/join/senior-policy-analyst": {
    title: "Senior policy analyst",
    description:
      "Owns regulatory and investment-climate briefs. Reports to the Director, Policy & Governance.",
  },
  "/about/aast-academy": {
    title: "AAST Academy",
    description:
      "Academic partner for train-the-trainer certification and paid internships.",
  },
  "/about/delta-impact-fund": {
    title: "Delta Impact Fund",
    description:
      "Impact investor in women-led agri-processing cooperatives in the Delta.",
  },
  "/about/giz-programme": {
    title: "GIZ programme",
    description:
      "Delivery partner on employer-validated TVET reform across fourteen technical schools.",
  },
  "/about/landell-mills": {
    title: "Landell Mills",
    description:
      "Prime contractor on regional local-economic-development frameworks.",
  },
  "/about/investment-climate-tracker": {
    title: "Investment Climate Tracker",
    description: "A quarterly read of the reforms firms can actually feel.",
  },
  "/about/local-leverage-index": {
    title: "Local Leverage Index",
    description:
      "A comparable measure of how much public money leverages per governorate.",
  },
  "/about/tvet-demand-register": {
    title: "TVET Demand Register",
    description: "Employer-confirmed demand, by occupation and governorate.",
  },
}

/* Canonical URLs end with a slash. Vike route paths stay slashless so the
   prerenderer and in-app links keep working; only public-facing URLs change. */
export function canonicalPath(path: string): string {
  const trimmed = path.trim()
  if (!trimmed || trimmed === "/") return "/"
  const absolute = trimmed.startsWith("/") ? trimmed : `/${trimmed}`
  return `${absolute.replace(/\/+$/, "")}/`
}

export function canonicalPaths(paths: Iterable<string>): string[] {
  return [...new Set([...paths].map(canonicalPath))]
}

export function basePublicRoutes(): string[] {
  return [
    ...STATIC_ROUTES,
    ...LEGAL_ROUTES,
    ...DATA_REQUEST_ROUTES,
    ...cmsPaths(CMS_SLUGS),
  ]
}

/* Which section route serves each CMS collection. Multiple collections may
   share a section (e.g. `/evidence` serves both assignments and cases). */
export const CMS_ROUTE_BASE: Record<string, string> = {
  cases: "/evidence",

  publications: "/knowledge",

  instruments: "/method",

  courses: "/learning",

  experts: "/join",

  vacancies: "/join",

  partners: "/about",

  initiatives: "/about",

  team: "/about",

  audiences: "/hub",
}

/* Human section titles, mirrored from `pages/+Head.tsx` so detail pages can
   build a breadcrumb without importing React. */
export const SECTION_TITLES: Record<string, string> = {
  "/evidence": "Evidence",
  "/knowledge": "Knowledge",

  "/method": "Method",

  "/learning": "Learning",

  "/join": "Join",

  "/about": "About",

  "/hub": "Who we serve",
}

export function collectionsForSection(section: string): string[] {
  return Object.entries(CMS_ROUTE_BASE)
    .filter(([, base]) => base === section)
    .map(([collection]) => collection)
}

/* Metadata returned by the public content detail endpoint, normalised so the
   prerender hook, the sitemap script and `+Head.tsx` can all consume it. */
export type DetailMeta = {
  title: string

  description?: string

  section: string

  sectionPath: string

  path: string
}

export async function fetchDetailMeta(
  section: string,

  slug: string,

  base: string = publicApiBase(),

  timeoutMs = 4000,
): Promise<DetailMeta | null> {
  for (const collection of collectionsForSection(section)) {
    try {
      const response = await fetch(
        `${base}/api/v1/public/content/${collection}/${encodeURIComponent(
          slug.trim(),
        )}`,
        {
          headers: { accept: "application/json" },

          signal: AbortSignal.timeout(timeoutMs),
        },
      )

      if (!response.ok) continue

      const item = (await response.json()) as {
        title?: string

        description?: string

        seo?: {
          title?: string

          description?: string
        } | null

        data?: Record<string, unknown>
      }

      const seo = item.seo ?? {}

      return {
        title: seo.title ?? item.title ?? slug,

        description:
          seo.description ?? item.description ?? localizedMeta(item.data),

        section,

        sectionPath: section,

        path: `${section}/${encodeURIComponent(slug.trim())}`,
      }
    } catch {
      // Try the next collection sharing this section; a 404 in one collection
      // is not fatal when another collection may own the slug.
      continue
    }
  }

  /* The API is a separate origin and may be down at build time. Fall back to
     the published copy committed above rather than degrading to "Page not
     found" + noindex. */
  const fallback = DETAIL_META[`${section}/${slug.trim()}`]
  if (fallback) {
    return {
      title: fallback.title,
      description: fallback.description,
      section,
      sectionPath: section,
      path: `${section}/${encodeURIComponent(slug.trim())}`,
    }
  }

  return null
}

function localizedMeta(data: Record<string, unknown> | undefined): string {
  if (!data || typeof data !== "object") return ""

  const description =
    data.description ??
    data.descriptionEn ??
    data.descriptionAr ??
    data.meta ??
    data.short ??
    data.standfirst

  return typeof description === "string" && description.trim()
    ? description
    : ""
}

/* Turn the slug map into de-duplicated route paths. `existing` seeds the set so
   a static route and a CMS route never produce the same prerender URL twice. */
export function cmsPaths(
  slugs: PublicSlugMap,
  existing: Iterable<string> = [],
): string[] {
  const seen = new Set(existing)

  const paths: string[] = []

  for (const [collection, list] of Object.entries(slugs)) {
    const base = CMS_ROUTE_BASE[collection]

    if (!base || !Array.isArray(list)) continue

    for (const slug of list) {
      if (typeof slug !== "string" || !slug.trim()) continue

      const path = `${base}/${encodeURIComponent(slug.trim())}`

      if (seen.has(path)) continue

      seen.add(path)

      paths.push(path)
    }
  }

  return paths
}

/* Where to read public content from. Every caller is a server-side `+data.ts`
   hook, so `process.env` is always available; keeping this module free of
   `import.meta.env` also lets the plain-Node sitemap script import it without a
   Vike env warning. In production the API is a separate origin; in development
   the Vite proxy forwards `/api` to the local backend. PUBLIC_API_URL,
   VITE_API_URL or VITE_PROXY_TARGET can override either. */
export function publicApiBase(): string {
  const env: Record<string, string | undefined> =
    typeof process !== "undefined" && process.env ? process.env : {}

  const explicit =
    env.PUBLIC_API_URL ?? env.VITE_API_URL ?? env.VITE_PROXY_TARGET

  if (explicit) return explicit.replace(/\/+$/, "")

  return env.NODE_ENV === "production"
    ? "https://api.askterramorph.com"
    : "http://localhost:4000"
}

export async function fetchPublicSlugs(
  base: string = publicApiBase(),
  timeoutMs = 4000,
): Promise<PublicSlugMap> {
  const response = await fetch(`${base}/api/v1/public/slugs`, {
    headers: { accept: "application/json" },

    signal: AbortSignal.timeout(timeoutMs),
  })

  if (!response.ok) {
    throw new Error(`public slugs: HTTP ${response.status}`)
  }

  const body = (await response.json()) as { collections?: PublicSlugMap }

  return body.collections ?? {}
}
