import { useEffect, type ComponentType } from "react"

import { Audiences } from "./components/Audiences"
import { HousesAndServices, WhoWeAre } from "@/pages/site/additions"
import {
  Conversation,
  Evidence,
  Join,
  Knowledge,
  Learning,
} from "@/pages/site/home"
import { BRAND, SECTIONS, SECTIONS_AR, stripBrand } from "@/lib/headMeta"
import { pathForSection, type SectionId } from "@/lib/routes"
import SitePage from "./SitePage"
import { useLang } from "./langStore"

/* Dedicated section routes render only their own body. The old pattern loaded
   the entire homepage and scrolled to an anchor, which produced near-duplicate
   HTML on eight public URLs. Each body is reused from the homepage so there is
   one source of truth for the copy. */

const BODIES: Record<SectionId, ComponentType<{ lang: "en" | "ar" }>> = {
  for: Audiences,
  evidence: Evidence,
  cause: HousesAndServices,
  knowledge: Knowledge,
  learning: Learning,
  about: WhoWeAre,
  "join-board": Join,
  contact: Conversation,
}

export default function SectionPage({ section, lang: routeLang }: {
  section: SectionId
  lang?: "en" | "ar"
}) {
  const { lang: preferredLang } = useLang()
  const lang = routeLang ?? preferredLang
  const Body = BODIES[section]
  const path = pathForSection(section)
  const source = lang === "ar" ? (SECTIONS_AR[path] ?? SECTIONS[path]) : SECTIONS[path]

  /* Vike can reuse this component when moving between section routes. Reset the
     viewport explicitly so a tab click never lands halfway down the new page. */
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" })
  }, [section])

  return (
    <SitePage lang={routeLang}>
      <section
        id={section === "join-board" ? "join" : section}
        className="tm-section scroll-mt-40"
      >
        <div className="mx-auto max-w-[1320px] px-5 pt-12 md:px-10 md:pt-16">
          <p className="eyebrow text-gold-strong">{BRAND}</p>
          <h1 className="mt-3 max-w-4xl text-h1 font-medium sm:text-h2">
            {stripBrand(source.title)}
          </h1>
          <p className="mt-4 max-w-3xl text-navy-2">{source.description}</p>
        </div>
        <Body lang={lang} />
      </section>
    </SitePage>
  )
}
