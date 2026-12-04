import { test, expect } from '@playwright/test'

const ORIGIN = 'https://askterramorph.com'

function canonical(path: string): string {
  const clean = path.split(/[?#]/)[0] || '/'
  return `${ORIGIN}${clean === '/' ? '/' : `${clean.replace(/\/+$/, '')}/`}`
}

// Run in a fresh unauthenticated context to avoid polluting the
// authenticated browser context used by other test files.
test.use({ storageState: undefined })
test.describe('Public routes', () => {
  const routes = [
    { path: '/', title: 'TerraMorph — Strategy, Policy & Transformation Advisory' },
    { path: '/for', title: 'Who we serve' },
    { path: '/evidence', title: 'Evidence' },
    { path: '/method', title: 'Method' },
    { path: '/knowledge', title: 'Knowledge' },
    { path: '/learning', title: 'Learning' },
    { path: '/about', title: 'About' },
    { path: '/join', title: 'Join' },
    { path: '/contact', title: 'Contact' },
    { path: '/legal', title: 'Legal & Compliance' },
    { path: '/legal/privacy-policy', title: 'Privacy Policy' },
    { path: '/legal/sub-processors', title: 'Sub-processors' },
    { path: '/data-request', title: 'Data Subject Request' },
    { path: '/unsubscribe', title: 'Unsubscribe' },
    { path: '/hub/governments', title: 'For governments' },
    { path: '/hub/consultancies', title: 'For consultancies' },
    { path: '/hub/development-partners', title: 'For development partners' },
    { path: '/hub/experts', title: 'Expert network' },
    { path: '/hub/careers', title: 'Careers' },
    { path: '/hub/ngos', title: 'For NGOs' },
    { path: '/hub/business', title: 'For business' },
  ]

  for (const route of routes) {
    test(`loads ${route.path} with correct title and canonical`, async ({ page }) => {
      await page.goto(route.path)
      await expect(page).toHaveTitle(new RegExp(route.title))
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        canonical(route.path),
      )
    })
  }

  test('CMS detail pages keep their published titles without a live API', async ({ page }) => {
    for (const [path, title] of [
      ['/evidence/blended-finance-case', 'Blended-finance structure for a women-led agri-processing cooperative'],
      ['/join/hanaa-soliman', 'Dr. Hanaa Soliman'],
    ]) {
      await page.goto(path, { waitUntil: "domcontentloaded" })
      // The detail fallback is committed copy; allow time for a failed live
      // API lookup to resolve before asserting the published title.
      await expect(page).toHaveTitle(new RegExp(title), { timeout: 15_000 })
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        canonical(path),
        { timeout: 15_000 },
      )
    }
  })

  test('404 page renders for unknown route', async ({ page }) => {
    await page.goto('/definitely-not-a-page')
    await expect(page).toHaveTitle(/Page not found|404|surveyed/i)
    await expect(page.locator('h1')).toBeVisible()
  })

  test('all internal links resolve to canonical 200 URLs', async ({ page }) => {
    await page.goto('/')
    const links = await page.locator('a[href^="/"]').evaluateAll(
      els => els.map(e => e.getAttribute('href')).filter(Boolean)
    )
    const unique = [...new Set(links)]
    const internalLinks = unique.filter(href => href.startsWith('/') && !href.startsWith('//'))
    for (const href of internalLinks.slice(0, 30)) {
      const res = await page.request.get(new URL(canonical(href)).pathname, { timeout: 15000 })
      expect(res.status(), `Canonical link: ${href}`).toBe(200)
    }
  })

  test('sitemap uses canonical URLs and includes legal/data routes', async ({ page }) => {
    const res = await page.request.get('/sitemap.xml')
    expect(res.status()).toBe(200)
    const body = await res.text()
    const locs = [...body.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1])
    expect(new Set(locs).size).toBe(locs.length)
    expect(locs.every(url => url.endsWith('/'))).toBe(true)
    for (const path of ['/', '/for/', '/legal/sub-processors/', '/data-request/', '/unsubscribe/']) {
      expect(locs).toContain(`${ORIGIN}${path}`)
    }
  })
})
