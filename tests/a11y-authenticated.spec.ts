import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.use({ storageState: 'tests/.auth/admin.json' })

test('a11y scan: dashboard (authenticated)', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page.locator('.tm-workspace')).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  const criticalViolations = results.violations.filter(v => v.impact === 'critical')
  expect(criticalViolations).toHaveLength(0)
})
