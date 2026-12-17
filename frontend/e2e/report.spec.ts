import { expect, type Page, test } from '@playwright/test'

const listingId = '0b6a7d3e-8c2f-4e9a-b1d4-5a7c9e2f1b30'
const me = {
  id: '9a4e2c71-5d3b-4f8a-b6e1-2c7d9f0a3b58',
  first_name: 'Victoria',
  last_name: 'Smith',
  role: 'user',
  member_since: '2026-12-01T10:00:00Z',
}
const listing = {
  id: listingId,
  specialist: {
    id: '6f1c0a52-3b7e-4c1d-9a35-1f8e2b7c4d10',
    first_name: 'Billy',
    last_name: 'Brown',
    member_since: '2023-05-01T10:00:00Z',
    phone: '+31612345678',
  },
  category: { slug: 'plumbing', name: 'Plumbing' },
  city: { slug: 'amsterdam', name: 'Amsterdam' },
  services: [],
  recommendations: 0,
  reviews: [],
}

async function openListing(page: Page, answer: Parameters<Page['route']>[1]) {
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route(`**/v1/listings/${listingId}/reports`, answer)
  await page.goto(`/listings/${listingId}`)
}

async function report(page: Page, text: string) {
  await page.getByRole('button', { name: 'Report this listing' }).click()
  await page.getByRole('textbox', { name: 'Report' }).fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
}

test('a sent report closes the dialog and says The report is sent', async ({ page }) => {
  let sent: unknown
  await openListing(page, (route) => {
    sent = route.request().postDataJSON()
    route.fulfill({ status: 201 })
  })

  await report(page, '  Asked to pay first. ')

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByText('The report is sent.')).toBeVisible()
  expect(sent).toEqual({ text: 'Asked to pay first.' })
})

test('an empty report says Write a few words and is not sent', async ({ page }) => {
  let calls = 0
  await openListing(page, (route) => {
    calls++
    route.fulfill({
      status: 422,
      contentType: 'application/problem+json',
      body: JSON.stringify({
        type: 'about:blank',
        title: 'Invalid',
        status: 422,
        code: 'invalid_request',
        detail: 'text',
      }),
    })
  })

  await report(page, '   ')
  await expect(page.getByRole('dialog').getByText('Write a few words.')).toBeVisible()
  expect(calls).toBe(0)

  // The API can still say no, for example to a text it cannot keep.
  await page.getByRole('textbox', { name: 'Report' }).fill('Fraud.')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('dialog').getByText('Write a few words.')).toBeVisible()
  await expect(page.getByText('The report is sent.')).toBeHidden()
})

test('a guest goes to Sign up, and the owner does not see Report this listing', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route('**/v1/me', (route) => route.fulfill({ status: 401 }))
  await page.goto(`/listings/${listingId}`)
  await expect(page.getByRole('link', { name: 'Report this listing' })).toHaveAttribute(
    'href',
    `/sign-up?next=${encodeURIComponent(`/listings/${listingId}`)}`,
  )

  await page.unroute('**/v1/me')
  await page.route('**/v1/me', (route) => route.fulfill({ json: { ...me, id: listing.specialist.id } }))
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Billy')
  await expect(page.getByRole('button', { name: 'Report this listing' })).toBeHidden()
})
