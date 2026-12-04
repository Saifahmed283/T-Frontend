import { test, expect, type Page } from "@playwright/test"

const primary = (page: Page) => page.getByRole("navigation", { name: "Primary" })
const sections = [
  ["Evidence", "/evidence/"],
  ["Method", "/method/"],
  ["Knowledge", "/knowledge/"],
  ["Learning", "/learning/"],
  ["About", "/about/"],
  ["Join", "/join/"],
] as const

test.use({ storageState: undefined })

async function gotoPublic(page: Page, path: string) {
  await page.goto(path)
  await expect(page.locator("header")).toHaveAttribute("data-hydrated", "true")
}

test("primary links reach all six public sections", async ({ page }) => {
  await gotoPublic(page, "/method/")
  for (const [name, path] of sections) {
    await expect(primary(page).getByRole("link", { name, exact: true })).toHaveAttribute("href", path)
    const response = await page.request.get(path)
    expect(response.ok(), path).toBe(true)
  }
})

test("keyboard navigation reaches a dedicated section and marks the current page", async ({ page }) => {
  await gotoPublic(page, "/about/")
  const link = primary(page).getByRole("link", { name: "Evidence", exact: true })
  await link.focus()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/evidence\/?$/)
  await expect(page.getByRole("heading", { name: "Evidence", level: 1 })).toBeVisible()
  await expect(primary(page).getByRole("link", { name: "Evidence", exact: true })).toHaveAttribute("aria-current", "page")
})

test("mobile menu opens the selected section", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => sessionStorage.setItem("tm_intro_seen", "1"))
  await gotoPublic(page, "/")
  await page.getByRole("button", { name: "Open menu" }).click()
  const link = page.locator('#mobile-menu nav > div > a[href="/method/"]')
  await expect(link).toBeVisible()
  await link.click()
  await expect(page).toHaveURL(/\/method\/?$/)
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
})

test("homepage section rail scrolls without changing routes", async ({ page }) => {
  await gotoPublic(page, "/")
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const rail = page.getByRole("navigation", { name: "Section navigation" })
  await expect(rail).toHaveAttribute("data-visible", "true")
  await rail.getByRole("button", { name: "What's New" }).click()
  await expect(page.locator("#whats-new")).toBeInViewport()
  expect(new URL(page.url()).pathname).toBe("/")
})
