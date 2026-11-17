import { expect, test, type Locator, type Page } from '@playwright/test'

test.use({ storageState: 'tests/.auth/admin.json' })

const COLLECTION = 'cases'

async function openLiveTab(page: Page, hash: string) {
  await page.goto(`/dashboard#${hash}`)
  await expect(page.locator('.realtime-badge--live')).toBeVisible({ timeout: 20000 })
}

async function waitForCollection(page: Page) {
  await expect(
    page.getByRole('button', { name: /Add case study/i }),
  ).toBeVisible({ timeout: 15000 })
}

async function fillRequiredFields(dialog: Locator, title: string) {
  await dialog.getByLabel('Title · EN').fill(title)
  await dialog.getByLabel('Client').fill('Live E2E Client')
  await dialog.getByLabel('Mandate · EN').fill('Created by the realtime end-to-end test.')
  await dialog.getByLabel('What we did · EN').fill('Checking cross-tab propagation.')
}

test.describe('Realtime workspace', () => {
  test('content edits in one tab appear in another without a refresh', async ({
    context,
  }) => {
    const title = `Live E2E ${Date.now()}`
    const editor = await context.newPage()
    const observer = await context.newPage()
    const activityTab = await context.newPage()
    let itemId: string | null = null

    try {
      await openLiveTab(editor, COLLECTION)
      await openLiveTab(observer, COLLECTION)
      await openLiveTab(activityTab, 'activity')
      await waitForCollection(editor)
      await waitForCollection(observer)

      await editor.getByRole('button', { name: /Add case study/i }).click()
      const dialog = editor.getByRole('dialog', { name: /New case study/i })
      await expect(dialog).toBeVisible()
      await fillRequiredFields(dialog, title)

      const created = editor.waitForResponse(
        (response) =>
          response.request().method() === 'POST' &&
          new URL(response.url()).pathname === `/api/v1/content/${COLLECTION}`,
      )
      await dialog.getByRole('button', { name: /Create case study/i }).click()
      const createdResponse = await created
      expect(createdResponse.status()).toBe(201)
      itemId = (await createdResponse.json()).id

      // The second tab never navigated or reloaded: this row can only have
      // appeared because the socket told its loader to re-read the collection.
      const observerRow = observer.locator('button.item-row').filter({ hasText: title })
      await expect(observerRow).toBeVisible({ timeout: 15000 })

      // The activity feed is a separate subscription on a third tab.
      await expect(activityTab.locator('.activity-list')).toContainText(title, {
        timeout: 15000,
      })

      await editor.locator('button.item-row').filter({ hasText: title }).click()
      const editDialog = editor.getByRole('dialog', { name: /Edit case study/i })
      await expect(editDialog).toBeVisible()
      await editDialog.getByRole('button', { name: 'Delete', exact: true }).click()
      const confirm = editor.getByRole('alertdialog', { name: 'Confirm deletion' })
      const deleted = editor.waitForResponse(
        (response) =>
          response.request().method() === 'DELETE' &&
          new URL(response.url()).pathname === `/api/v1/content/${COLLECTION}/${itemId}`,
      )
      await confirm.getByRole('button', { name: 'Delete permanently' }).click()
      expect((await deleted).ok()).toBeTruthy()
      itemId = null

      await expect(observerRow).toHaveCount(0, { timeout: 15000 })
    } finally {
      if (itemId) {
        await editor.request
          .delete(`/api/v1/content/${COLLECTION}/${itemId}`)
          .catch(() => undefined)
      }
      await editor.close()
      await observer.close()
      await activityTab.close()
    }
  })

  test('site settings saved elsewhere update an open settings form', async ({
    context,
  }) => {
    const actor = await context.newPage()
    const observer = await context.newPage()
    const original = await actor.request.get('/api/v1/settings/site')
    expect(original.ok()).toBeTruthy()
    const current = await original.json()
    const previous = current.data.seo?.twitterHandle ?? ''
    const next = `live_e2e_${Date.now()}`

    try {
      await openLiveTab(observer, 'website')
      const handle = observer.getByLabel('Twitter handle')
      await expect(handle).toHaveValue(previous)

      // The API wraps the settings object in a `data` key; Playwright's own
      // `data` option is the whole request body, hence the double nesting.
      const saved = await actor.request.put('/api/v1/settings/site', {
        data: {
          data: {
            ...current.data,
            seo: { ...current.data.seo, twitterHandle: next },
          },
        },
      })
      expect(saved.ok()).toBeTruthy()

      await expect(handle).toHaveValue(next, { timeout: 15000 })
    } finally {
      if (previous !== next) {
        await actor.request
          .put('/api/v1/settings/site', {
            data: {
              data: {
                ...current.data,
                seo: { ...current.data.seo, twitterHandle: previous },
              },
            },
          })
          .catch(() => undefined)
      }
      await actor.close()
      await observer.close()
    }
  })

  test('submission changes reach an open inbox without a refresh', async ({
    context,
  }) => {
    const stamp = Date.now()
    const email = `live-e2e-submission-${stamp}@example.org`
    const actor = await context.newPage()
    const observer = await context.newPage()
    let id: string | null = null

    try {
      await openLiveTab(observer, 'submissions')

      const created = await actor.request.post('/api/v1/submissions', {
        data: {
          kind: 'CONTACT',
          email,
          name: `Live E2E ${stamp}`,
          message: `Realtime probe ${stamp}`,
          source: 'realtime-e2e',
        },
      })
      expect(created.status()).toBe(201)
      id = (await created.json()).id

      const row = observer.locator('li').filter({ hasText: `Realtime probe ${stamp}` })
      await expect(row).toBeVisible({ timeout: 15000 })

      const changed = await actor.request.patch(
        `/api/v1/submissions/${id}/status`,
        { data: { status: 'IN_REVIEW' } },
      )
      expect(changed.ok()).toBeTruthy()
      await expect(row).toContainText('IN_REVIEW', { timeout: 15000 })
    } finally {
      if (id) {
        await actor.request
          .delete(`/api/v1/submissions/${id}`)
          .catch(() => undefined)
      }
      await actor.close()
      await observer.close()
    }
  })

  test('data request changes reach an open list without a refresh', async ({
    context,
  }) => {
    const stamp = Date.now()
    const email = `live-e2e-request-${stamp}@example.org`
    const actor = await context.newPage()
    const observer = await context.newPage()
    let id: string | null = null

    try {
      await openLiveTab(observer, 'data-requests')

      const created = await actor.request.post('/api/v1/data-requests', {
        data: { type: 'ACCESS', email, name: `Live E2E ${stamp}` },
      })
      expect(created.status()).toBe(201)
      id = (await created.json()).id

      const row = observer.locator('tr').filter({ hasText: email })
      await expect(row).toBeVisible({ timeout: 15000 })

      const changed = await actor.request.patch(`/api/v1/data-requests/${id}`, {
        data: { status: 'IN_PROGRESS' },
      })
      expect(changed.ok()).toBeTruthy()
      await expect(row).toContainText('In progress', { timeout: 15000 })
    } finally {
      if (id) {
        await actor.request
          .delete(`/api/v1/data-requests/${id}`)
          .catch(() => undefined)
      }
      await actor.close()
      await observer.close()
    }
  })
})
