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
  reviews: [{ id: crypto.randomUUID(), author_name: 'Mark', text: 'Good work.', created_at: '2026-12-01T10:00:00Z' }],
}

function problem(status: number, code: string, detail?: string) {
  return {
    status,
    contentType: 'application/problem+json',
    body: JSON.stringify({ type: 'about:blank', title: code, status, code, detail }),
  }
}

async function openListing(page: Page, answer: Parameters<Page['route']>[1]) {
  await page.route('**/v1/me', (route) => route.fulfill({ json: me }))
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route(`**/v1/listings/${listingId}/reviews`, answer)
  await page.goto(`/listings/${listingId}`)
}

async function writeReview(page: Page, text: string) {
  await page.getByRole('button', { name: 'Write a review' }).click()
  await page.getByRole('textbox', { name: 'Review' }).fill(text)
  await page.getByRole('button', { name: 'Send' }).click()
}

const reviews = (page: Page) => page.getByRole('region', { name: 'Reviews' }).getByRole('listitem')

test('a sent review closes the dialog and shows first on the listing', async ({ page }) => {
  let sent: unknown
  await openListing(page, (route) => {
    sent = route.request().postDataJSON()
    route.fulfill({
      status: 201,
      json: {
        id: crypto.randomUUID(),
        author_name: 'Victoria',
        text: 'Fixed the tap.',
        created_at: '2026-12-19T10:00:00Z',
      },
    })
  })

  await writeReview(page, '  Fixed the tap. ')

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(reviews(page)).toHaveText(['VictoriaFixed the tap.', 'MarkGood work.'])
  expect(sent).toEqual({ text: 'Fixed the tap.' })
})

test('without a message to the specialist, it says Write to Billy first', async ({ page }) => {
  await openListing(page, (route) => route.fulfill(problem(403, 'no_messages')))

  await writeReview(page, 'Fixed the tap.')

  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.getByRole('alert').filter({ hasText: 'Write to Billy first.' })).toBeVisible()

  // A new try starts clean.
  await page.getByRole('button', { name: 'Write a review' }).click()
  await expect(page.getByText('Write to Billy first.')).toBeHidden()
})

test('an empty review says Write a few words and is not sent', async ({ page }) => {
  let calls = 0
  await openListing(page, (route) => {
    calls++
    route.fulfill(problem(422, 'invalid_request', 'text'))
  })

  await writeReview(page, '   ')
  await expect(page.getByRole('dialog').getByText('Write a few words.')).toBeVisible()
  expect(calls).toBe(0)

  // The API can still say no, for example to a text it cannot keep.
  await page.getByRole('textbox', { name: 'Review' }).fill('Fixed.')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByRole('dialog').getByText('Write a few words.')).toBeVisible()

  await page.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(reviews(page)).toHaveCount(1)
})

test('a guest goes to Sign up, and the owner does not see Write a review', async ({ page }) => {
  await page.route(`**/v1/listings/${listingId}`, (route) => route.fulfill({ json: listing }))
  await page.route('**/v1/me', (route) => route.fulfill(problem(401, 'unauthorized')))
  await page.goto(`/listings/${listingId}`)
  await expect(page.getByRole('link', { name: 'Write a review' })).toHaveAttribute(
    'href',
    `/sign-up?next=${encodeURIComponent(`/listings/${listingId}`)}`,
  )

  await page.unroute('**/v1/me')
  await page.route('**/v1/me', (route) => route.fulfill({ json: { ...me, id: listing.specialist.id } }))
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Billy')
  await expect(page.getByRole('button', { name: 'Write a review' })).toBeHidden()
})
