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
  recommendations: 46,
  recommended_by_me: false,
  reviews: [],
}

async function openListing(page: Page, answer: Parameters<Page['route']>[1], shown = listing) {
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: shown }))
  await page.route(`**/v1/listings/${listingId}/recommendation`, answer)
  await page.goto(`/listings/${listingId}`)
}

test('Recommend adds one and changes to Recommended', async ({ page }) => {
  let method = ''
  await openListing(page, (route) => {
    method = route.request().method()
    route.fulfill({ status: 204 })
  })

  await page.getByRole('button', { name: 'Recommend' }).click()

  await expect(page.getByRole('button', { name: 'Recommended' })).toBeDisabled()
  await expect(page.getByText('47 recommendations')).toBeVisible()
  expect(method).toBe('PUT')
})

test('an earlier recommendation shows Recommended', async ({ page }) => {
  await openListing(page, (route) => route.abort(), { ...listing, recommended_by_me: true })

  await expect(page.getByRole('button', { name: 'Recommended' })).toBeDisabled()
})

test('without a message to the specialist, it says Write to Billy first', async ({ page }) => {
  await openListing(page, (route) =>
    route.fulfill({
      status: 403,
      contentType: 'application/problem+json',
      body: JSON.stringify({ type: 'about:blank', title: 'No messages', status: 403, code: 'no_messages' }),
    }),
  )

  await page.getByRole('button', { name: 'Recommend' }).click()

  await expect(page.getByRole('alert').filter({ hasText: 'Write to Billy first.' })).toBeVisible()
  await expect(page.getByText('46 recommendations')).toBeVisible()
})

test('a guest goes to Sign up, and the owner does not see Recommend', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route('**/v1/me', (route) => route.fulfill({ status: 401 }))
  await page.goto(`/listings/${listingId}`)
  await expect(page.getByRole('link', { name: 'Recommend' })).toHaveAttribute(
    'href',
    `/sign-up?next=${encodeURIComponent(`/listings/${listingId}`)}`,
  )

  await page.unroute('**/v1/me')
  await page.route('**/v1/me', (route) => route.fulfill({ json: { ...me, id: listing.specialist.id } }))
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Billy')
  await expect(page.getByRole('button', { name: 'Recommend' })).toBeHidden()
})
