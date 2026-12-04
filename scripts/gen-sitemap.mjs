import { writeFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { PAGES } from "../src/content/pages.ts"
import { audiences } from "../src/content/data.ts"
import { arabicPilotUrls } from "../src/content/arabicRoutes.ts"
import {
  PUBLIC_ORIGIN,
  basePublicRoutes,
  canonicalPaths,
} from "../src/content/publicRoutes.ts"

/* Generates public/sitemap.xml from the same deterministic route manifest the
   prerender hook uses. No live API call: CI and local builds must produce the
   same file byte for byte. Published CMS slugs live in the committed manifest
   and are updated in the same change that publishes them. */

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")

const urls = canonicalPaths([
  ...basePublicRoutes(),
  ...PAGES.map((p) => p.path),
  ...audiences.map((a) => `/hub/${a.slug}`),
  ...arabicPilotUrls,
])

const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((path) => `  <url><loc>${PUBLIC_ORIGIN}${path}</loc></url>`),
  "</urlset>",
  "",
].join("\n")

writeFileSync(resolve(root, "public/sitemap.xml"), xml)
console.log(`sitemap.xml: ${urls.length} urls`)
