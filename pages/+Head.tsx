import { usePageContext } from "vike-react/usePageContext"
import { useData } from "vike-react/useData"
import {
  canonicalPath,
  PUBLIC_ORIGIN,
  SECTION_TITLES,
  type DetailMeta,
} from "@/content/publicRoutes"
import { useLang } from "@/pages/site/langStore"
import { localePair } from "@/content/arabicRoutes"
import { BRAND, resolve, stripBrand } from "@/lib/headMeta"

const ORIGIN = PUBLIC_ORIGIN
const ORG_ID = `${ORIGIN}/#organization`
const SITE_ID = `${ORIGIN}/#website`
const LOCAL_ID = `${ORIGIN}/#local-business`
const OG_IMAGE = `${ORIGIN}/og-image.png`
const LINKEDIN = "https://www.linkedin.com/company/terramorph"

function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@id": ORG_ID,
    "@type": "Organization",
    name: "TerraMorph",
    legalName: "TerraMorph Advisory LLC",
    url: `${ORIGIN}/`,
    logo: `${ORIGIN}/favicon.svg`,
    email: "hello@askterramorph.com",
    sameAs: [LINKEDIN],
    knowsLanguage: ["ar", "en"],
    identifier: [
      {
        "@type": "PropertyValue",
        propertyID: "Commercial Registration",
        value: "CR No. 184 562",
      },
      {
        "@type": "PropertyValue",
        propertyID: "Tax Identification Number",
        value: "742-118-903",
      },
    ],
  }
}

function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@id": SITE_ID,
    "@type": "WebSite",
    name: BRAND,
    url: `${ORIGIN}/`,
    inLanguage: ["en", "ar"],
    publisher: { "@id": ORG_ID },
  }
}

function localBusinessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@id": LOCAL_ID,
    "@type": "LocalBusiness",
    additionalType: "https://schema.org/ProfessionalService",
    name: "TerraMorph Advisory LLC",
    description:
      "Strategy, policy and transformation advisory for governments, institutions and social enterprises in Egypt and across the region.",
    url: `${ORIGIN}/`,
    image: OG_IMAGE,
    logo: `${ORIGIN}/favicon.svg`,
    email: "hello@askterramorph.com",
    parentOrganization: { "@id": ORG_ID },
    address: {
      "@type": "PostalAddress",
      streetAddress: "5 Baghdad St.",
      addressLocality: "Heliopolis",
      addressRegion: "Cairo",
      addressCountry: "EG",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
        opens: "09:00",
        closes: "17:00",
      },
    ],
    areaServed: [
      { "@type": "Country", name: "Egypt" },
      { "@type": "AdministrativeArea", name: "Middle East and North Africa" },
    ],
    sameAs: [LINKEDIN],
  }
}

function breadcrumbJsonLd(
  canonical: string,
  trail: {
    name: string
    path: string
  }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${canonical}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: BRAND, item: `${ORIGIN}/` },
      ...trail.map((crumb, i) => ({
        "@type": "ListItem",
        position: i + 2,
        name: crumb.name,
        item: `${ORIGIN}${canonicalPath(crumb.path)}`,
      })),
    ],
  }
}

function pageJsonLd({
  canonical,
  title,
  description,
  lang,
  hasBreadcrumb,
  isDetail,
}: {
  canonical: string
  title: string
  description: string
  lang: "en" | "ar"
  hasBreadcrumb: boolean
  isDetail: boolean
}) {
  const isLegalDocument =
    canonical.startsWith(`${ORIGIN}/legal/`) && canonical !== `${ORIGIN}/legal/`

  const type =
    canonical === `${ORIGIN}/contact/`
      ? "ContactPage"
      : canonical === `${ORIGIN}/about/`
        ? "AboutPage"
        : hasBreadcrumb && !isDetail && !isLegalDocument
          ? "CollectionPage"
          : "WebPage"

  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: lang,
    isPartOf: { "@id": SITE_ID },
    breadcrumb: hasBreadcrumb ? { "@id": `${canonical}#breadcrumb` } : undefined,
  }
}

export default function Head() {
  const pageContext = usePageContext()
  const { urlPathname, is404 } = pageContext
  const { lang: preferredLang } = useLang()
  const pair = localePair(urlPathname)
  const lang = pair ? (pair.isArabic ? "ar" : "en") : preferredLang
  /* `useData()` returns `undefined` on routes without a `+data.ts` (for
     example the home page), so guard against `undefined` before destructuring. */
  const detail = useData<{ detail: DetailMeta | null }>()?.detail
  const base = resolve(pair?.base ?? urlPathname, lang)

  /* CMS detail pages (partners, vacancies, cases, publications, …) resolve to
     "Page not found" in `resolve()` because they aren't static routes; the CMS
     meta loaded by `+data.ts` wins so they get a real title, description and
     breadcrumb instead of `noindex`. */
  let { title, description, trail, noindex, localBusiness } = base
  const cmsDetail = detail && detail.title && !is404

  if (cmsDetail) {
    title = `${detail.title} | ${BRAND}`
    description = detail.description ?? base.description
    trail = [
      {
        name: stripBrand(SECTION_TITLES[detail.sectionPath] ?? detail.section),
        path: detail.sectionPath,
      },
      { name: detail.title, path: canonicalPath(detail.path) },
    ]
    noindex = false
  }
  const canonical = `${ORIGIN}${canonicalPath(urlPathname)}`

  const jsonLd: Record<string, unknown>[] = []
  if (is404 || noindex) {
    // no structured data on noindex pages
  } else {
    jsonLd.push(organizationJsonLd())
    if (urlPathname === "/") jsonLd.push(websiteJsonLd())
    if (localBusiness) jsonLd.push(localBusinessJsonLd())
    if (trail) {
      const localizedTrail = pair?.isArabic
        ? trail.map((crumb) => ({
            ...crumb,
            path: localePair(crumb.path)?.ar ?? crumb.path,
          }))
        : trail
      jsonLd.push(breadcrumbJsonLd(canonical, localizedTrail))
    }
    jsonLd.push(
      pageJsonLd({
        canonical,
        title,
        description,
        lang,
        hasBreadcrumb: Boolean(trail),
        isDetail: Boolean(cmsDetail),
      }),
    )
  }

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      {pair && !is404 && (
        <>
          <link rel="alternate" hrefLang="en" href={`${ORIGIN}${canonicalPath(pair.base)}`} />
          <link rel="alternate" hrefLang="ar" href={`${ORIGIN}${canonicalPath(pair.ar)}`} />
          <link rel="alternate" hrefLang="x-default" href={`${ORIGIN}${canonicalPath(pair.base)}`} />
        </>
      )}
      {/* The intro and above-the-fold headings both use these two faces. Keep
          the URLs in sync with src/styles/fonts.css (including ?v=). */}
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/cormorant-garamond-latin.woff2?v=2"
        crossOrigin="anonymous"
      />
      <link
        rel="preload"
        as="font"
        type="font/woff2"
        href="/fonts/jost-latin.woff2?v=2"
        crossOrigin="anonymous"
      />
      {noindex || is404 ? (
        <meta name="robots" content="noindex, follow" />
      ) : null}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={BRAND} />
      <meta property="og:locale" content={lang === "ar" ? "ar_EG" : "en_US"} />
      <meta property="og:url" content={canonical} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={OG_IMAGE} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={OG_IMAGE} />
      {jsonLd.map((block, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(block) }}
        />
      ))}
    </>
  )
}
