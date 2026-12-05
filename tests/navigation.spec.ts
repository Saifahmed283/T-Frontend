import { expect, test } from "@playwright/test"

test.use({ storageState: undefined })

const destinations = [
  ["Evidence", "/evidence/"],
  ["Method", "/method/"],
  ["Knowledge", "/knowledge/"],
  ["Learning", "/learning/"],
  ["About", "/about/"],
  ["Join", "/join/"],
] as const

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem("tm_intro_seen", "1"))
})

test("desktop navigation links to the six public sections", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/")
  const items = page.locator('header nav[aria-label="Primary"] > div > a')
  await expect(items).toHaveCount(destinations.length)
  for (const [index, [label, path]] of destinations.entries()) {
    await expect(items.nth(index)).toContainText(label, { ignoreCase: true })
    await expect(items.nth(index)).toHaveAttribute("href", path)
  }
  await items.nth(1).focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/method\/?(?:\?.*)?$/)
  await expect(items.nth(1)).toHaveAttribute("aria-current", "page")
})

test("mobile navigation opens the Knowledge page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/about/")
  await expect(page.locator("header")).toHaveAttribute("data-hydrated", "true")
  await page.getByRole("button", { name: "Open menu" }).click()
  const link = page.locator("#mobile-menu nav > div > a").filter({ hasText: "Knowledge" })
  await expect(link).toHaveAttribute("href", "/knowledge/")
  await link.click()
  await expect(page).toHaveURL(/\/knowledge\/?(?:\?.*)?$/)
})

test("the homepage section rail scrolls without leaving home", async ({ page }) => {
  await page.goto("/")
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const rail = page.getByRole("navigation", { name: "Section navigation" })
  await expect(rail).toHaveAttribute("data-visible", "true")
  await rail.getByRole("button", { name: "What's New" }).click()
  await expect(page.locator("#whats-new")).toBeInViewport()
  await expect(page).toHaveURL(/\/$/)
})
