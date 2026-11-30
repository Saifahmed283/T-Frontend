import { PAGES } from "@/content/pages"
import { audiences } from "@/content/data"
import { basePublicRoutes } from "@/content/publicRoutes"

/* Static section routes are prerendered automatically; this hook lists the
   dynamic routes: footer pages, audience hubs, legal/data pages and the
   published CMS slugs. The route manifest is committed, so prerendering never
   depends on a live API and cannot drift from sitemap.xml. */
export default async function onBeforePrerenderStart(): Promise<string[]> {
  const urls = new Set<string>(basePublicRoutes())

  for (const page of PAGES) urls.add(page.path)

  for (const audience of audiences) urls.add(`/hub/${audience.slug}`)

  return [...urls]
}
