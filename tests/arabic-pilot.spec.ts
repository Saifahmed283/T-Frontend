import { expect, test } from '@playwright/test'

const origin = 'https://askterramorph.com'
const pairs = [
  ['/', '/ar/'],
  ['/evidence/', '/ar/evidence/'],
  ['/hub/governments/', '/ar/hub/governments/'],
] as const

for (const [english, arabic] of pairs) {
  test(`${arabic} serves translated HTML with reciprocal language links`, async ({ request }) => {
    const response = await request.get(arabic)
    expect(response.ok()).toBe(true)
    const html = await response.text()
    expect(html).toMatch(/<html(?=[^>]*lang="ar")(?=[^>]*dir="rtl")[^>]*>/)
    expect(html).toMatch(/<title>[^<]*[\u0600-\u06ff]/u)
    expect(html).toMatch(/<h1[\s>].*?[\u0600-\u06ff].*?<\/h1>/su)
    expect(html).toContain(`rel="canonical" href="${origin}${arabic}"`)
    expect(html).toContain(`hrefLang="en" href="${origin}${english}"`)

    const englishHtml = await (await request.get(english)).text()
    expect(englishHtml).toMatch(/<html(?=[^>]*lang="en")(?=[^>]*dir="ltr")[^>]*>/)
    expect(englishHtml).toContain(`hrefLang="ar" href="${origin}${arabic}"`)
  })
}

test('the language switch lands on the matching URL in both directions', async ({ page }) => {
  await page.goto('/evidence/')
  await page.getByRole('link', { name: 'AR', exact: true }).click()
  await expect(page).toHaveURL(/\/ar\/evidence\/?$/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page).toHaveTitle(/الأدلة/u)
  await page.getByRole('link', { name: 'EN', exact: true }).click()
  await expect(page).toHaveURL(/^https?:\/\/[^/]+\/evidence\/?$/)
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
})

test('search filters by category and links to the Arabic government hub', async ({ page }) => {
  await page.goto('/ar/evidence/')
  await expect(page.locator('header')).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await page.getByRole('button', { name: 'بحث (Ctrl K)' }).click()
  const dialog = page.getByRole('dialog', { name: 'بحث' })
  await dialog.getByLabel('نوع المحتوى').selectOption('Audience')
  await dialog.getByRole('textbox', { name: 'ابحث في الموقع' }).fill('الحكومات')
  await expect(dialog.getByRole('link')).toHaveCount(1)
  await expect(dialog.getByRole('link')).toHaveAttribute('href', '/ar/hub/governments/')
  await dialog.getByLabel('نوع المحتوى').selectOption('Learning')
  await expect(dialog.getByRole('status')).toHaveText('عدد النتائج: 0')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
})
