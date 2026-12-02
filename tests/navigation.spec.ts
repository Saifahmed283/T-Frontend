import { test, expect } from "@playwright/test"

/* Primary navigation always takes visitors to the matching homepage section. */

test.use({ storageState: undefined })

const primaryLink = (page: import("@playwright/test").Page, label: string) =>
  page
    .locator('header nav[aria-label="Primary"] > div > a')
    .filter({ hasText: label })

/* GTM's cross-domain linker can append `_gl` query parameters. */
async function expectPath(
  page: import("@playwright/test").Page,
  expected: string,
) {
  const normalized = expected.replace(/\/+$/, "") || "/"
  await expect
    .poll(async () => {
      const pathname = new URL(page.url()).pathname.replace(/\/+$/, "") || "/"
      return pathname
    })
    .toBe(normalized)
}

async function expectHash(
  page: import("@playwright/test").Page,
  expected: string,
) {
  await expect.poll(() => new URL(page.url()).hash).toBe(`#${expected}`)
}

async function gotoPublic(page: import("@playwright/test").Page, path: string) {
  await page.goto(path)
  await expect(page.locator("header")).toHaveAttribute("data-hydrated", "true", {
    timeout: 30_000,
  })
}

const sectionRoutes = [
  { path: "/for/", label: "Method", target: "cause" },
  { path: "/method/", label: "About", target: "about" },
  { path: "/about/", label: "Join", target: "join" },
  { path: "/join/", label: "Services", target: "for" },
]

for (const route of sectionRoutes) {
  test(`${route.path} header tab scrolls to the homepage ${route.target} section`, async ({
    page,
  }) => {
    await gotoPublic(page, route.path)

    const link = primaryLink(page, route.label)
    await expect(link).toHaveAttribute("href", `/#${route.target}`)

    await link.click()
    await expectPath(page, "/")
    await expectHash(page, route.target)
    await expect(page.locator(`#${route.target}`)).toBeInViewport()
  })
}

test("homepage header tabs scroll to the matching section", async ({ page }) => {
  await gotoPublic(page, "/")

  const link = primaryLink(page, "About")
  await expect(link).toHaveAttribute("href", "/#about")

  await link.click()
  await expectPath(page, "/")
  await expectHash(page, "about")
  await expect(page.locator("#about")).toBeInViewport()
})

test("homepage section rail scrolls to its selected section without changing routes", async ({
  page,
}) => {
  await gotoPublic(page, "/")

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const rail = page.locator('nav[aria-label="Section navigation"]')
  await expect(rail).toHaveAttribute("data-visible", "true")
  await rail.getByRole("button", { name: "What's New" }).click()
  await expect(page.locator("#whats-new")).toBeInViewport()
  await expectPath(page, "/")
  await expect(page).toHaveURL(/#?$/)
})

test("keyboard activation scrolls to the homepage section", async ({ page }) => {
  await gotoPublic(page, "/about/")

  const link = primaryLink(page, "Services")
  await expect(link).toHaveAttribute("href", "/#for")
  await link.focus()
  await page.keyboard.press("Enter")

  await expectPath(page, "/")
  await expectHash(page, "for")
  await expect(page.locator("#for")).toBeInViewport()
})

test("header tabs scroll from the bottom of home to their target section", async ({
  page,
}) => {
  await gotoPublic(page, "/")
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5_000 })
    .toBeGreaterThan(300)

  await primaryLink(page, "Method").click()
  await expectPath(page, "/")
  await expectHash(page, "cause")
  await expect(page.locator("#cause")).toBeInViewport()
})

test("current section is marked for assistive technology", async ({ page }) => {
  await gotoPublic(page, "/")
  await primaryLink(page, "Method").click()
  await expectHash(page, "cause")
  await expect(primaryLink(page, "Method")).toHaveAttribute(
    "aria-current",
    "location",
  )
})

test("mobile menu tabs scroll to homepage sections", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await gotoPublic(page, "/")

  await page.getByRole("button", { name: "Open menu" }).click()
  const link = page
    .locator("#mobile-menu nav > div > a")
    .filter({ hasText: "Services" })
  await expect(link).toHaveAttribute("href", "/#for")

  await link.click()
  await expectPath(page, "/")
  await expectHash(page, "for")
  await expect(page.locator("#for")).toBeInViewport()
})

test("header navigation targets valid homepage section IDs", async ({
  page,
}) => {
  await gotoPublic(page, "/")
  const hrefs = await page
    .locator('header nav[aria-label="Primary"] > div > a')
    .evaluateAll((els) => els.map((el) => el.getAttribute("href")))

  expect(hrefs).toEqual(["/#for", "/#cause", "/#about", "/#join"])
  for (const id of ["for", "cause", "about", "join"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(1)
  }
})

test("inactive Evidence, Knowledge and Learning pages are not in the primary navigation", async ({
  page,
}) => {
  await gotoPublic(page, "/method/")

  const navigation = page.locator('header nav[aria-label="Primary"] a')
  for (const label of ["Evidence", "Knowledge", "Learning"]) {
    await expect(
      navigation.filter({ hasText: new RegExp(label, "i") }),
    ).toHaveCount(0)
  }
})
