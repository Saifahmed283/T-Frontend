import { test, expect } from '@playwright/test'

/* Navigation must use real canonical routes now that section URLs render their
   own page bodies. Hash links on a dedicated section page only move the URL
   fragment and leave the visitor on the same page. */

test.use({ storageState: undefined })

const primaryLink = (page: import('@playwright/test').Page, label: string) =>
  page
    .locator('header nav[aria-label="Primary"] > div > a')
    .filter({ hasText: label })

/* GTM's cross-domain linker can append `_gl` query parameters, and the dev
   server normalizes a trailing slash away. Assert the pathname only. */
async function expectPath(
  page: import('@playwright/test').Page,
  expected: string,
) {
  const normalized = expected.replace(/\/+$/, '') || '/'
  await expect
    .poll(async () => {
      const pathname = new URL(page.url()).pathname.replace(/\/+$/, '') || '/'
      return pathname
    })
    .toBe(normalized)
}

async function gotoPublic(
  page: import('@playwright/test').Page,
  path: string,
) {
  await page.goto(path)
  await expect(page.locator('header')).toHaveAttribute('data-hydrated', 'true')
}

const sectionRoutes = [
  { path: '/evidence/', label: 'Method', target: '/method/', title: 'Method' },
  { path: '/method/', label: 'Knowledge', target: '/knowledge/', title: 'Knowledge' },
  { path: '/knowledge/', label: 'Learning', target: '/learning/', title: 'Learning' },
  { path: '/learning/', label: 'About', target: '/about/', title: 'About' },
  { path: '/about/', label: 'Join', target: '/join/', title: 'Join' },
  { path: '/join/', label: 'Evidence', target: '/evidence/', title: 'Evidence' },
]

for (const route of sectionRoutes) {
  test(`${route.path} header tab opens ${route.target}`, async ({ page }) => {
    await gotoPublic(page,route.path)

    const link = primaryLink(page, route.label)
    await expect(link).toHaveAttribute('href', route.target)

    await link.click()
    await expectPath(page, route.target)
    await expect(page).toHaveTitle(new RegExp(route.title))
  })
}

test('homepage header tabs open dedicated pages', async ({ page }) => {
  await gotoPublic(page,'/')

  const link = primaryLink(page, 'About')
  await expect(link).toHaveAttribute('href', '/about/')

  await link.click()
  await expectPath(page, '/about/')
  await expect(page).toHaveTitle(/About/)
})

test('keyboard activation follows the header route', async ({ page }) => {
  await gotoPublic(page,'/knowledge/')

  const link = primaryLink(page, 'Learning')
  await link.focus()
  await page.keyboard.press('Enter')

  await expectPath(page, '/learning/')
  await expect(page).toHaveTitle(/Learning/)
})

test('changing section tabs returns to the top of the new page', async ({ page }) => {
  await gotoPublic(page,'/evidence/')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
    .toBeGreaterThan(300)

  await primaryLink(page, 'Method').click()
  await expectPath(page, '/method/')
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
    .toBeLessThan(10)
})

test('current section is marked for assistive technology', async ({ page }) => {
  await gotoPublic(page,'/method/')
  await expect(primaryLink(page, 'Method')).toHaveAttribute('aria-current', 'page')
})

test('mobile menu tabs open dedicated pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoPublic(page,'/method/')

  await page.getByRole('button', { name: 'Open menu' }).click()
  const link = page
    .locator('#mobile-menu nav > div > a')
    .filter({ hasText: 'Evidence' })
  await expect(link).toHaveAttribute('href', '/evidence/')

  await link.click()
  await expectPath(page, '/evidence/')
  await expect(page).toHaveTitle(/Evidence/)
})

test('header navigation never uses dead hash links on section pages', async ({ page }) => {
  for (const path of [
    '/evidence/',
    '/method/',
    '/knowledge/',
    '/learning/',
    '/about/',
    '/join/',
  ]) {
    await gotoPublic(page,path)
    const hrefs = await page
      .locator('header nav[aria-label="Primary"] > div > a')
      .evaluateAll((els) => els.map((el) => el.getAttribute('href')))
    expect(hrefs.every((href) => href && !href.startsWith('#')), path).toBe(true)
  }
})
