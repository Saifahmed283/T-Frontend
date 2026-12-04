import fs from 'node:fs'
import path from 'node:path'

import { test, expect } from '@playwright/test'

/* Artifact-level checks that must hold in the built output, not just in a dev
   server. Browser-visible behavior stays in the existing Playwright suites. */
const DIST = path.join(process.cwd(), 'dist/client')

function readDist(rel: string): string {
  const file = path.join(DIST, rel)
  expect(fs.existsSync(file), `missing built artifact: ${rel}`).toBe(true)
  return fs.readFileSync(file, 'utf8')
}

function jsonLdTypes(html: string): string[] {
  return [
    ...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g),
  ]
    .map((match) => JSON.parse(match[1])['@type'])
    .flatMap((type) => (Array.isArray(type) ? type : [type]))
}

test.describe('Final regression gate: SEO/GEO, privacy and static security', () => {
  test('sitemap is canonical and complete', () => {
    const body = readDist('sitemap.xml')
    const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])

    expect(new Set(locs).size).toBe(locs.length)
    expect(locs.every((url) => url.startsWith('https://askterramorph.com/'))).toBe(true)
    expect(locs.every((url) => url.endsWith('/'))).toBe(true)
    for (const pathname of [
      '/',
      '/for/',
      '/legal/sub-processors/',
      '/data-request/',
      '/unsubscribe/',
      '/evidence/blended-finance-case/',
    ]) {
      expect(locs).toContain(`https://askterramorph.com${pathname}`)
    }
  })

  test('robots and llms files keep public discovery open', () => {
    const robots = readDist('robots.txt')
    const llms = readDist('llms.txt')

    expect(robots).toContain('User-agent: *')
    expect(robots).toContain('Allow: /')
    expect(robots).toContain('Disallow: /dashboard')
    expect(robots).toContain('Disallow: /reset-password')
    expect(robots).not.toMatch(/^Disallow:\s*\/\s*$/m)

    expect(llms).toContain('hello@askterramorph.com')
    expect(llms).toContain('5 Baghdad St., Heliopolis, Cairo, Egypt')
  })

  test('security.txt is published at both canonical paths', () => {
    const wellKnown = readDist('.well-known/security.txt')
    const legacy = readDist('security.txt')

    expect(wellKnown).toBe(legacy)
    expect(wellKnown).toContain('Contact: mailto:hello@askterramorph.com')
    expect(wellKnown).toContain(
      'Canonical: https://askterramorph.com/.well-known/security.txt',
    )
  })

  test('static hardening headers remain in the deployment config', () => {
    const htaccess = readDist('.htaccess')

    for (const header of [
      'X-Content-Type-Options "nosniff"',
      'Referrer-Policy "strict-origin-when-cross-origin"',
      'Strict-Transport-Security "max-age=31536000"',
      'Permissions-Policy',
      'Cross-Origin-Opener-Policy "same-origin"',
      'Cross-Origin-Resource-Policy "same-site"',
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'self'",
    ]) {
      expect(htaccess).toContain(header)
    }
  })

  test('structured data uses precise page types and canonical identity', () => {
    const contact = readDist('contact/index.html')
    const privacy = readDist('legal/privacy-policy/index.html')
    const detail = readDist('evidence/blended-finance-case/index.html')

    expect(jsonLdTypes(contact)).toContain('ContactPage')
    expect(jsonLdTypes(privacy)).toContain('WebPage')
    expect(jsonLdTypes(privacy)).not.toContain('CollectionPage')
    expect(jsonLdTypes(detail)).toContain('WebPage')
    expect(jsonLdTypes(detail)).not.toContain('CollectionPage')

    expect(contact).toContain('"email":"hello@askterramorph.com"')
    expect(contact).toContain('"streetAddress":"5 Baghdad St."')
    expect(contact).toContain('"addressLocality":"Heliopolis"')
  })

  test('dedicated section pages ship real canonical navigation links', () => {
    const sectionPaths = [
      'for',
      'evidence',
      'method',
      'knowledge',
      'learning',
      'about',
      'join',
      'contact',
    ]
    const canonicalTabs = [
      '/evidence/',
      '/method/',
      '/knowledge/',
      '/learning/',
      '/about/',
      '/join/',
    ]

    for (const section of sectionPaths) {
      const html = readDist(`${section}/index.html`)
      const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? ""
      const hrefs = [
        ...header.matchAll(/<a[^>]+href="([^"]+)"/g),
      ].map((match) => match[1])

      for (const href of canonicalTabs) {
        expect(hrefs, `${section} → ${href}`).toContain(href)
      }
      expect(
        hrefs.filter((href) => href.startsWith('#')),
        `${section} has dead hash links`,
      ).toEqual([])

      const internal = hrefs.filter(
        (href) => href.startsWith('/') && !href.startsWith('//'),
      )
      expect(
        internal.every((href) => href.endsWith('/')),
        `${section} has non-canonical internal header links`,
      ).toBe(true)
    }
  })

  test('consent defaults are denied and GTM is absent from the initial document', () => {
    const html = readDist('index.html')
    const consentAt = html.indexOf("'consent', 'default'")

    expect(consentAt).toBeGreaterThan(-1)
    expect(html).not.toContain('googletagmanager.com/gtm.js')
    expect(html).toMatch(/analytics_storage:\s*'denied'/)
    expect(html).toMatch(/ad_storage:\s*'denied'/)
    expect(html).toMatch(/ad_user_data:\s*'denied'/)
    expect(html).toMatch(/ad_personalization:\s*'denied'/)
  })
})
